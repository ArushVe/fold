const fs=require('node:fs'),assert=require('node:assert/strict')
// Synthetic closet so tests run without any photos or local catalog.
const db={items:[]}
for(const [type,name,count] of [
 ['Tops','tee',8],['Layers','hoodie',3],['Layers','jacket',4],
 ['Bottoms','jeans',6],['Shoes','shoe',3],['Hats','cap',3]
]){
 for(let i=0;i<count;i++){
  const id=name+i
  db.items.push({type,id,name:id,color:['#30435c','#eef0e4','#515d6c','#bcc9d4'][i%4]})
 }
}
eval(fs.readFileSync('display.js','utf8')+`
const owned=db.items.map(migrate),by=id=>owned.find(x=>x.id===id)
let recent=[],a=[]
for(let i=0;i<48;i++){
 a=suggestSet(owned,[],'Auto',recent,a)
 recent.unshift(a.map(x=>x.id))
}
assert(owned.every(x=>recent.flat().includes(x.id)))
const jackets=new Set()
recent=[]
for(let i=0;i<4;i++){
 a=suggestSet(owned,[by('tee0'),by('hoodie0')],'Three',recent,a)
 assert(a.includes(by('hoodie0'))&&a.includes(by('tee0')))
 jackets.add(a.find(x=>x.type==='Jackets').name)
 recent.unshift(a.map(x=>x.id))
}
assert.equal(jackets.size,4)
for(const x of recommendations(owned,[])){
 a=suggestSet([...owned,x],[x],'Auto',recent,a)
 assert(a.includes(x)&&a.every(y=>y===x||owned.includes(y)))
}
assert.equal(infer({labels:['jacket'],words:'Wrangler'},owned).brand,'Wrangler')
assert.equal(infer({labels:['clothing'],words:'Cotton sweatshirt'},owned).type,'Midlayers')
assert.equal(infer({labels:['jeans'],words:''},owned).type,'Bottoms')
console.log('Pass',jackets)
`)
