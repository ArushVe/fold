// Coordinates are in the 1536 × 1024 studio sheets. Each column has
// a different neckline, hem and shoulder shape but shares a standing pose.
const studioScenes=[
 // centre, hem centre, hem edge, shoulder-to-cuff half-width samples
 [304,520,517,[37,71,116,137,149,161,169,173,171,162]],
 [767,525,529,[33,64,120,138,151,163,171,172,170,160]],
 [1232,519,525,[32,62,114,133,144,155,166,109,104,102]],
 [303,521,517,[44,55,116,137,149,159,166,170,164,145]],
 [765,523,523,[61,78,115,135,148,158,166,170,165,148]],
 [1231,520,522,[34,54,111,130,144,154,162,166,163,146]],
 [303,521,518,[36,71,118,135,148,160,169,173,170,160]],
 [765,530,527,[65,78,123,140,150,161,170,174,170,158]],
 [1230,522,520,[44,52,120,140,152,164,171,173,170,159]],
 [303,523,520,[44,55,116,137,149,159,166,170,164,145]],
 [763,525,523,[37,71,116,137,149,161,169,173,171,162]],
 [1230,526,525,[65,78,123,140,150,161,170,174,170,158]]
]
function studioScene(items){
 const [tee,mid,jacket,jeans,shoes,hat,one,accessory]=types.map(type=>items.find(x=>x.type===type))
 if(!tee||!jeans||!shoes||one||accessory||!/jeans/i.test(jeans.name)||!shoes.studio||hat&&!hat.studio)return -1
 const dark=/charcoal/i.test(mid?.name)
 if(mid&&!/hoodie|snap/i.test(mid.name))return -1
 if(jacket){
  if(mid)return /hoodie/i.test(mid.name)?(/navy/i.test(jacket.name)?11:7):dark?10:0
  return /olive/i.test(jacket.name)?1:/navy/i.test(jacket.name)?8:6
 }
 if(mid)return /hoodie/i.test(mid.name)?4:dark?9:3
 return /rugby/i.test(tee.name)?5:/tee/i.test(tee.name)?2:-1
}
const studioImages=new Map()
function studioAsset(src){
 if(!studioImages.has(src))studioImages.set(src,load(src).catch(err=>{studioImages.delete(src);throw err}))
 return studioImages.get(src)
}
function studioPixels(sheet,scene){
 const c=document.createElement('canvas')
 c.width=460;c.height=1024
 const ctx=c.getContext('2d')
 ctx.drawImage(sheet,230-studioScenes[scene][0],0)
 return ctx.getImageData(0,0,460,1024)
}
const studioRGB=hex=>/^#[a-f0-9]{6}$/i.test(hex)?hex.slice(1).match(/../g).map(x=>parseInt(x,16)):null
// Trace the fabric boundaries independently of the shade of the selected item.
// Thresholding alone loses faded denim and the shaded edges of white sleeves.
function studioMask(scene){
 const c=document.createElement('canvas')
 c.width=460;c.height=1024
 const ctx=c.getContext('2d')
 ctx.translate(230-studioScenes[scene][0],0)
 ctx.fillStyle='#f00'
 const pants=[
 'M199 515L407 515L421 595Q433 725 434 811Q439 895 425 927L417 947L399 965Q382 938 340 957L319 947Q313 941 323 920C296 875 339 848 303 597Q271 835 283 896L276 941L263 962Q218 933 190 965L174 942Q163 919 169 891Q161 851 170 784L187 589Z',
 'M660 520L875 520L883 588Q908 796 899 891Q900 939 871 969Q842 936 805 963Q778 951 787 903L782 816Q801 793 769 593Q731 794 742 837L737 934L728 954L716 965Q686 937 652 966L633 935Q625 803 652 590Z',
 'M1125 516H1337L1349 589Q1372 766 1366 893L1355 948L1341 968Q1309 940 1267 965L1249 932L1255 828Q1249 713 1232 602Q1209 765 1215 884L1204 945L1193 967Q1154 935 1125 966L1105 941Q1087 847 1117 590Z'
 ]
 ctx.fill(new Path2D(pants[scene%3]))
 if(scene===2){
  ctx.fillStyle='#0f0'
  ctx.fill(new Path2D('M1194 147Q1204 168 1232 168Q1263 168 1270 147L1284 158L1328 180Q1345 188 1355 222L1398 372L1328 394L1334 523Q1230 515 1130 524L1135 393L1064 371L1109 220Q1122 185 1139 179L1181 158Z'))
 }
 return ctx.getImageData(0,0,460,1024).data
}
function shadeStudio(frame,scene,items,tone){
 const [tee,mid,jacket,jeans]=types.map(t=>items.find(x=>x.type===t))
 const [,center,edge,widths]=studioScenes[scene]
 const data=frame.data,mask=studioMask(scene)
 const skin=studioRGB(tone),shirt=studioRGB(tee.color),coat=studioRGB(jacket?.color)
 const denim=studioRGB(jeans.color)
 const column=scene%3
 const baseDenim=[184,210,52][column]
 const work=jacket&&/work|wrangler/i.test(jacket.name+' '+jacket.brand)
 const originalCoat=work&&/blue.gray/i.test(jacket.name)||scene===1||scene===8||scene===11
 const originalShirt=/white/i.test(tee.name)
 for(let y=8;y<975;y++){
  const t=Math.max(0,Math.min(8.99,(y-120)/44))
  const width=widths[Math.floor(t)]*(1-t%1)+widths[Math.ceil(t)]*(t%1)
  for(let x=48;x<412;x++){
   const k=4*(y*460+x),r=data[k],g=data[k+1],b=data[k+2],v=(r+2*g+b)/4
   const d=Math.abs(x-230),hem=center+(edge-center)*Math.min(1,d*d/10500)
   const warm=r-g>19&&g-b>8&&r-g>v*.14
   const face=d<45&&y<=(scene===5?169:173)&&(warm||d<27&&y>40&&y<148)
   const arm=d>94&&d<152&&y>(scene===2?370:513)&&y<598&&warm
   let target,base,contrast=1
   if(face||arm){
    if(!skin)continue
    target=skin;base=121;contrast=.85
   }else if(y>=hem){
    // Keep the background, the open space between the legs and the shoe uppers.
    if(!mask[k]||!denim||y>949&&d>51&&d<107)continue
    if(y<598&&d>98&&r-g>20&&g-b>10)continue
    target=denim;base=baseDenim
    contrast=column===2?1.5:1.1
   }else if(y>=115){
    const band=y>=[504,503,520,508,513,520,504,518,508,511,512,515][scene]&&d<104
    if(scene===2){
     if(originalShirt||!mask[k+1])continue
     target=shirt;base=235;contrast=1.7
    }else if(scene===5){
     if(r-g<12||b>=r||g>115||d>width+6)continue
     target=shirt;base=68
    }else if(band&&v>97){
     if(originalShirt)continue
     target=shirt;base=230
    }else if(jacket){
     if(!mid&&v>128&&d<45&&y>149){
      if(originalShirt)continue
      target=shirt;base=233;contrast=1.6
     }else if(v<130&&d<width+10&&y>120){
      if(originalCoat||work&&y<200&&v<45||scene===7&&d<32||scene===10&&d<21)continue
      target=coat;base=68
     }
    }
   }
   if(!target)continue
   const delta=(v-base)*contrast
   for(let c=0;c<3;c++)data[k+c]=target[c]+delta*(.42+target[c]/310)
  }
 }
 return frame
}
function studioShoes(ctx,sheet,index){
 const center=studioScenes[index][0]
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
async function drawStudio(root,items,tone){
 const scene=studioScene(items)
 if(scene<0)return
 const hat=items.find(x=>x.type==='Hats'),shoe=items.find(x=>x.type==='Shoes')
 const column=/samba/i.test(shoe.name)?1:/gazelle/i.test(shoe.name)?2:0
 try{
  const [sheet,first,cap]=await Promise.all([studioAsset('studio-'+Math.floor(scene/3)+'.png'),studioAsset('studio-0.png'),hat&&studioAsset(hat.studio[0])])
  if(!root.isConnected)return
  const canvas=document.createElement('canvas')
  canvas.width=460;canvas.height=1024
  canvas.setAttribute('role','img')
  canvas.setAttribute('aria-label','Studio mannequin wearing '+items.map(x=>x.name).join(', '))
  const ctx=canvas.getContext('2d')
  ctx.putImageData(shadeStudio(studioPixels(sheet,scene),scene,items,tone),0,0)
  if(column!==scene%3)studioShoes(ctx,first,column)
  if(cap){
   const beanie=/beanie/i.test(hat.name)
   ctx.drawImage(cap,hat.studio[1]%2*627+35,627+10,555,592,178,0,103,beanie?83:76)
  }
  root.replaceChildren(canvas)
  root.closest('.fitting').querySelector('small').textContent='AI studio preview · Cuts, colors and prints are approximate. See Flat lay for garment details.'
 }catch(err){console.warn('Studio preview unavailable',err)}
}
