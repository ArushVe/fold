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
// Portrait requests never enter the garment pipeline or create an output image.
func portrait(_ cg:CGImage) throws -> [String:Any] {
 let faces=VNDetectFaceLandmarksRequest()
 try VNImageRequestHandler(cgImage:cg).perform([faces])
 guard let found=faces.results, found.count==1 else {
  return ["error":(faces.results?.count ?? 0)>1 ? "Multiple faces. Use a solo portrait." : "No clear face. Try a front-facing photo."]
 }
 let face=found[0], box=face.boundingBox
 guard box.width*CGFloat(cg.width)>100, let marks=face.landmarks,
       let left=marks.leftEye, let right=marks.rightEye else {
  return ["error":"Try a closer photo with both eyes visible."]
 }
 let space=CGColorSpace(name:CGColorSpace.sRGB)!
 let img=CIImage(cgImage:cg)
 // Vision and Core Image both use a lower-left origin.
 func sample(_ x:CGFloat,_ y:CGFloat,_ w:CGFloat,_ h:CGFloat,_ q:Double)->String {
  let area=CGRect(x:(box.minX+(x-w/2)*box.width)*CGFloat(cg.width),
                  y:(box.minY+(y-h/2)*box.height)*CGFloat(cg.height),
                  width:w*box.width*CGFloat(cg.width),height:h*box.height*CGFloat(cg.height)).integral.intersection(img.extent)
  if area.isEmpty{return ""}
  let stride=Int(area.width)*4
  var pixels=[UInt8](repeating:0,count:stride*Int(area.height))
  context.render(img,toBitmap:&pixels,rowBytes:stride,bounds:area,format:.RGBA8,colorSpace:space)
  var channels=[[UInt8]](repeating:[],count:3)
  for i in 0..<(pixels.count/4) {
   for k in 0...2 {channels[k].append(pixels[i*4+k])}
  }
  return "#"+channels.map{String(format:"%02x",$0.sorted()[Int(Double($0.count-1)*q)])}.joined()
 }
 func center(_ eye:VNFaceLandmarkRegion2D)->CGPoint {
  let a=eye.normalizedPoints
  return CGPoint(x:a.map{$0.x}.reduce(0,+)/CGFloat(a.count),y:a.map{$0.y}.reduce(0,+)/CGFloat(a.count))
 }
 let eyes=[center(left),center(right)]
 let cheeks=eyes.map{sample($0.x,$0.y-0.16,0.115,0.085,0.5)}
 let shadows=eyes.map{sample($0.x,$0.y,0.16,0.08,0.14)}
 if (cheeks+shadows).contains("") {return ["error":"Keep your entire face inside the frame."]}
 // A small crop for in-browser draping. No preview file goes into the catalog.
 let rect=CGRect(x:(box.midX-box.width*0.80)*CGFloat(cg.width),
                 y:(box.midY-box.height*0.72)*CGFloat(cg.height),
                 width:box.width*1.60*CGFloat(cg.width),height:box.height*1.68*CGFloat(cg.height)).intersection(img.extent)
 let crop=img.cropped(to:rect).transformed(by:CGAffineTransform(translationX:-rect.minX,y:-rect.minY))
 let scale=min(1,480/rect.width)
 let preview=context.jpegRepresentation(of:crop.transformed(by:CGAffineTransform(scaleX:scale,y:scale)),colorSpace:space,options:[:])
 // Estimate the incident color from bright, near-neutral pixels outside the face.
 let small=img.transformed(by:CGAffineTransform(scaleX:96/img.extent.width,y:96/img.extent.height))
 var pixels=[UInt8](repeating:0,count:96*96*4)
 context.render(small,toBitmap:&pixels,rowBytes:96*4,bounds:CGRect(x:0,y:0,width:96,height:96),format:.RGBA8,colorSpace:space)
 var refs=[[Int]]()
 for i in 0..<(96*96) {
  let rgb=(0...2).map{Int(pixels[4*i+$0])}
  let lo=rgb.min()!, hi=rgb.max()!
  if lo>154 && hi<251 && hi-lo<32 {refs.append(rgb)}
 }
 var neutral=[Int]()
 if refs.count>90 {
  for c in 0...2 { neutral.append(refs.map{$0[c]}.sorted()[refs.count/2]) }
 }
 let high=eyes.map{sample($0.x,$0.y,0.16,0.08,0.86)}
 return ["cheeks":cheeks,"eyes":shadows,"high":high,"neutral":neutral,
  "faceWidth":Int(box.width*CGFloat(cg.width)),"yaw":face.yaw?.doubleValue ?? 0,
  "preview":preview?.base64EncodedString() ?? ""]

}
if args[3]=="portrait" {
 let result=try portrait(cg)
 print(String(data:try JSONSerialization.data(withJSONObject:result),encoding:.utf8)!)
 exit(0)
}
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
