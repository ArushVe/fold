// Fold's editable styling presets, each on a 0–100 scale.
// Warmth, lightness, chroma, contrast, clarity.
const seasons={
 'Light Spring':[70,82,60,35,70], 'True Spring':[90,67,77,56,80], 'Bright Spring':[64,62,88,72,92],
 'Light Summer':[28,82,34,30,52], 'True Summer':[10,62,42,42,53], 'Soft Summer':[36,58,22,30,22],
 'Soft Autumn':[65,54,24,28,25], 'True Autumn':[91,43,53,48,38], 'Dark Autumn':[70,27,53,72,49],
 'Dark Winter':[29,24,61,87,74], 'True Winter':[9,42,72,89,91], 'Bright Winter':[33,52,93,94,98],
 'Vivid Spring':[74,56,98,80,97], 'Warm Spring':[97,64,70,56,76],
 'Bright Summer':[25,74,56,50,74], 'Muted Summer':[33,56,19,27,20], 'Cool Summer':[5,63,43,43,60],
 'Muted Autumn':[64,50,21,31,20], 'Strong Autumn':[85,40,72,66,60], 'Deep Autumn':[72,24,54,74,48], 'Warm Autumn':[96,45,57,49,40],
 'Clear Winter':[16,61,66,86,99], 'Deep Winter':[23,21,64,86,78], 'Vivid Winter':[18,47,99,96,98], 'Cool Winter':[3,43,75,87,88],
 'Soft Winter':[19,40,47,66,58], 'Deep Summer':[24,37,34,50,40], 'Light Autumn':[73,68,42,39,40], 'Soft Spring':[69,71,46,43,55],
 'Neutral Autumn':[55,43,36,45,34]
}
const classic=Object.keys(seasons).slice(0,12)
const systems={
 'Classic 12':classic,
 'Japanese 16':['Light Spring','Bright Spring','Vivid Spring','Warm Spring','Light Summer','Bright Summer','Muted Summer','Cool Summer','Muted Autumn','Strong Autumn','Deep Autumn','Warm Autumn','Clear Winter','Deep Winter','Vivid Winter','Cool Winter'],
 'Expanded 16':[...classic,'Soft Spring','Deep Summer','Light Autumn','Soft Winter'],
 'Korean 8':['Light Spring','Bright Spring','Light Summer','Muted Summer','Muted Autumn','Dark Autumn','Dark Winter','Bright Winter'],
 'Custom':['Neutral Autumn']
}
const clamp=x=>Math.max(0,Math.min(100,Math.round(x)))
function nearestSeason(values,system){
 return systems[system].map(name=>({name,cost:seasons[name].reduce((s,n,i)=>s+(n-values[i])**2,0)}))
 .sort((a,b)=>a.cost-b.cost)[0].name
}
function portraitEstimate({cheeks,eyes}){
 const skin='#'+[1,3,5].map(i=>Math.round(cheeks.reduce((s,c)=>s+parseInt(c.slice(i,i+2),16),0)/cheeks.length).toString(16).padStart(2,'0')).join('')
 const [l,a,b]=lab(skin)
 const contrast=clamp((l-eyes.reduce((s,c)=>s+lab(c)[0],0)/eyes.length)*190)
 // Relative yellow vs red is a rough warmth cue. Keep it close to neutral.
 const warmth=Math.min(78,Math.max(22,clamp(50+(b-a)*680)))
 const chroma=clamp(30+contrast*.43)
 const values=[warmth,clamp(68-contrast*.46),chroma,contrast,clamp(23+contrast*.64)]
 const warn=l<.32||l>.92||distance(...cheeks)>.105||contrast<8
 return {skin,values,warn}
}
function personal(){return db.mode==='personal'&&db.profile}
function affinity(hex,p){
 const [l,a,b]=lab(hex),c=Math.hypot(a,b),sat=Math.min(100,c*510)
 const [warm,light,chroma,,clear]=p.values
 const temp=clamp(50+55*(b+.25*a)/Math.max(.035,c))
 const loss=Math.abs(temp-warm)*Math.min(1,c/.06)*.50+Math.abs(light-100*l)*.32+
  Math.abs(sat-chroma)*.25+Math.abs(clear-sat)*.12
 return Math.max(0,1-loss/75)
}
function personalScore(arr){
 const p=personal(),top=visibleTop(arr)
 if(!p||!top)return [0,'']
 let weight=0,total=0
 for(const x of arr){
  const w=x===top ? 1 : x.type==='Hats' ? .7 : isUpper(x) ? .38 : .09
  total+=w*affinity(x.color,p);weight+=w
 }
 let fit=total/weight
 const lights=arr.map(x=>lab(x.color)[0])
 const range=Math.max(...lights)-Math.min(...lights)
 if(arr.length>1)fit=.84*fit+.16*(1-Math.abs(range-p.values[3]*.008))
 if(p.skin&&p.useContrast){
  const actual=Math.abs(lab(top.color)[0]-lab(p.skin)[0])
  fit=.78*fit+.22*Math.max(0,1-Math.abs(actual-p.values[3]*.005)*2)
 }
 return [fit*4,' '+p.name+' · '+(fit>.7?'Close to your preferences':fit>.48?'A partial palette match':'Outside your usual palette')+', weighted toward the '+top.name.toLowerCase()+'.']
}

