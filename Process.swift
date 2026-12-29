import Foundation
import Vision
import CoreImage
import ImageIO
let args = CommandLine.arguments
let context=CIContext()
func thumbnail(_ path:String,_ size:Int)->CGImage? {
 guard let source=CGImageSourceCreateWithURL(URL(fileURLWithPath:path) as CFURL,nil) else{return nil}
 return CGImageSourceCreateThumbnailAtIndex(source,0,[kCGImageSourceCreateThumbnailFromImageAlways:true,kCGImageSourceCreateThumbnailWithTransform:true,kCGImageSourceThumbnailMaxPixelSize:size] as CFDictionary)
}
func features(_ im:CGImage)->VNFeaturePrintObservation? {
 let req=VNGenerateImageFeaturePrintRequest()
 req.imageCropAndScaleOption = .scaleFit
 let img=CIImage(cgImage:im).composited(over:CIImage(color:.white)).cropped(to:CGRect(x:0,y:0,width:im.width,height:im.height))
 try? VNImageRequestHandler(ciImage:img).perform([req])
 return req.results?.first as? VNFeaturePrintObservation
}
func neighbors(_ query:CGImage)->[[String:Any]]{
 guard let vector=features(query),
 let bytes=try? Data(contentsOf:URL(fileURLWithPath:"Wardrobe/catalog.json")),
 let state=try? JSONSerialization.jsonObject(with:bytes) as? [String:Any],
 let items=state["items"] as? [[String:Any]] else{return []}
 let dir=URL(fileURLWithPath:"Wardrobe/.features")
 try? FileManager.default.createDirectory(at:dir,withIntermediateDirectories:true)
 var ranks=[(String,Float)]()
 for item in items {
  guard let id=item["id"] as? String,let src=item["src"] as? String,
    src.range(of:"^Wardrobe/[a-f0-9]{32}[.]png$",options:.regularExpression) != nil else {continue}
  autoreleasepool {
   let url=dir.appendingPathComponent(String(src.dropFirst(9))+".v2.bin")
   var v:VNFeaturePrintObservation?
   if let d=try? Data(contentsOf:url){v=try? NSKeyedUnarchiver.unarchivedObject(ofClass:VNFeaturePrintObservation.self,from:d)}
   if v==nil,let img=thumbnail(src,1800){
    v=features(img)
    if let v,let d=try? NSKeyedArchiver.archivedData(withRootObject:v,requiringSecureCoding:true){try? d.write(to:url,options:.atomic)}
   }
   var distance:Float=0
   if let v,(try? vector.computeDistance(&distance,to:v)) != nil {ranks.append((id,distance))}
  }
 }
 return ranks.sorted{$0.1<$1.1}.prefix(6).map{["id":$0.0,"distance":$0.1]}
}
guard args.count==4,let cg=thumbnail(args[1],1800) else {exit(1)}
var output=CIImage(cgImage:cg)
let handler=VNImageRequestHandler(cgImage:cg)
var info=[String:Any]()
let ocr=VNRecognizeTextRequest()
ocr.usesLanguageCorrection=false
let classify=VNClassifyImageRequest()
try? handler.perform([ocr,classify])
info["words"]=ocr.results?.compactMap{$0.topCandidates(1).first?.string}.joined(separator:" ") ?? ""
info["labels"]=classify.results?.prefix(12).filter{$0.confidence>0.09}.map{$0.identifier} ?? []
if #available(macOS 14.0, *),args[3]=="cut" {
 let mask=VNGenerateForegroundInstanceMaskRequest()
 try? handler.perform([mask])
 if let m=mask.results?.first, let buffer=try? m.generateMaskedImage(ofInstances:m.allInstances,from:handler,croppedToInstancesExtent:true) {
  output=CIImage(cvPixelBuffer:buffer)
  info["cut"]=true
 }
}
if let query=context.createCGImage(output,from:output.extent){info["neighbors"]=neighbors(query)}
try context.writePNGRepresentation(of:output,to:URL(fileURLWithPath:args[2]),format:.RGBA8,colorSpace:CGColorSpace(name:CGColorSpace.sRGB)!)
print(String(data:try JSONSerialization.data(withJSONObject:info),encoding:.utf8)!)
