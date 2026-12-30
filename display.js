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
function garment(item,stretch=false){
 if(!item.src)return concept(item)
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

// Selected digital approximations from https://colors.xiaoxiaodong.ai/en/world/wada
const pairs=[
 [16,'Red & pale blue','#82241f','#a7d4e4'],
 [29,'Olive & soft blue','#84875e','#97acc8'],
 [11,'Ivory & mineral gray','#ebd3a2','#a2b0ad'],
 [28,'Rust & indigo','#762c19','#051230'],
 [35,'Taupe & carmine','#b59392','#a62c37'],
 [5,'Green & deep blue','#437742','#064f6e']
]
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
function nearFace(piece){
 if(!piece||!db.skin||db.contrast==='off')return [0,'']
 const delta=Math.abs(lab(piece.color)[0]-lab(db.skin)[0])
 const goal={soft:.08,balanced:.25,strong:.44}[db.contrast]??.25
 const label=delta<.16?'Soft':delta<.35?'Medium':'Strong'
 return [1.5*Math.max(0,1-Math.abs(delta-goal)/.32),label+' contrast with your skin swatch.']
}
function closestPair(top,bottom){
 if(!top||!bottom)return [0,'']
 let best=Infinity,number
 for(const [n,,a,b] of pairs){
  const cost=Math.min(distance(top.color,a)+distance(bottom.color,b),distance(top.color,b)+distance(bottom.color,a))
  if(cost<best){best=cost;number=n}
 }
 return [Math.max(0,1.8-4.5*best),best<.29?'Close to Wada #'+number+'. ':'']
}
function hue(hex){
 let [r,g,b]=hex.slice(1).match(/../g).map(v=>parseInt(v,16)),m=Math.max(r,g,b),d=m-Math.min(r,g,b)
 if(d<17||m<46)return null
 return ((m===r?(g-b)/d:m===g?2+(b-r)/d:4+(r-g)/d)*60+360)%360
}
function colorTitle(hex){
 const [l,a,b]=lab(hex),h=hue(hex)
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
 const title=colorTitle(a)+' + '+colorTitle(b)
 let reason,score
 if((a==='#515d6c'||a==='#232d45'||a==='#353d56')&&['#525465','#bcc9d4'].includes(b)){
  reason='The blue in the '+top.name.toLowerCase()+' echoes the denim, keeping the two shades connected.';score=4.1
 }else if(ha===null||hb===null){
  reason=ha===null&&hb===null?'The neutral pieces work together without competing for attention.':'A neutral '+(ha===null?'top':'base')+' lets the '+colorTitle(ha===null?b:a)+' stand out.'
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
 const [contrast,why]=nearFace(top),[bonus,source]=closestPair(top,bottom)
 const fav=ha!==null&&db.pref&&((ha<80||ha>320)?'warm':'cool')===db.pref
 return [score+bonus+contrast+(fav?1:0),title[0].toUpperCase()+title.slice(1)+' · '+source+reason+' '+why]
}
const types=['Tops','Midlayers','Jackets','Bottoms','Shoes','Hats','One-piece','Accessories']
const singular=['Top','Midlayer','Jacket','Bottoms','Shoes','Hat','One-piece','Accessory']
const rank=x=>types.indexOf(x.type)
const visibleTop=a=>['Jackets','Midlayers','Tops','One-piece'].map(t=>a.find(x=>x.type===t)).find(Boolean)
const isUpper=x=>rank(x)<3
function migrate(x){
 if(x.type==='Layers')x.type=/jacket|coat|shell|blazer/i.test(x.name+' '+(x.cutName||''))?'Jackets':'Midlayers'
 return x
}
const conflict=(x,y)=>x.type===y.type||([x.type,y.type].includes('One-piece')&&[x.type,y.type].some(t=>['Tops','Bottoms'].includes(t)))
function concept(x){
 const pants=x.type==='Bottoms',tee=x.type==='Tops'
 const path=pants?'M29 6H71L79 129H55L50 50 45 129H21Z':tee?'M36 7Q50 18 64 7L84 14 99 38 82 48 75 37V92H25V37L18 48 1 38 16 14Z':'M35 7Q50 17 65 7L84 16 99 86 84 90 73 43V92H27V43L16 90 1 86 16 16Z'
 return '<svg class="garment" viewBox="0 0 100 '+(pants?135:100)+'"><path fill="'+x.color+'" stroke="#0002" d="'+path+'"/><path fill="none" stroke="#0003" stroke-width="1.6" d="'+(pants?'M29 13H71M50 13V50M40 13L28 27M60 13L72 27':'M35 8Q50 27 65 8M28 88H72'+(x.type==='Jackets'?'M50 18V92':''))+'"/></svg>'
}
function stackScore(a){
 let [score,why]=match(a)
 const upper=a.filter(isUpper).sort((x,y)=>rank(x)-rank(y))
 for(let j=1;j<upper.length;j++){
  const x=upper[j-1],y=upper[j]
  const gap=Math.abs(lab(x.color)[0]-lab(y.color)[0])
  score+=Math.min(gap,.32)*2
  if(j===upper.length-1)why+=' '+(gap>.22?'The '+x.name.toLowerCase()+' stands out against the '+y.name.toLowerCase()+'.':'The '+x.name.toLowerCase()+' and '+y.name.toLowerCase()+' keep the layers close in value.')
 }
 return [score,why]
}
const planTypes={Single:['Tops'],Midlayer:['Tops','Midlayers'],Jacket:['Tops','Jackets'],Three:['Tops','Midlayers','Jackets']}
function suggestSet(pool,pinned,plan,recent,active){
 const group=t=>pool.filter(x=>x.type===t)
 const use=id=>recent.filter(a=>a.includes(id)).length
 const locked=t=>pinned.find(x=>x.type===t)
 const least=list=>{
  const n=Math.min(...list.map(x=>use(x.id)))
  return list.filter(x=>use(x.id)===n)
 }
 let roles=planTypes[plan]
 if(!roles){
  const modes=['Three','Single','Jacket','Midlayer','Single','Three','Single','Jacket']
  roles=planTypes[modes[recent.length%8]]
 }
 const slots=new Set([...roles,'Bottoms','Shoes',...pinned.map(x=>x.type)])
 if(plan==='Auto'&&recent.length%4===2)slots.add('Hats')
 if(plan==='Auto'&&recent.length%6===4)slots.add('Accessories')
 if(plan==='Auto'&&recent.length%8===6&&group('One-piece').length&&!locked('Tops')&&!locked('Bottoms'))slots.add('One-piece')
 if(slots.has('One-piece')){slots.delete('Bottoms');slots.delete('Tops')}
 const choices=[]
 for(const t of types.filter(t=>slots.has(t))){
  let list=group(t)
  if(locked(t))list=[locked(t)]
  else if(t==='Tops'&&slots.has('Midlayers')&&list.some(x=>/tee|t-shirt/i.test(x.name)))list=list.filter(x=>/tee|t-shirt/i.test(x.name))
  if(list.length)choices.push(least(list))
 }
 let best=-Infinity,look=[]
 const visit=a=>{
  const ids=a.map(x=>x.id)
  let score=stackScore(a)[0]+Math.random()*.45
  for(const x of a)if(!pinned.includes(x)){
   if(active.includes(x))score-=1.3
   for(const [i,prev] of recent.slice(0,5).entries())if(prev.includes(x.id))score-=1.3/(i+1)
  }
  if(recent.slice(0,18).some(r=>r.length===ids.length&&ids.every(id=>r.includes(id))))score-=10
  if(score>best){best=score;look=a}
 }
 const size=choices.reduce((p,c)=>p*c.length,1)
 function search(i,a){if(i===choices.length)return visit(a);for(const x of choices[i])search(i+1,[...a,x])}
 if(size<=3000)search(0,[])
 else for(let n=0;n<1500;n++)visit(choices.map(c=>c[Math.floor(Math.random()*c.length)]))
 return look
}
const ideas=[
 ['Midlayers','Forest green crewneck','#284c3b'],['Tops','Powder blue Oxford shirt','#aac8e1'],['Bottoms','Camel chinos','#bd9869'],['Jackets','Tobacco suede jacket','#945632'],['Midlayers','Burgundy sweatshirt','#843749'],['Tops','Sage tee','#899e83'],['Bottoms','Olive trousers','#656948'],['Midlayers','Navy cardigan','#263656'],['Jackets','Sand overshirt','#c4b393']
].map(([type,name,color],i)=>({id:'idea'+i,type,name,color,brand:''}))
function recommendations(owned,wanted){
 const suggestions=[]
 for(const idea of ideas){
  const same=[...owned,...wanted].filter(x=>x.type===idea.type)
  const novelty=Math.min(.35,...same.map(x=>distance(x.color,idea.color)))
  if(novelty<.085)continue
  const options=owned.filter(x=>idea.type==='Bottoms'?isUpper(x):x.type==='Bottoms')
   .map(x=>({x,s:match([idea,x])[0]})).sort((a,b)=>b.s-a.s)
  if(!options.length)continue
  const best=options.filter(z=>z.s>=4)
  const matches=(best.length?best:options).slice(0,3).map(z=>z.x)
  suggestions.push({...idea,matches,score:novelty*5+options[0].s+best.length*.14})
 }
 const picked=[]
 for(const x of suggestions.sort((a,b)=>b.score-a.score))if(!picked.some(y=>y.type===x.type))picked.push(x)
 return picked.slice(0,3)
}
const rules=[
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
function importDetails(filename,color,info,owned){
 const parsed=filenameDetails(filename)
 const guess=infer(info,owned)
 const item=parsed.name?.toLowerCase()||''
 const category=rules.find(([re])=>re.test(item))?.[1]
 const type=category||guess.type
 const detail=(info.labels||[]).join(' ')
 const auto=!parsed.name
 const fields={type,color,name:parsed.name||basicLabel(color,type,detail),
  brand:parsed.brand||guess.brand||'',size:parsed.size||'',misc:parsed.misc||''}
 return {fields,guess:{...guess,type,auto,detail,uncertain:!category&&guess.uncertain,fromFile:!!parsed.brand}}
}
