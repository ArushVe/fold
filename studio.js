// Each sheet has three registered poses. Reuse the pieces independently:
// 0/1 denim, 0–2 shoes, 2–5 tops and midlayers, 1/6/8 jackets.
const centers=[304,767,1232,303,765,1231,303,765,1230]
const studioSheets=['studio-0.png','studio-1.png','studio-2.png']
const studioImages=new Map()
function studioPlan(items){
 const [selectedTop,mid,jacket,selectedBottom,shoes,hat,one,accessory]=outfitSlots(items)
 if(one||![selectedTop,mid,jacket,selectedBottom,shoes,hat].some(Boolean))return null
 if(selectedBottom&&kindOf(selectedBottom)!=='Jeans')return null
 // Manual looks can be incomplete. Stand-ins belong only to the renderer,
 // never to picks, outfit scoring, or saved looks.
 const tee=selectedTop||{name:'Neutral tee',color:'#e6e4df'}
 const jeans=selectedBottom||{name:'Neutral jeans',color:'#afaead'}
 const missing=[!selectedTop&&'tee',!selectedBottom&&'jeans',!shoes&&'shoes'].filter(Boolean)
 const shoe=!shoes?1:/samba/i.test(shoes.name)?1:/gazelle/i.test(shoes.name)?2:/spezial/i.test(shoes.name)?0:-1
 const top={'Rugby polo':5,Tee:2}[kindOf(tee)]??-1
 const layer=!mid?top:({'Rugby polo':5,'Overshirt':5,'Quarter-zip':3,'Zip-up hoodie':4,'Pullover hoodie':4}[kindOf(mid)]??-1)
 const coat=jacket?({jwa:1,stand:8,wrangler:6}[jacketDesign(jacket)]??{'Bomber jacket':8,'Work jacket':6,Jacket:8}[kindOf(jacket)]??-1):null
 if([shoe,top,layer,coat].includes(-1))return null
 const denim=/565/.test(jeans.model)?1:0
 return {tee,mid,jacket,jeans,hat,top,layer,coat,denim,shoe,missing,accessory}
}
function preloadStudio(){
 // Share in-flight requests with drawStudio. Failed sheets can retry on demand.
 return Promise.allSettled(studioSheets.map(studioAsset))
}
function studioAsset(src){
 if(!studioImages.has(src))studioImages.set(src,load(src).catch(err=>{studioImages.delete(src);throw err}))
 return studioImages.get(src)
}
const studioRGB=hex=>/^#[a-f0-9]{6}$/i.test(hex)?hex.slice(1).match(/../g).map(x=>parseInt(x,16)):null
function surface(w=460,h=1024){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 return canvas.getContext('2d',{willReadFrequently:true})
}
// Fabric boundaries in sheet coordinates, cached as antialiased coverage.
const fabricPaths=[
 'M199 515L407 515L421 595Q433 725 434 811Q439 895 425 927L417 947L399 965Q382 938 340 957L319 947Q313 941 323 920C296 875 339 848 303 597Q271 835 283 896L276 941L263 962Q218 933 190 965L174 942Q163 919 169 891Q161 851 170 784L187 589Z',
 'M660 520L875 520L883 588Q908 796 899 891Q900 939 871 969Q842 936 805 963Q778 951 787 903L782 816Q801 793 769 593Q731 794 742 837L737 934L728 954L716 965Q686 937 652 966L633 935Q625 803 652 590Z',
 'M1194 147Q1204 168 1232 168Q1263 168 1270 147L1284 158L1328 180Q1345 188 1355 222L1398 372L1328 394L1334 526Q1230 517 1130 526L1135 393L1064 371L1109 220Q1122 185 1139 179L1181 158Z',
 'M274 120Q248 120 257 154L205 182Q160 207 132 419L157 524L194 514L197 507H409L412 516L447 524L470 425Q450 217 399 181L350 153Q350 121 335 120Q344 158 304 159Q264 158 274 120Z',
 'M734 120L703 125L687 171Q634 188 621 267L594 433L622 527L660 515H874L878 517L912 528L936 432Q921 195 843 171L825 122L794 120L796 143L766 173L734 144Z',
 'M1197 135L1181 158L1139 179Q1113 190 1098 253L1063 433L1089 525L1127 515L1128 523H1331L1335 515L1371 525L1393 428Q1376 202 1321 178L1283 158L1266 135Q1272 170 1232 173Q1193 169 1197 135Z'
]
const masks=new Map()
function coverage(id){
 if(!masks.has(id)){
  const ctx=surface()
  ctx.translate(230-centers[id],0)
  ctx.fill(new Path2D(fabricPaths[id]))
  masks.set(id,ctx.getImageData(0,0,460,1024).data)
 }
 return masks.get(id)
}
// Scale shadows and highlights around the source fabric's midtone.
function tint(data,k,target,value,base,amount=1){
 if(!target)return
 const delta=value-base
 for(let i=0;i<3;i++){
  const channel=target[i]
  const slope=delta<0?Math.min(1.8,channel/base):Math.min(.55+channel/200,(255-channel)/(255-base))
  data[k+i]+=amount*(channel+delta*slope-data[k+i])
 }
}
function paintPiece(ctx,id,item,tone,lower=false){
 const start=lower?510:0,height=lower?475:540
 const frame=ctx.getImageData(0,start,460,height),data=frame.data
 const mask=lower||id>=2&&id<=5?coverage(id):null
 const skin=studioRGB(tone),color=studioRGB(item.color)
 const base=lower?[186,211][id]:[0,100,233,205,188,62,73,0,59][id]
 for(let y=start;y<start+height;y++){
  for(let x=50;x<410;x++){
   const k=((y-start)*460+x)*4,r=data[k],g=data[k+1],b=data[k+2]
   const v=(r+2*g+b)/4,d=Math.abs(x-230)
   const warm=r-g>17&&g-b>7&&r-g>v*.13
   const face=y<174&&d<44&&(warm||d<27&&y>43&&y<145)&&!(id===3&&y>154-d*d*.012)
   const arm=d>93&&d<149&&y>(id===2?371:512)&&y<598&&warm
   if(face||arm){tint(data,k,skin,v,119);continue}
   const alpha=mask?mask[(y*460+x)*4+3]/255:1
   if(!alpha)continue
   if(lower){
    if(y>949&&d>49&&d<108)continue
    tint(data,k,color,v,base,alpha)
   }else if(id===2){
    tint(data,k,color,v,base,alpha)
   }else if(id===5){
    if(v<145||y<202&&d<54){
     // Give rugby collars a matching color and retain the buttons.
     if(d<14&&y>168&&y<180&&warm)continue
     tint(data,k,color,v,v>145?235:base,alpha)
    }
   }else if(id===3||id===4){
    const trim=id===3&&(y<184||y<289&&d<18||v<147)
    if(trim&&v<185){
     if(color&&color[0]<120)tint(data,k,color,v,152,alpha)
    }else if(v<222||d<105||y<170)tint(data,k,color,v,base,alpha)
   }else if(y>=119&&y<530&&v<165){
    if(id===6&&y<200&&v<44||warm||y>500&&d<106)continue
    tint(data,k,color,v,base)
   }
  }
 }
 ctx.putImageData(frame,0,start)
}
// Jacket openings in the centered 460px canvas, following the zipper teeth.
const openings={
 1:'M194 154L197 184Q219 202 216 246L215 502H258L249 241Q247 197 264 184L266 154Z',
 6:'M194 152L196 182Q216 201 214 245L210 504H257L250 258Q250 210 268 186L267 152Z',
 8:'M196 149L226 157L215 201Q227 255 215 508H250L242 285Q242 251 244 223L229 202L264 157L265 149Z'
}
const collars={
 3:'M196 120Q180 119 184 159L200 181L230 188L263 180L278 157Q278 121 263 120Z',
 4:'M167 125Q230 111 292 124L309 172Q282 168 259 195H201Q178 166 153 173Z',
 5:'M195 135L180 158L192 190L217 176L245 176L271 190L283 158L265 135Z'
}
// Only sample the printed area of the corresponding flat lay.
function printArea(tee){
 if(!tee.studio)return
 if(/cream graphic/i.test(tee.name))return [1000,795,43,40,271,254,25,23]
 if(/white graphic/i.test(tee.name))return [378,158,63,119,265,224,36,68]
 if(/one day in the park/i.test(tee.name))return [844,184,197,26,175,240,110,15]
}
function chestPrint(ctx,img,area){
 const [sx,sy,w,h,x,y,dw,dh]=area,patch=surface(w,h)
 patch.drawImage(img,sx,sy,w,h,0,0,w,h)
 const pixels=patch.getImageData(0,0,w,h),data=pixels.data
 for(let k=0;k<data.length;k+=4){
  const diff=Math.max(...[0,1,2].map(i=>Math.abs(data[k+i]-data[i])))
  data[k+3]=Math.max(0,(diff-12)*9)
 }
 patch.putImageData(pixels,0,0)
 ctx.drawImage(patch.canvas,x,y,dw,dh)
}
function putJacket(ctx,sheet,plan,tone){
 const {layer,coat,jacket}=plan
 const outside=surface()
 outside.drawImage(sheet,230-centers[coat],0)
 paintPiece(outside,coat,jacket,tone)
 // Remove the opening and collar as a union, including a raised hood.
 outside.globalCompositeOperation='destination-out'
 outside.fill(new Path2D(openings[coat]))
 // The navy snap placket stands in front of the inner collar. Keep both
 // flaps intact even when the hood extends above the shoulders.
 if(collars[layer]){
  outside.save()
  if(coat===8){
   outside.clip(new Path2D('M0 0H460V182L281 172L269 128L262 155L229 202L215 201L226 157L202 146L194 128L181 173L0 182Z'))
  }
  outside.fill(new Path2D(collars[layer]))
  outside.restore()
 }
 if(coat===1){
  outside.globalCompositeOperation='source-over'
  outside.strokeStyle='#dedbc97a'
  outside.lineWidth=1.5
  outside.stroke(new Path2D('M301 462V467Q301 471 298 468M303 462L305 469L307 463L309 469L311 462M312 469L315 462L318 469'))
  outside.globalCompositeOperation='destination-out'
 }
 outside.fillRect(126,coat===1?503:coat===6?504:509,208,32)
 outside.fillRect(0,532,460,492)
 ctx.save()
 ctx.beginPath();ctx.rect(0,0,460,532);ctx.clip()
 ctx.shadowColor='#1c130e77';ctx.shadowBlur=9;ctx.shadowOffsetY=3
 ctx.drawImage(outside.canvas,0,0)
 ctx.restore()
}
function addHem(ctx,plan){
 const {layer,tee}=plan
 if(layer===2||layer===5&&!plan.mid)return
 // The narrow exposed base layer sits between the ribbing and waistband.
 const y=layer===3?508:513
 const fabric=ctx.getImageData(127,y,206,11)
 for(let k=0,color=studioRGB(tee.color);k<fabric.data.length;k+=4)
  tint(fabric.data,k,color,fabric.data[k+1],230)
 ctx.putImageData(fabric,127,y)
}
function studioShoes(ctx,sheet,index){
 const center=centers[index]
 // The opening at each cuff sits over the shoe tongue.
 for(const sign of [-1,1]){
  ctx.save()
  ctx.translate(230,0);ctx.scale(sign,1)
  ctx.beginPath()
  ctx.moveTo(37,988);ctx.lineTo(37,976);ctx.lineTo(53,955)
  ctx.quadraticCurveTo(78,942,102,958)
  ctx.lineTo(118,981);ctx.lineTo(118,1009);ctx.lineTo(37,1009)
  ctx.closePath();ctx.clip()
  ctx.scale(sign,1)
  ctx.drawImage(sheet,-center,0)
  ctx.restore()
 }
}
function renderStudio(plan,tone,sheets,cap,print){
 const {layer,coat,mid,tee,jeans,denim,shoe}=plan
 const ctx=surface()
 const sheet=id=>sheets[Math.floor(id/3)]
 ctx.drawImage(sheet(layer),230-centers[layer],0)
 paintPiece(ctx,layer,mid||tee,tone)
 if(kindOf(mid)==='Zip-up hoodie'||kindOf(mid)==='Overshirt'){
  const zip=kindOf(mid)==='Zip-up hoodie'
  ctx.save()
  ctx.shadowColor='#0008';ctx.shadowBlur=3
  ctx.fillStyle='#0004';ctx.fillRect(226,182,8,330)
  ctx.shadowBlur=0
  ctx.fillStyle='#fff3';ctx.fillRect(226,182,1,330)
  if(zip){
   ctx.fillStyle='#aca9a4';ctx.fillRect(229,182,2,330)
   ctx.fillStyle='#d8d5ce'
   for(let y=185;y<512;y+=3)ctx.fillRect(228,y,4,1)
   ctx.fillRect(227,181,6,8);ctx.fillRect(229,188,3,11)
  }else{
   ctx.fillStyle='#dad5cb'
   for(let y=204;y<500;y+=53){ctx.beginPath();ctx.arc(230,y,3,0,Math.PI*2);ctx.fill()}
  }
  ctx.restore()
 }
 if(print)chestPrint(ctx,print,printArea(tee))
 addHem(ctx,plan)
 if(coat!==null)putJacket(ctx,sheet(coat),plan,tone)
 const legs=surface()
 legs.drawImage(sheet(0),230-centers[denim],0)
 paintPiece(legs,denim,jeans,tone,true)
 if(shoe!==denim)studioShoes(legs,sheet(0),shoe)
 // Preserve the selected sleeves and wrists. Bring only the waistband up
 // to the curved tee hem, then fade the studio backgrounds into each other.
 const hem=layer===2?519:layer===3?519:layer===4?523:521
 const waist=denim===1?529:520
 const join=ctx.getImageData(0,hem,460,620-hem)
 const lower=legs.getImageData(0,waist,460,620-waist)
 for(let y=hem;y<620;y++){
  const row=Math.round(waist+(y-hem)*(620-waist)/(620-hem))
  for(let x=0;x<460;x++){
   const d=Math.abs(x-230)
   if(d<105&&layer===2&&y<hem+5*(d/105)**2)continue
   if(d>=105&&y<534)continue
   // Ease between arm widths, especially from bare arms into hands.
   const wrist=Math.min(1,Math.max(0,(y-534)/18))
   const blend=d>151?Math.max(0,(y-540)/80):d>=105?wrist:1
   const k=4*((y-hem)*460+x),j=4*(((d>=105?y:row)-waist)*460+x)
   for(let c=0;c<3;c++)join.data[k+c]+=(lower.data[j+c]-join.data[k+c])*blend
  }
 }
 ctx.putImageData(join,0,hem)
 ctx.drawImage(legs.canvas,0,620,460,404,0,620,460,404)
 if(cap){
  // Leave space above the crown and keep the studio backdrop seamless.
  const framed=surface(460,1042)
  framed.drawImage(ctx.canvas,0,0,460,1,0,0,460,18)
  framed.drawImage(ctx.canvas,0,18)
  const offset=({1:-2,2:-2,4:-1})[coat??layer]||0
  framed.drawImage(cap,175+offset,18,110,90)
  return framed.canvas
 }
 return ctx.canvas
}
async function drawStudio(root,items,tone){
 const plan=studioPlan(items)
 if(!plan)return
 const {layer,coat,hat,tee}=plan
 const request=Symbol()
 root.preview=request
 try{
  const needed=new Set([0,Math.floor(layer/3)])
  if(coat!==null)needed.add(Math.floor(coat/3))
  const [sheets,cap,print]=await Promise.all([
   Promise.all(studioSheets.map((src,i)=>needed.has(i)?studioAsset(src):null)),
   hat&&studioAsset('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="330" height="270" viewBox="0 0 110 90">'+headwear(hat)+'</svg>')),
   layer===2&&printArea(tee)&&studioAsset(tee.studio[0]).catch(()=>null)
  ])
  if(!root.isConnected||root.preview!==request)return
  const canvas=renderStudio(plan,tone,sheets,cap,print)
  canvas.setAttribute('role','img')
  canvas.setAttribute('aria-label','Studio mannequin wearing '+items.map(x=>x.name).join(', '))
  root.replaceChildren(canvas)
  const note=plan.missing.length?'Neutral placeholders for '+plan.missing.join(', ')+'.':'Approximate colors, cuts and prints.'
  root.closest('.fitting').querySelector('small').textContent='Studio preview · '+note+(plan.accessory?' Accessories appear in Flat lay.':'')
 }catch(err){
  if(root.isConnected&&root.preview===request)root.innerHTML=mannequin(items,tone)
  console.warn('Studio preview unavailable',err)
 }
}
