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
const upload=(filename,color='#ffffff',labels=['t_shirt'],words='')=>
 importDetails(filename,color,{labels,words},owned).fields
assert.deepEqual(upload('Wrangler_work-jacket_M_blue-gray.HEIC','#101010',['jeans'],'Nike'),
 {brand:'Wrangler',name:'work jacket',type:'Jackets',size:'M',misc:'blue-gray',color:'#101010'})
assert.equal(upload('Adidas_Samba_10.5_cream.png').size,'10.5')
assert.equal(upload('Levis_jeans_32x32_578_dark-wash.jpg').misc,'578_dark-wash')
assert.equal(upload('Uniqlo_tee_L.jpg').misc,'')
assert.equal(upload('unknown_hoodie_L_gray.jpg').brand,'')
assert.equal(upload('Uniqlo_tee__white.jpg').size,'')
assert.equal(upload('Uniqlo__M_white.jpg').name,'white_tee')
assert.equal(upload('IMG_1234.HEIC').name,'white_tee')
assert.equal(upload('photo_from_store.png','#2066cc',['sweatshirt']).name,'blue_sweatshirt')
assert.equal(upload('IMG_20231105_110022.jpg','#111111',['jacket']).name,'black_jacket')
assert.equal(upload('photo.png','#111111',['jacket'],'Wrangler').brand,'Wrangler')
assert.equal(importDetails('IMG_1234.jpg','#111111',{neighbors:[{id:'jacket0',distance:0.1}]},owned).fields.name,'black_jacket')
console.log('Pass',jackets)
`)
