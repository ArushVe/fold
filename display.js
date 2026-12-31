// Display windows in review-sheet coordinates. Keep the imported photos unchanged.
const denimFrames={
 8717:[352,500,'M114 42 L155 43 192 52 264 45 274 83 302 188 311 245 325 284 352 500 258 500 253 485 231 392 213 310 198 254 186 208 180 214 190 259 170 357 138 491 49 470 64 366 84 244 102 155Z','49 40 303 460'],
 8718:[307,500,'M49 14 Q78 28 119 25 L127 31 151 27 192 24 219 15 245 100 307 500 221 500 201 407 176 309 140 188 121 274 111 364 101 500 0 500 0 0Z','0 14 307 486'],
 8719:[360,500,'M121 14 L140 22 181 19 285 0 360 0 360 500 254 500 249 478 239 384 222 247 209 192 195 239 172 366 162 500 60 500 58 458 63 388 90 193 100 114Z','55 0 305 500'],
 8721:[350,500,'M105 28 L145 33 212 26 266 17 283 65 350 252 350 500 262 500 255 475 240 381 219 301 195 222 166 327 137 470 123 500 0 500 0 396 69 249 87 143 99 83Z','20 17 330 483'],
 8723:[500,324,'M0 0 H500 V227 L407 257 341 272 256 287 189 300 0 324 V214 L35 210 63 201 154 183 230 168 285 153 199 138 101 129 34 118 0 114Z','0 0 324 500']
}
const neckline={
 8701:[138,51],8703:[145,39],8705:[131,41],8707:[124,47],8708:[125,44],
 8709:[137,38],8711:[116,47],8712:[132,46],8713:[135,41],8716:[117,28]
}
let viewIndex=0
// Reuse a matching clean flat lay when available. Keep the source intact.
function templateFor(item){
 if(item.studio||!item.src)return
 const kind=kindOf(item)
 const shape={'Zip-up hoodie':'Pullover hoodie','Overshirt':'Work jacket','Bomber jacket':'Jacket'}[kind]||kind
 if(!['Tee','Pullover hoodie','Work jacket','Quarter-zip','Jacket','Rugby polo','Jeans'].includes(shape))return
 return db.items.find(y=>y.studio&&kindOf(y)===shape&&!/graphic|collared/i.test(y.name))
}
function studioFlat(item,ref,stretch){
 const id='fabric'+(++viewIndex)
 const photo=garment(ref,stretch).replace('class="garment"','width="100" height="100"')
 const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255)
 const [r,g,b]=rgb(ref.color),base=.25*r+.5*g+.25*b
 const matrix=rgb(item.color).map(v=>{
  const slope=Math.min(1.7,Math.max(.32,v/Math.max(.1,base)))
  return [slope*.25,slope*.5,slope*.25,0,v-slope*base].join(' ')
 }).join(' ')
 const zip=kindOf(item)==='Zip-up hoodie'?'<path d="M50 18V92" stroke="#181818" stroke-width="1.3"/><path d="M50 18V92" stroke="#c8c5bc" stroke-width=".52" stroke-dasharray=".32 .15"/><rect x="49.35" y="18" width="1.3" height="3" rx=".4" fill="#bfbcb6"/>':''
 return '<svg class="garment" aria-label="Approximate studio style" viewBox="0 0 100 100"><defs><filter id="'+id+'" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="'+matrix+' 0 0 0 1 0"/></filter></defs><g filter="url(#'+id+')">'+photo+'</g>'+zip+'</svg>'
}
function garment(item,stretch=false){
 if(!item.src)return concept(item)
 if(!db.originals){
  const ref=templateFor(item)
  if(ref)return studioFlat(item,ref,stretch)
 }
 if(item.studio&&!db.originals){
  const [src,i]=item.studio
  if(item.studio[2]==='footwear'){
   const y=i*512
   return '<svg class="garment" viewBox="207 '+y+' 610 512" preserveAspectRatio="'+(stretch?'none':'xMidYMid meet')+'"><svg y="'+y+'" width="1024" height="512" overflow="hidden"><image y="'+(-y)+'" width="1024" height="1536" href="'+esc(src)+'"/></svg></svg>'
  }
  const x=(i%2)*100,y=Math.floor(i/2)*100
  const denim=item.type==='Bottoms',inset=stretch&&denim?16:0
  const box=[x+inset,y,100-2*inset,100].join(' ')
  return '<svg class="garment" viewBox="'+box+'" preserveAspectRatio="'+(stretch?'none':'xMidYMid meet')+'"><svg x="'+x+'" y="'+y+'" width="100" height="100" overflow="hidden"><image x="'+(-x)+'" y="'+(-y)+'" width="200" height="200" href="'+esc(src)+'" preserveAspectRatio="none"/></svg></svg>'
 }
 if(item.studio?.[2]==='footwear')return '<svg class="garment" viewBox="0 0 100 100" preserveAspectRatio="'+(stretch?'none':'xMidYMid meet')+'"><image transform="rotate(-90 50 50)" width="100" height="100" href="'+esc(item.src)+'"/></svg>'
 const n=Number(item.source?.slice(4,8)), neck=neckline[n]
 let frame=denimFrames[n]
 if(neck){
  let [w,y]=neck
  frame=[w,210,'M0 '+y+' H'+w+' V210 H0Z','0 '+y+' '+w+' '+(210-y)]
 }
 if(!frame)return '<img alt="" draggable="false" src="'+esc(item.src)+'">'
 const [w,h,path,box]=frame,id='window'+(++viewIndex)
 return '<svg class="garment" viewBox="'+box+'" preserveAspectRatio="'+(stretch?'none':'xMidYMid meet')+'"><defs><clipPath id="'+id+'"><path d="'+path+'"/></clipPath></defs><g '+(n===8723?'transform="translate(0 500) rotate(-90)"':'')+' clip-path="url(#'+id+')"><image width="'+w+'" height="'+h+'" preserveAspectRatio="none" href="'+esc(item.src)+'"/></g></svg>'
}