const book=Array.from({length:348},(_,i)=>({id:i+1,indices:[],colors:[],names:[]}))
wadaColors.forEach(([hex,name,ids],index)=>ids.forEach(id=>{
 const p=book[id-1];p.indices.push(index);p.colors.push(hex);p.names.push(name)
}))
const distances=new Map(),paletteCache=new Map()
function distancesFor(hex){
 if(!distances.has(hex))distances.set(hex,wadaColors.map(([c])=>distance(hex,c)))
 return distances.get(hex)
}
// Each swatch should be represented, and every garment should have a close swatch.
// Both directions matter because multiple garments can repeat a neutral.
function paletteFit(arr,target){
 const colors=arr.map(x=>x.color).sort()
 const key=(target?.id||0)+colors.join('')
 if(paletteCache.has(key))return paletteCache.get(key)
 if(!colors.length)return {cost:1}
 const rows=colors.map(distancesFor)
 let cost=Infinity,palette
 for(const p of target?[target]:book){
  let coverage=0,fit=0
  for(const idx of p.indices){
   let min=Infinity
   for(const row of rows)min=Math.min(min,row[idx])
   coverage+=min
  }
  for(const row of rows){
   let min=Infinity
   for(const idx of p.indices)min=Math.min(min,row[idx])
   fit+=min
  }
  const d=.55*fit/rows.length+.45*coverage/p.indices.length
  if(d<cost){cost=d;palette=p}
 }
 if(paletteCache.size>18000)paletteCache.clear()
 const result={cost,palette}
 paletteCache.set(key,result)
 return result
}
// Approximate distance cutoffs calibrated on typical denim, tees and outerwear.
const closeMatch=.082
function shoppingReport(x,owned){
 const same=owned.filter(y=>y.type===x.type).sort((a,b)=>distance(x.color,a.color)-distance(x.color,b.color))
 const duplicate=same.find(y=>distance(y.color,x.color)<.085)
 const compatible=y=>!conflict(x,y)&&paletteFit([x,y]).cost<closeMatch
 const groups=[]
 for(const type of ['Tops','Midlayers','Jackets','Bottoms','Shoes']){
  const list=owned.filter(y=>y.type===type)
  if(list.length&&!conflict(x,list[0]))groups.push({type,count:list.filter(compatible).length,total:list.length})
 }
 const p=personal()
 const summary=p?(affinity(x.color,p)>.64?'Close to ':'A departure from ')+p.name+'. ':''
 return summary+completeLooks(x,owned)+(duplicate?'Similar color to '+duplicate.name+'. ':'New color for this category. ')+groups.map(g=>g.count+'/'+g.total+' '+g.type.toLowerCase()).join(' · ')
}

// Proportions are only a hint when the owner supplied fit words.
function shapeScore(a){
 const cut=x=>[x?.name,x?.misc,x?.model].join(' ')
 const bottom=cut(a.find(x=>x.type==='Bottoms'))
 const top=cut(visibleTop(a))
 if(/wide|loose|baggy|relaxed/i.test(bottom)&&/cropped|fitted|slim/i.test(top))return [1,' A shorter or fitted top balances the fuller leg.']
 if(/straight|taper|slim/i.test(bottom)&&/oversized|boxy|relaxed/i.test(top))return [1,' A straighter leg balances the volume up top.']
 return [.5,'']
}
function layerScore(a){
 const mid=a.find(x=>x.type==='Midlayers'),base=a.find(x=>x.type==='Tops')
 const jacket=a.find(x=>x.type==='Jackets')
 if(mid&&jacket&&/slim|fitted/i.test([jacket.name,jacket.misc,jacket.model].join(' '))&&/hoodie|heavy|oversized/i.test([mid.name,mid.misc,mid.model].join(' ')))return [.3,' Check sleeve room with a bulky midlayer under a fitted jacket.']
 if(mid&&base&&!/tee|t-shirt|tshirt|tank/i.test(base.name))return [.7,'']
 return [1,'']
}
function completeLooks(x,owned){
 // Count minimal looks around the candidate, without multiplying by optional accessories.
 const slots=[x]
 const roles=x.type==='One-piece'?['Shoes']:['Tops','Bottoms','Shoes']
 const lists=roles.filter(t=>t!==x.type).map(t=>owned.filter(y=>y.type===t))
 let count=0,checked=0
 function visit(i){
  if(i===lists.length){
   checked++
   if(paletteFit(slots).cost<closeMatch&&(!personal()||personalScore(slots)[0]>=2))count++
   return
  }
  for(const item of lists[i]){
   if(checked>=600)return
   slots.push(item);visit(i+1);slots.pop()
  }
 }
 visit(0)
 if(!checked)return ''
 return count+(lists.reduce((n,list)=>n*list.length,1)>checked?'+':'')+' matching core outfit'+(count===1?'':'s')+'. '
}