const labs=new Map()
function lab(hex){
 if(labs.has(hex))return labs.get(hex)
 const [r,g,b]=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
 const l=Math.cbrt(.412221*r+.536333*g+.051446*b),m=Math.cbrt(.211903*r+.6807*g+.107397*b),s=Math.cbrt(.088302*r+.281719*g+.629979*b)
 const result=[.210454*l+.793618*m-.004072*s,1.977998*l-2.428592*m+.450594*s,.025904*l+.782772*m-.808676*s]
 labs.set(hex,result)
 return result
}
function distance(x,y){
 const [l,a,b]=lab(x),[L,A,B]=lab(y)
 return Math.hypot(l-L,1.6*(a-A),1.6*(b-B))
}
function hue(hex){
 let [r,g,b]=hex.slice(1).match(/../g).map(v=>parseInt(v,16)),m=Math.max(r,g,b),d=m-Math.min(r,g,b)
 if(d<17||m<46)return null
 return ((m===r?(g-b)/d:m===g?2+(b-r)/d:4+(r-g)/d)*60+360)%360
}
function colorTitle(hex){
 const [l,a,b]=lab(hex),h=hue(hex)
 if(hex==='#b8afa2')return 'stone'
 if(hex==='#525465')return 'dark blue'
 if(hex==='#515d6c')return 'blue-gray'
 if(hex==='#bcc9d4')return 'light blue'
 if(h===null||Math.hypot(a,b)<.018)return l<.27?'black':l<.42?'charcoal':l<.81?'gray':l>.92?'white':'light gray'
 if(l>.82&&h<90)return 'cream'
 if(h<14||h>=335)return l<.49?'burgundy':'red'
 if(h<46)return l<.56?'brown':'orange'
 if(h<80)return l<.68?'olive':'gold'
 if(h<165)return 'green'
 if(h<195)return 'teal'
 if(h<265)return l<.4?'navy':l>.67?'light blue':'blue'
 return h<310?'purple':'pink'
}
function match(arr){
 const top=visibleTop(arr),bottom=arr.find(x=>x.type==='Bottoms'),shoe=arr.find(x=>x.type==='Shoes')
 if(!top||!bottom)return [0,'Choose a top and bottoms to compare colors.']
 const a=top.color,b=bottom.color,ha=hue(a),hb=hue(b)
 const gap=Math.abs(lab(a)[0]-lab(b)[0]),angle=Math.abs(ha-hb),d=Math.min(angle,360-angle)
 const shade=x=>x.style&&shoppingColors[x.shade]===x.color?x.shade.toLowerCase():colorTitle(x.color)
 const title=shade(top)+' + '+shade(bottom)
 let reason,score
 if((a==='#515d6c'||a==='#232d45'||a==='#353d56')&&['#525465','#bcc9d4'].includes(b)){
  reason='The blue in the '+top.name.toLowerCase()+' echoes the denim, keeping the two shades connected.';score=4.1
 }else if(ha===null||hb===null){
  reason=ha===null&&hb===null?'The neutral pieces work together without competing for attention.':'A neutral '+(ha===null?'top':'base')+' lets the '+shade(ha===null?bottom:top)+' stand out.'
  score=3.5
 }else if(d<32){
  reason='The similar hues tie the top and bottoms together.';score=4
 }else if(d<78){
  reason='These neighboring hues create a gradual shift from top to bottoms.';score=3.8
 }else if(d>142){
  reason='The hues sit across the color wheel, so each makes the other stand out.';score=4.2
 }else{
  reason='The muted tones soften the contrast between the two hues.';score=3
 }
 if(gap>.29)reason+=' The difference in lightness defines the waist.'
 else if(gap<.12)reason+=' Similar lightness gives a continuous silhouette.'
 if(shoe){
  const targets=arr.filter(x=>x!==shoe)
  const echo=targets.sort((x,y)=>distance(x.color,shoe.color)-distance(y.color,shoe.color))[0]
  if(distance(echo.color,shoe.color)<.13){score+=.65;reason+=' The '+shoe.name+' is close in tone to the '+echo.name.toLowerCase()+'.'}
  else if(lab(shoe.color)[0]>.8)reason+=' The light shoes brighten the base.'
 }
 return [score,title[0].toUpperCase()+title.slice(1)+' · '+reason]
}
const types=['Tops','Midlayers','Jackets','Bottoms','Shoes','Hats','One-piece','Accessories']
const singular=['Top','Midlayer','Jacket','Bottoms','Shoes','Hat','One-piece','Accessory']
const garmentKinds={
 'Zip-up hoodie':'Jackets','Overshirt':'Jackets','Bomber jacket':'Jackets','Work jacket':'Jackets','Jacket':'Jackets',
 'Quarter-zip':'Midlayers','Pullover hoodie':'Midlayers','Sweatshirt':'Midlayers','Sweater':'Midlayers',
 'Rugby polo':'Tops','Tee':'Tops','Shirt':'Tops','Jeans':'Bottoms','Trousers':'Bottoms','Shorts':'Bottoms',
 'Skirt':'Bottoms','Dress':'One-piece','Sneakers':'Shoes','Cap':'Hats','Beanie':'Hats','Bag':'Accessories'
}
function kindOf(x){
 if(!x)return ''
 if(x.kind!==undefined)return x.kind
 const words=[x.model,x.name].join(' ').toLowerCase().replace(/[_-]/g,' ')
 if(/zip\s*(up|through)?\s*hood|hood.*zip/.test(words))return 'Zip-up hoodie'
 if(/over\s*shirt|shacket|flannel shirt|heather shirt/.test(words))return 'Overshirt'
 if(/rugby/.test(words))return 'Rugby polo'
 if(/quarter\s*zip|snap pullover/.test(words))return 'Quarter-zip'
 if(/hoodie/.test(words))return 'Pullover hoodie'
 if(/bomber/.test(words))return 'Bomber jacket'
 if(/t shirt/.test(words))return 'Tee'
 return Object.keys(garmentKinds).find(k=>words.includes(k.toLowerCase()))||''
}
// Catalog sections stay stable. A light outer piece occupies the middle
// slot when a shell is added and can finish the look on its own.
const flexible=x=>['Zip-up hoodie','Overshirt','Rugby polo'].includes(kindOf(x))
const wearType=x=>flexible(x)?'Midlayers':x.type
function outfitSlots(items){
 const slots=types.map(t=>items.find(x=>wearType(x)===t))
 const rugby=items.find(x=>kindOf(x)==='Rugby polo')
 if(rugby&&!slots[0]){
  slots[0]=rugby
  slots[1]=items.find(x=>x!==rugby&&wearType(x)==='Midlayers')
 }
 return slots
}
const rank=x=>types.indexOf(wearType(x))
const visibleTop=a=>['Jackets','Midlayers','Tops','One-piece'].map(t=>a.find(x=>wearType(x)===t)).find(Boolean)
const isUpper=x=>rank(x)<3
function migrate(x){
 if(x.type==='Layers')x.type=/jacket|coat|shell|blazer/i.test(x.name+' '+(x.cutName||''))?'Jackets':'Midlayers'
 return x
}
const conflict=(x,y)=>wearType(x)===wearType(y)||([x.type,y.type].includes('One-piece')&&[x.type,y.type].some(t=>['Tops','Bottoms'].includes(t)))
function concept(x){
 const pants=x.type==='Bottoms',tee=x.type==='Tops'
 const path=pants?'M29 6H71L79 129H55L50 50 45 129H21Z':tee?'M36 7Q50 18 64 7L84 14 99 38 82 48 75 37V92H25V37L18 48 1 38 16 14Z':'M35 7Q50 17 65 7L84 16 99 86 84 90 73 43V92H27V43L16 90 1 86 16 16Z'
 return '<svg class="garment" viewBox="0 0 100 '+(pants?135:100)+'"><path fill="'+x.color+'" stroke="#0002" d="'+path+'"/><path fill="none" stroke="#0003" stroke-width="1.6" d="'+(pants?'M29 13H71M50 13V50M40 13L28 27M60 13L72 27':'M35 8Q50 27 65 8M28 88H72'+(x.type==='Jackets'?'M50 18V92':''))+'"/></svg>'
}
function stackScore(a,target){
 let [score,why]=match(a)
 const upper=a.filter(isUpper).sort((x,y)=>rank(x)-rank(y))
 for(let j=1;j<upper.length;j++){
  const x=upper[j-1],y=upper[j]
  const gap=Math.abs(lab(x.color)[0]-lab(y.color)[0])
  score+=Math.min(gap,.32)*2
  if(j===upper.length-1)why+=' '+(gap>.22?'The '+x.name.toLowerCase()+' stands out against the '+y.name.toLowerCase()+'.':'The '+x.name.toLowerCase()+' and '+y.name.toLowerCase()+' keep the layers close in value.')
 }
 const [bonus,note]=personalScore(a)
 const [shape,shapeNote]=shapeScore(a),[layers,layerNote]=layerScore(a)
 const fit=paletteFit(a,target)
 const shoe=a.find(x=>x.type==='Shoes')
 const echo=shoe?Math.min(.32,...a.filter(x=>x!==shoe).map(x=>distance(x.color,shoe.color))):.16
 // Up to 30 points for personal fit, 25 for color harmony, 20 for layering,
 // 10 for proportions, 5 for footwear. The remaining 10 come from rotation.
 const harmony=.78*Math.max(0,1-fit.cost/.23)+.22*Math.min(1,score/5)
 const points=7.5*bonus+25*harmony+20*layers+10*shape+5*(1-echo/.32)
 return [points,why+note+shapeNote+layerNote]
}
const planTypes={Single:['Tops'],Midlayer:['Tops','Midlayers'],Jacket:['Tops','Jackets'],Three:['Tops','Midlayers','Jackets']}
function suggestSet(pool,pinned,plan,recent,active,target){
 const group=t=>pool.filter(x=>wearType(x)===t)
 const seen=new Map()
 for(const ids of recent.slice(0,60))for(const id of ids)seen.set(id,(seen.get(id)||0)+1)
 const use=id=>seen.get(id)||0
 const locked=t=>pinned.find(x=>wearType(x)===t)
 const least=list=>{
  const n=Math.min(...list.map(x=>use(x.id)))
  // Give harmony a choice while keeping neglected pieces in rotation.
  const limit=list.length<=4?0:1
  return list.filter(x=>use(x.id)<=n+limit)
 }
 let roles=planTypes[plan]
 if(!roles){
  const modes=['Three','Single','Jacket','Midlayer','Single','Three','Single','Jacket']
  roles=planTypes[modes[recent.length%8]]
 }
 const slots=new Set([...roles,'Bottoms','Shoes',...pinned.map(wearType)])
 const pinnedMid=locked('Midlayers')
 if(!locked('Tops')&&kindOf(pinnedMid)==='Rugby polo'&&!roles.includes('Midlayers'))slots.delete('Tops')
 if(!locked('Jackets')&&pinnedMid?.type==='Jackets'&&roles===planTypes.Jacket)slots.delete('Jackets')
 if(plan==='Auto'&&recent.length%4===2)slots.add('Hats')
 if(plan==='Auto'&&recent.length%6===4)slots.add('Accessories')
 if(plan==='Auto'&&recent.length%8===6&&group('One-piece').length&&!pinned.some(x=>['Tops','Bottoms'].includes(x.type)))slots.add('One-piece')
 if(slots.has('One-piece')){slots.delete('Bottoms');slots.delete('Tops')}
 // In a two-layer plan reserve one flexible slot. This prevents
 // choosing both a rugby and an overshirt for the same position.
 const lightJackets=group('Midlayers').filter(x=>x.type==='Jackets')
 const allowLight=slots.has('Jackets')&&!slots.has('Midlayers')&&!locked('Jackets')&&lightJackets.length
 const choices=[]
 for(const t of types.filter(t=>slots.has(t))){
  let list=group(t)
  if(t==='Tops'&&!slots.has('Midlayers')&&!allowLight)list=list.concat(group('Midlayers').filter(x=>kindOf(x)==='Rugby polo'))
  if(t==='Jackets'&&allowLight)list=list.concat(lightJackets)
  if(locked(t))list=[locked(t)]
  else if(t==='Tops'&&slots.has('Midlayers')&&list.some(x=>kindOf(x)==='Tee'))list=list.filter(x=>kindOf(x)==='Tee')
  if(list.length)choices.push(target?list:least(list))
 }
 let best=-Infinity,look=[]
 const visit=a=>{
  if(a.some((x,i)=>a.slice(0,i).some(y=>conflict(x,y))))return
  const ids=a.map(x=>x.id)
  let score=target?-500*paletteFit(a,target).cost:stackScore(a)[0]+Math.random()*.6
  let repeats=0
  if(!target)for(const x of a)if(!pinned.includes(x)){
   repeats+=.45*use(x.id)+Number(active.includes(x))
   for(const [i,prev] of recent.slice(0,5).entries())if(prev.includes(x.id))repeats+=1/(i+1)
  }
  if(!target)score+=10/(1+repeats/Math.max(1,a.length-pinned.length))
  if(!target&&recent.slice(0,18).some(r=>r.length===ids.length&&ids.every(id=>r.includes(id))))score-=35
  if(score>best){best=score;look=a}
 }
 const size=choices.reduce((p,c)=>p*c.length,1)
 function search(i,a){if(i===choices.length)return visit(a);for(const x of choices[i])search(i+1,[...a,x])}
 if(size<=3000)search(0,[])
 else for(let n=0;n<1500;n++)visit(choices.map(c=>c[Math.floor(Math.random()*c.length)]))
 return look
}
// The last flag keeps occasion wear available only by explicit request.
const shoppingStyles=[
 ['sweatshirt','Midlayers',/sweat[- ]?shirt|crewneck/i],
 ['hoodie','Midlayers',/hoodie/i],
 ['quarter-zip','Midlayers',/quarter[- ]?zip/i],
 ['sweater','Midlayers',/sweater|jumper/i],
 ['cardigan','Midlayers',/cardigan/i],
 ['tee','Tops',/tee|t[- ]?shirt/i],
 ['rugby polo','Tops',/rugby|polo/i],
 ['flannel overshirt','Jackets',/flannel/i],
 ['heather overshirt','Jackets',/heather.*overshirt/i],
 ['overshirt','Jackets',/overshirt|shacket/i],
 ['jacket','Jackets',/jacket|bomber|coat/i],
 ['jeans','Bottoms',/jeans|denim|565|578/i],
 ['chinos','Bottoms',/chino/i],
 ['trousers','Bottoms',/trouser/i],
 ['dress shirt','Tops',/dress shirt|oxford/i,true],
 ['zip-up hoodie','Jackets',/zip[-_ ]*up[-_ ]*hoodie/i],
 ['bomber jacket','Jackets',/bomber/i]
]
const shoppingColors={
 'Forest green':'#284c3b',Burgundy:'#843749',Navy:'#263656',Olive:'#656948',
 Sand:'#c4b393',Cream:'#eee6cf','Powder blue':'#aac8e1',Sage:'#899e83',
 Gray:'#a4a5a6',Charcoal:'#47494d',Black:'#212124',White:'#fafafa',
 'Denim blue':'#537194',Rust:'#a34c32',Camel:'#bd9869',Chocolate:'#563d35',
 Plum:'#67415d',Teal:'#236465','Dusty rose':'#bf8384',Cobalt:'#3154a2'
}
const ideas=shoppingStyles.flatMap(([style,type],i)=>Object.entries(shoppingColors).map(([shade,color])=>({
 id:'idea-'+i+'-'+color.slice(1),style,type,shade,name:shade+' '+style,color,brand:''
})))
function recommendations(owned,wanted,focus='',hidden=[]){
 const suggestions=[]
 const catalog=[...owned,...wanted]
 for(const [style,type,pattern,formal] of shoppingStyles){
  if(focus?style!==focus:formal||hidden.includes(style))continue
  const same=catalog.filter(x=>x.type===type)
  const similar=x=>x.style?x.style===style:pattern.test([kindOf(x),x.name,x.model,x.misc].join(' '))
  const familiar=owned.some(x=>x.type===type&&similar(x))
  const partners=owned.filter(x=>type==='Bottoms'?isUpper(x):x.type==='Bottoms')
  if(!partners.length)continue
  for(const idea of ideas.filter(x=>x.style===style)){
   const novelty=Math.min(.35,...same.map(x=>distance(x.color,idea.color)))
   if(novelty<.085&&(!focus||same.some(x=>similar(x)&&distance(x.color,idea.color)<.085)))continue
   const options=partners.map(x=>({x,cost:paletteFit([idea,x]).cost}))
   const close=options.filter(o=>o.cost<closeMatch)
   const strongest=(close.length?close:options).sort((a,b)=>a.cost-b.cost).slice(0,5)
    .map(({x})=>({x,score:stackScore([idea,x])[0]})).sort((a,b)=>b.score-a.score)
   const matches=strongest.slice(0,3).map(o=>o.x)
   const score=strongest[0].score+18*close.length/partners.length+novelty*20+(familiar?5:0)
   suggestions.push({...idea,matches,score,count:close.length,total:partners.length,why:match([idea,matches[0]])[1]})
  }
 }
 const picked=[]
 for(const x of suggestions.sort((a,b)=>b.score-a.score)){
  if(picked.some(y=>distance(x.color,y.color)<.10||(!focus&&y.type===x.type)))continue
  picked.push(x)
  if(picked.length===3)break
 }
 return picked
}
const rules=[
 [/zip[- ]?(?:up|through)?[- ]?hood|hood.*zip|bomber/,'Jackets'],
 [/over[- ]?shirt|shacket|flannel shirt|heather shirt/,'Jackets'],
 [/hoodie|sweat[- ]?shirt|crewneck|quarter[- ]?zip|pullover|cardigan|sweater|fleece|jumper/,'Midlayers'],
 [/jacket|outerwear|coat|parka|blazer|windbreaker/,'Jackets'],
 [/jean|denim|trousers|pants|shorts|skirt|chino|jogger|leggings/,'Bottoms'],
 [/t.?shirt|tee\b|polo|blouse|shirt|tank.top/,'Tops'],
 [/shoe|sneaker|boot|footwear|sandal|trainer|\b(?:samba|gazelle|spezial)\b/,'Shoes'],
 [/hat\b|baseball.cap|beanie|cap\b/,'Hats'],[/dress|jumpsuit/,'One-piece'],[/belt|scarf|handbag|sunglasses/,'Accessories']
]
function infer(info,owned){
 const near=(info.neighbors||[]).map(n=>({...n,item:owned.find(x=>x.id===n.id)})).filter(n=>n.item)
 const label=(info.labels||[]).map(l=>rules.find(([re])=>re.test(l.toLowerCase().replaceAll('_',' ')))?.[1]).find(Boolean)
 const first=near[0],scores={}
 for(const n of near.slice(0,4))scores[n.item.type]=(scores[n.item.type]||0)+Math.exp(-9*n.distance)
 const vote=Object.keys(scores).sort((a,b)=>scores[b]-scores[a])[0]
 // Text from product screenshots can disambiguate visually similar garments.
 const description=(info.words||'').toLowerCase().replaceAll('_',' ')
 const hint=rules.find(([re])=>re.test(description))?.[1]
 const ambiguous=scores.Tops&&scores.Midlayers&&Math.abs(scores.Tops-scores.Midlayers)<.1*Math.max(scores.Tops,scores.Midlayers)&&['Tops','Midlayers'].includes(vote)
 const fallback=info.labels?.includes('bathrobe')?'Midlayers':ambiguous?'Tops':vote
 const type=first?.distance<.42?first.item.type:hint||label||fallback||'Tops'
 const brand=['Wrangler','Nike','Adidas','Uniqlo','Puma','Zara','Patagonia','New Balance','Gap','Ralph Lauren','Carhartt','Champion','Reebok','Vans','Converse','The North Face','H&M','Lululemon'].find(b=>new RegExp('\\b'+b+'\\b','i').test(info.words))||(/levi.?s/i.test(info.words)?'Levi’s':'')
 return {type,brand,near:first?.item,uncertain:!label&&!(first?.distance<.45)}
}

// A structured filename is an explicit description. Ignore camera and screenshot IDs.
function filenameDetails(filename){
 const stem=filename.replace(/\.[^.]+$/,'')
 const parts=stem.split('_').map(s=>/^(unknown|n-a|na|none|-)$/i.test(s.trim())?'':s.trim())
 if(parts.length<3||/^(?:img|dscf?|pxl|mvimg|vid|photo|image|screenshot|screen[ _-]?shot|whatsapp)[ _-]+\d/i.test(stem)||/^\d{6,}_/.test(stem))return {}
 const [brand,item,size,...extra]=parts
 // Avoid treating arbitrary captions like photo_from_store as clothing metadata.
 const commonSize=/\d|^(?:x*[sml]|[sml]t|small|medium|large|extra[- ](?:small|large)|one[- ]?size(?:[- ]fits[- ]all)?|os(?:fa|fm)?|free(?:[- ]size)?|uni(?:versal)?|[sml][- /][sml])$/i
 if(size&&!commonSize.test(size)&&!rules.some(([re])=>re.test(item.toLowerCase())))return {}
 return {brand:brand.replaceAll('-',' '),name:item.replaceAll('-',' '),size,misc:extra.join('_')}
}

const simpleNames={Tops:'tee',Midlayers:'sweatshirt',Jackets:'jacket',Bottoms:'jeans',Shoes:'shoes',Hats:'hat','One-piece':'dress',Accessories:'accessory'}
function basicLabel(color,type,detail=''){
 const words=detail.toLowerCase().replaceAll('_',' ')
 const specific=words.match(/\b(hoodie|cardigan|sweater|pullover|polo|shorts|trousers|pants|skirt|chinos|coat|blazer|beanie|cap|boots|sneakers|sandals|jumpsuit|belt|scarf|handbag|sunglasses)\b/)?.[0]
 const item=specific&&rules.some(([re,t])=>t===type&&re.test(specific))?specific:simpleNames[type]
 return colorTitle(color).replace(/[ -]+/g,'_')+'_'+item
}
function styleLabel(color,kind){
 return (colorTitle(color)+' '+kind).toLowerCase().replace(/[ -]+/g,'_')
}
function importDetails(filename,color,info,owned){
 const parsed=filenameDetails(filename)
 const guess=infer(info,owned)
 const item=parsed.name?.toLowerCase()||''
 const category=rules.find(([re])=>re.test(item))?.[1]
 const styles=(info.styles||[]).filter(k=>Object.hasOwn(garmentKinds,k))
 // A near-identical owned photo is stronger evidence than an image prompt.
 const repeat=info.neighbors?.[0]?.distance<.18&&kindOf(guess.near)
 const named=kindOf({name:parsed.name})
 const kind=!parsed.name&&styles.length>0&&(repeat||styles[0])
 const type=garmentKinds[named]||category||garmentKinds[kind]||guess.type
 const detail=(info.labels||[]).join(' ')
 const auto=!parsed.name
 const fields={type,color,name:parsed.name||basicLabel(color,type,detail),
  brand:parsed.brand||guess.brand||'',size:parsed.size||'',misc:parsed.misc||''}
 if(kind){
  fields.kind=kind
  fields.name=styleLabel(color,kind)
 }
 return {fields,guess:{...guess,styles,type,auto,detail,uncertain:!category&&guess.uncertain,fromFile:!!parsed.brand}}
}

// Identify the original jacket designs independently of color and layer order.
function jacketDesign(item){
 if(!item)return null
 const description=[item.brand,item.model,item.name].join(' ')
 if(/\b(?:JW[ .-]*Anderson|JWA)\b/i.test(description))return 'jwa'
 if(/\bWrangler\b/i.test(description))return 'wrangler'
 // The four imported jacket photos share one flat-lay sheet. Keep their
 // identity when a user renames the item or changes its color swatch.
 if(item.studio){
  const design={IMG_8701:'wrangler',IMG_8705:'wrangler',IMG_8709:'stand',IMG_8713:'jwa'}[item.source?.split('.')[0]]
  if(design)return design
 }
 if(/^navy jacket$/i.test(item.name))return 'stand'
 if(/^olive collared jacket$/i.test(item.name))return 'jwa'
 if(/^(black|blue.gray) work jacket$/i.test(item.name))return 'wrangler'
 return 'generic'
}

// A shared front view for the studio canvas and the illustrated mannequin.
// No image URLs or unescaped catalog strings enter the embedded SVG.
function headwear(hat){
 if(!hat)return ''
 const yarn=/^#[a-f0-9]{6}$/i.test(hat.color)?hat.color:'#41464c'
 const beanie=/beanie|knit hat/i.test(hat.name)
 const tech=beanie&&(/georgia tech/i.test(hat.name)||hat.source==='IMG_8726.HEIC')
 const ny=/\bNY\b/i.test(hat.name)||hat.source==='IMG_8724.HEIC'
 const stitched=/black embroidered/i.test(hat.name)||hat.source==='IMG_8725.HEIC'
 const light=`<defs>
 <radialGradient id="hatLight" cx=".36" cy=".24" r=".72">
 <stop stop-color="#fff" stop-opacity=".22"/><stop offset=".45" stop-color="#fff" stop-opacity=".03"/>
 <stop offset=".77" stop-color="#000" stop-opacity=".16"/><stop offset="1" stop-color="#000" stop-opacity=".58"/></radialGradient>
 <linearGradient id="hatEdge"><stop stop-opacity=".6"/><stop offset=".24" stop-color="#fff" stop-opacity=".08"/><stop offset=".6" stop-opacity="0"/><stop offset="1" stop-opacity=".55"/></linearGradient>
 <linearGradient id="hatShade" x2="0" y2=".84"><stop stop-opacity=".82"/><stop offset="1" stop-opacity="0"/></linearGradient>
 <pattern id="hatKnit" width="2.6" height="4" patternUnits="userSpaceOnUse"><path d="M0 0V4" stroke="#000" opacity=".46"/><path d="M1 0l.55 2L1 4" stroke="#fff" opacity=".18" fill="none"/></pattern>
 <pattern id="hatWeave" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0 3L3 0" stroke="#fff" opacity=".08"/></pattern>
 </defs>`
 const fabric=(d,glow='hatLight')=>`<path d="${d}" fill="${yarn}"/><path d="${d}" fill="url(#${glow})"/><path d="${d}" fill="url(#${beanie?'hatKnit':'hatWeave'})"/>`
 const shadow=`<path d="M17 54Q55 36 93 54L91 83Q55 72 19 83Z" fill="url(#hatShade)"/>`
 if(beanie){
  const cuff='M10 46Q55 36 100 46C103 47 103 64 100 70Q55 64 10 70Q7 49 10 46Z'
  const stripe=tech?`<path d="M9 53Q55 44 101 53" stroke="#17253f" stroke-width="11" fill="none"/>
   <path d="M9 53Q55 44 101 53" stroke="#efca6d" stroke-width="3" fill="none"/>
   <path d="M51 23C46 13 32 17 32 27C32 38 46 40 52 35V28H44M50 26V21H75V26M62 21V39M56 39H68" fill="none" stroke="#f1e8d2" stroke-width="4"/>
   <path d="M22 51l7 3 5-3-3 7-6 1Z" fill="#d7ad53" stroke="#1b2841"/>`:''
  return light+shadow+fabric('M11 51Q9 6 54 5Q101 5 99 51Z')+
   '<path d="M54 6Q33 11 29 45M56 6Q77 11 81 45" fill="none" stroke="#0003"/>'+
   '<path d="M11 46Q55 34 99 46" fill="none" stroke="#0005" stroke-width="4"/>'+
   fabric(cuff,'hatEdge')+stripe+`<path d="${cuff}" fill="url(#hatKnit)"/><path d="M10 46Q55 36 100 46" fill="none" stroke="#fff3"/>`
 }
 const logo=ny?`<path d="M46 42V21L63 43V21M42 21H49M60 21H66M42 42H50M59 43H66M42 26L55 35L68 26M55 35V47M51 47H59" fill="none" stroke="#17213c" stroke-width="2.8" stroke-linejoin="round"/>`:
  stitched?`<path d="M77 36L80 31L83 35L86 33L88 42L82 47L78 44ZM78 38L87 36M81 45L84 37M79 42L85 35M83 46L87 39" fill="none" stroke="#eee9df" stroke-width="1.2"/>`:''
 return light+shadow+
  fabric('M12 63Q10 40 16 25Q24 8 55 8Q86 8 94 25Q100 40 98 63Q55 46 12 63Z')+
  `<ellipse cx="55" cy="8" rx="5" ry="2.7" fill="${yarn}" stroke="#0004"/>
  <path d="M55 10V51M52 10Q26 14 24 56M58 10Q84 14 86 56" fill="none" stroke="#0004" stroke-width="1.3"/>
  <path d="M53 10V51M51 12Q27 17 26 56M59 12Q83 17 84 56" fill="none" stroke="#fff3" stroke-dasharray="1 1"/>
  <g fill="#0007" stroke="#fff3"><circle cx="33" cy="26" r="1.6"/><circle cx="77" cy="26" r="1.6"/></g>${logo}
  <path d="M12 62Q55 43 98 62L102 70Q101 75 94 71Q55 58 16 71Q9 75 8 70Z" fill="#14151b"/>`+
  fabric('M13 59Q55 40 97 59L102 69Q100 72 94 69Q55 52 16 69Q10 72 8 69Z','hatEdge')+
  '<path d="M11 67Q55 46 99 67M13 64Q55 44 97 64" stroke="#fff3" stroke-width=".8" fill="none"/>'
}

// A front-view fashion illustration. Each region is rebuilt from the current
// slots, so removing a layer never leaves a previous garment underneath.
function mannequin(items,tone){
 const [top,mid,jacket,bottom,shoes,hat,one]=outfitSlots(items)
 const color=(x,fallback='#d6d3cb')=>/^#[0-9a-f]{6}$/i.test(x?.color)?x.color:fallback
 const skin=color({color:tone},'#b47e68')
 const name=x=>[x?.name,x?.misc,x?.model,kindOf(x)].join(' ')
 const mirror=part=>part+'<g transform="translate(300 0) scale(-1 1)">'+part+'</g>'
 const path=(d,fill,extra='')=>'<path d="'+d+'" fill="'+fill+'" '+extra+'/>'
 const seam=(d,stroke='#0003',width=1)=>path(d,'none','stroke="'+stroke+'" stroke-width="'+width+'"')
 const shade=(d,base,light='foldRound')=>path(d,base)+path(d,'url(#'+light+')')
 const gradient=(id,stops,vertical=false)=>'<linearGradient id="'+id+'" '+(vertical?'x2="0" y2="1"':'')+'>'+stops.map(([pos,c])=>'<stop offset="'+pos+'" stop-color="'+c+'"/>').join('')+'</linearGradient>'
 const defs='<defs>'+gradient('foldRound',[[0,'#0004'],[.08,'#0001'],[.26,'#fff2'],[.53,'#fff0'],[.84,'#0002'],[1,'#0006']])+
 gradient('foldBody',[[0,'#0005'],[.08,'#0002'],[.24,'#fff1'],[.55,'#fff0'],[.89,'#0002'],[1,'#0006']])+
 gradient('foldFall',[[0,'#0005'],[.22,'#0000'],[.84,'#fff1'],[1,'#0002']],true)+
 '<radialGradient id="foldHead" cx="36%" cy="31%" r="68%"><stop stop-color="#fff3"/><stop offset=".6" stop-color="#fff0"/><stop offset="1" stop-color="#0006"/></radialGradient></defs>'
 const head=shade('M134 77L132 103L112 116L150 153L188 116L168 103L166 77Z',skin,'foldFall')+
 shade('M121 57C120 31 133 21 150 21S180 31 179 57Q179 81 158 95Q150 100 142 95Q121 81 121 57',skin,'foldHead')
 const cap=hat?'<g transform="translate(109 7) scale(.745)">'+headwear(hat)+'</g>':''
 const shoe=mirror(shade('M81 593L121 594L124 628Q124 639 96 639L67 639Q57 637 62 624L76 610Z',color(shoes),'foldFall')+
 path('M61 627Q79 633 124 626L124 636Q112 644 65 639Q59 637 61 627Z',shoes&&/samba|gazelle|spezial/i.test(name(shoes))?'#997451':'#e2dfd6')+
 seam('M63 623Q80 615 101 629M105 628L116 607')+seam('M80 611L100 612M76 615L96 616M73 619L93 620',shoes?'#fff9':'#fff3',2))
 const shorts=/shorts/i.test(name(bottom))
 const skirt=/skirt/i.test(name(bottom))||/dress/i.test(name(one))
 const denim=color(bottom||one)
 const legs=mirror(shade('M86 408L134 408L120 606H83Z',skin))
 const pant=shorts?'M81 318L150 318V393L141 451L72 448Z':
 'M82 317L150 317V391L144 433L138 489L141 500L137 510L137 569L132 590L136 596L127 611Q96 606 72 615L68 606L74 599L67 588L70 574L67 508L72 493L69 485L74 396Z'
 const pants=skirt?legs+shade('M83 319H217L245 518Q150 532 55 518Z',denim,'foldBody'):
 (shorts?legs:'')+mirror(shade(pant,denim)+path(pant,'url(#foldFall)')+
 seam('M85 329Q88 361 116 359M82 330L77 438','#fff4')+
 (shorts?'':seam('M77 438L71 485L75 493L70 508L73 575M74 605Q111 598 131 604','#fff4')+
 path('M72 493L112 482L82 494L101 507ZM68 588Q112 597 132 576Q120 596 92 596L121 602L74 599Z','#0002')+
 path('M74 500L123 520L78 508ZM78 581L117 591L76 587Z','#fff2')))+
 seam('M150 334V391M160 336V368Q160 381 150 381')
 const outer=jacket||mid||top||one
 const polo=/rugby|polo/i.test(name(top))
 const long=!!(jacket||mid||polo||/long sleeve|dress shirt/i.test(name(outer)))
 const hands=mirror(shade('M48 326L72 325L78 351L77 369Q73 373 69 362L68 379Q66 385 56 378L48 367L45 349Z',skin)+seam('M52 361L57 378M57 362L62 380M62 364L66 378'))
 const arm='M39 212L72 211L70 268L72 338L48 338L35 270Z'
 const sleeve=long?'M83 124Q65 124 57 150L34 235L32 263L36 273L32 287L39 322L75 319L80 269L90 206Z':
 'M82 124Q65 125 57 147L31 218L76 233L92 190Z'
 const sleeves=hands+mirror((long?'':shade(arm,skin))+shade(sleeve,color(outer))+
 (long?path('M33 259L68 271L36 272L58 285L33 280ZM40 311L72 295L60 310Z','#0002')+
 shade('M38 317L75 312L76 334L41 340Z',color(outer))+seam('M42 335L73 330','#fff3'):seam('M34 213L75 227')))
 function body(item,hem){
  const outline='M129 104Q150 126 171 104L217 124Q212 183 221 239L218 275L223 '+hem+'Q150 '+(hem+8)+' 77 '+hem+'L82 275L79 242Q88 175 83 124Z'
  return shade(outline,color(item),'foldBody')+seam('M79 '+(hem-5)+'q71 8 142 0M125 105Q150 139 175 105')+
   path('M83 168L106 214L88 193L80 240ZM218 269L191 299L218 283L211 311L222 318ZM80 299L118 317L82 311Z','#0001')
 }
 const base=body(top||one,343)+(polo||/dress shirt/i.test(name(top))?mirror(path('M125 101L150 120L131 139L113 111Z','#ede9dd'))+seam('M150 120V161'):'')
 const hood=/hoodie/i.test(name(mid))
 const zip=/zip|snap|pullover/i.test(name(mid))
 const middle=!mid?'':body(mid,327)+shade('M78 317Q150 323 222 317L219 336Q150 343 81 336Z',color(mid),'foldBody')+
 (hood?mirror(shade('M150 133Q100 118 98 106Q102 86 132 94L132 103Z',color(mid))+seam('M136 126L132 178','#0006',2))+
 seam('M99 292Q118 279 119 253H181Q182 279 201 292V314H99Z')+(kindOf(mid)==='Zip-up hoodie'?seam('M150 133V338','#d0cac3',1.6):''):
 ['Rugby polo','Overshirt'].includes(kindOf(mid))?mirror(path('M125 101L150 120L131 139L113 111Z',color(mid)))+seam('M150 120V'+(kindOf(mid)==='Overshirt'?336:161)):
 zip?mirror(shade('M150 147L116 114L119 89L132 97L150 123Z',color(mid)))+seam('M150 141V195','#0006',4)+seam('M150 141V195','#fff7'): '')
 function jacketFront(design){
  const cloth=color(jacket)
  const panel=shade('M121 104L80 124Q67 141 74 200L77 260L72 324L134 326L134 164Q133 131 121 104Z',cloth,'foldBody')+
   path('M134 164L140 326H134Z','#0002')+seam('M131 151L131 322L75 320','#fff4')+seam('M133 159V325','#d7cbb7',1.6)
  const snap=(x,y)=>'<circle cx="'+x+'" cy="'+y+'" r="2.6" fill="#b49865" stroke="#493a2b"/>'
  const welt=seam('M82 293L99 240L107 243L90 296Z','#0007',1.6)+seam('M84 292L100 242','#fff4')
  let trim='',detail=''
  if(design==='stand'){
   trim=welt+shade('M110 114L117 85Q120 102 144 111L134 154L119 136Z',cloth)+
    seam('M117 88Q123 106 142 112L134 148M82 133L112 119','#fff4')
   detail=shade('M184 92L187 119L170 150L149 136Z',cloth)+snap(161,135)+[118,155,233,314].map(y=>snap(127,y)).join('')
  }else if(design==='jwa'){
   trim=shade('M120 95L99 139L123 128L135 153L129 112Z',cloth)+
    seam('M100 137L124 126M76 257L106 228Q124 241 122 315H76','#fff5',1.5)+seam('M77 264L109 234','#0006',3)
   detail=seam('M195 305L198 310L200 304L202 310L205 303L208 310','#dedbc98a')
  }else if(design==='wrangler'){
   trim=shade('M120 94L98 131L122 126L135 148L129 113Z','#272426')+seam('M83 288L94 238L101 240L90 290Z','#0008',2)
   detail=seam('M178 182H213','#161618',6)+seam('M178 182H213M179 182V188','#b5ac9d',1.5)
  }
  return mirror(panel+trim)+detail
 }
 const coat=jacket?jacketFront(jacketDesign(jacket)):''
 return '<svg class="figure" role="img" aria-label="Mannequin wearing '+esc(items.map(x=>x.name).join(', '))+'" viewBox="0 0 300 660">'+defs+
 '<ellipse cx="150" cy="637" rx="111" ry="10" fill="#31261814"/>'+head+cap+shoe+pants+sleeves+base+middle+coat+'</svg>'
}
