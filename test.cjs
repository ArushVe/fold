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
eval(['wada.js','display.js','colors.js','studio.js'].map(f=>fs.readFileSync(f,'utf8')).join('\n')+`
const owned=db.items.map(migrate),by=id=>owned.find(x=>x.id===id)
const esc=s=>s.replaceAll('<','&lt;')
const layers=['tee0','hoodie1','jacket2','jeans3','shoe0','cap0'].map(by)
const piece=(type,name,extra)=>({type,name,...extra})
const bases=['Black AIRism tee','Navy rugby polo'].map(name=>piece('Tops',name))
const mids=[null,...['Heather gray hoodie','Oatmeal snap pullover','Charcoal snap pullover'].map(name=>piece('Midlayers',name))]
const coats=[null,...['Olive collared jacket','Navy jacket','Black work jacket','Blue-gray work jacket'].map(name=>piece('Jackets',name))]
const shoes=['Blue Handball Spezial','Cream Samba','Black Gazelle'].map(name=>piece('Shoes',name))
const denim=['578','565'].map(model=>piece('Bottoms','Blue jeans',{model}))
for(const [i,base] of bases.entries())for(const [m,mid] of mids.entries())for(const [j,coat] of coats.entries()){
 for(const [d,jean] of denim.entries())for(const [s,shoe] of shoes.entries()){
  const plan=studioPlan([base,mid,coat,jean,shoe].filter(Boolean))
  assert.equal(plan.layer,[i?5:2,4,3,3][m])
  assert.equal(plan.coat,[null,1,8,6,6][j])
  assert.equal(plan.denim,d)
  assert.equal(plan.shoe,s)
  assert.equal(plan.mid,mid||undefined)
  assert.equal(plan.tee,base)
 }
}
// Recoloring or renaming a jacket must not change its construction.
assert.equal(jacketDesign({...coats[2],brand:'Wrangler',name:'Navy jacket'}),'wrangler')
assert.equal(jacketDesign({...coats[1],model:'JW Anderson',name:'Blue work jacket'}),'jwa')
assert.equal(jacketDesign({source:'IMG_8709.HEIC',studio:['sheet',2],name:'New name'}),'stand')
assert.equal(jacketDesign({name:'Navy blazer'}),'generic')
assert.equal(jacketDesign({name:'Olive raincoat'}),'generic')
const fronts=coats.slice(1).map(j=>mannequin([{...j,color:'#353d56'}],'#865030').split('</g>').pop())
assert.equal(new Set(fronts).size,3)
assert.equal(fronts[2],fronts[3])
assert.equal(studioPlan([]),null)
const manual=[bases[0],mids[3],coats[1],denim[0],shoes[2]]
for(let mask=1;mask<32;mask++){
 const selected=manual.filter((_,i)=>mask&(1<<i))
 const original=JSON.stringify(selected)
 const plan=studioPlan(selected)
 assert.equal(plan.coat,mask&4?1:null)
 assert.equal(plan.layer,mask&2?3:2)
 assert.equal(plan.shoe,mask&16?2:1)
 assert.deepEqual(plan.missing,['tee','jeans','shoes'].filter((_,i)=>!(mask&[1,8,16][i])))
 assert.equal(JSON.stringify(selected),original)
}
assert.equal(studioPlan([bases[0],denim[0],shoes[0],piece('Jackets','Blazer')]),null)
assert.equal(studioPlan([bases[0],denim[0],shoes[0],piece('Midlayers','Cardigan')]),null)
assert.equal(studioSheets.length,3)
assert.deepEqual(studioRGB('#b47e68'),[180,126,104])
const hats=['Washed blue NY cap','Black embroidered cap','Georgia Tech beanie'].map(name=>piece('Hats',name,{color:'#667591'}))
assert.equal(headwear(null),'')
assert.equal(new Set(hats.map(headwear)).size,3)
for(const hat of hats){
 const outfit=[bases[0],mids[1],coats[2],denim[1],shoes[0],hat]
 assert.equal(studioPlan(outfit).hat,hat)
 assert(mannequin(outfit,'#865030').includes(headwear(hat)))
 assert(!headwear(hat).includes('<image'))
}
assert(!headwear({name:'<unsafe>',color:'<unsafe>'}).includes('<unsafe>'))
const figure=mannequin(layers,'#865030')
assert(figure.includes('#865030')&&layers.every(x=>figure.includes(x.color)))
assert(!mannequin([by('tee0')],'#b47e68').includes(by('jacket2').color))
assert(!mannequin([{type:'Tops',name:'<unsafe>',color:'<unsafe>'}],'bad').includes('<unsafe>'))
let recent=[],a=[]
for(let i=0;i<48;i++){
 a=suggestSet(owned,[],'Auto',recent,a)
 recent.unshift(a.map(x=>x.id))
}
assert(owned.every(x=>recent.flat().includes(x.id)))
// Garment identity, closet section and position in a look are separate.
const zipPhoto=importDetails('IMG_8766.HEIC','#272729',{labels:['jacket'],styles:['Zip-up hoodie','Jacket']},owned)
assert.equal(zipPhoto.fields.type,'Jackets')
assert.equal(zipPhoto.fields.name,'charcoal_zip_up_hoodie')
assert.equal(kindOf({model:'Zipup Hoodie',name:'charcoal_jacket'}),'Zip-up hoodie')
assert.equal(importDetails('Brand_rugby-polo_L.jpg','#112244',{styles:['Zip-up hoodie']},owned).fields.type,'Tops')
const worn=(kind,id)=>({kind,type:garmentKinds[kind],name:'Custom name',id,color:'#274462'})
const white=worn('Tee','white'),shell=worn('Work jacket','shell'),zip=worn('Zip-up hoodie','zip')
const rugby=worn('Rugby polo','rugby')
assert.equal(studioPlan([rugby]).tee,rugby)
assert.equal(studioPlan([worn('Bomber jacket','bomb')]).coat,8)
assert(conflict(zip,worn('Pullover hoodie','hood')))
for(const [inner,layer] of [[zip,4],[rugby,5],[worn('Overshirt','over'),5],[worn('Quarter-zip','snap'),3]]){
 const pool=[white,inner,shell]
 assert(!conflict(white,inner)&&!conflict(inner,shell))
 assert.equal(visibleTop([inner,white]),inner)
 assert.equal(visibleTop([shell,inner,white]),shell)
 assert.equal(studioPlan([white,inner]).layer,layer)
 const outfit=suggestSet(pool,[inner],'Three',[],[])
 assert.deepEqual(outfit,pool)
 assert.equal(studioPlan(outfit).coat,6)
 assert.equal(studioPlan(outfit).layer,layer)
 assert.equal(studioPlan(outfit).mid,inner)
 assert.deepEqual(suggestSet(pool,[inner],'Midlayer',[],[]),[white,inner])
}
assert.deepEqual(suggestSet([white,rugby,shell],[rugby],'Single',[],[]),[rugby])
assert.deepEqual(suggestSet([white,zip,shell],[zip],'Jacket',[],[]),[white,zip])
const jackets=new Set()
recent=[]
for(let i=0;i<4;i++){
 a=suggestSet(owned,[by('tee0'),by('hoodie0')],'Three',recent,a)
 assert(a.includes(by('hoodie0'))&&a.includes(by('tee0')))
 jackets.add(a.find(x=>x.type==='Jackets').name)
 recent.unshift(a.map(x=>x.id))
}
assert.equal(jackets.size,4)
assert.match(match([ideas.find(x=>x.name==='Plum sweatshirt'),by('jeans0')])[1],/^Plum /)
const automatic=recommendations(owned,[])
assert.equal(automatic.length,3)
assert(!automatic.some(x=>x.style==='dress shirt'))
assert(!recommendations(owned,[],'',[automatic[0].style]).some(x=>x.style===automatic[0].style))
for(const [style,type] of shoppingStyles){
 const options=recommendations(owned,[],style,[style])
 assert.equal(options.length,3)
 assert(options.every(x=>x.style===style&&x.type===type&&x.matches.every(y=>owned.includes(y)&&!conflict(x,y))))
 assert(options.every(x=>x.count<=x.total&&x.why))
 assert(!recommendations(owned,[options[0]],style).some(x=>x.color===options[0].color))
 assert(!recommendations([...owned,options[0]],[],style).some(x=>x.color===options[0].color))
}
assert.equal(recommendations([],[],'sweatshirt').length,0)
assert.equal(infer({words:'flannel shirt'},owned).type,'Jackets')
assert.equal(infer({words:'heather overshirt'},owned).type,'Jackets')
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
assert.equal(wadaColors.length,159)
assert.deepEqual([2,3,4].map(n=>book.filter(p=>p.colors.length===n).length),[120,120,108])
for(const p of book){
 assert(p.colors.every(hex=>/^#[a-f0-9]{6}$/i.test(hex)))
 const exact=p.colors.map(color=>({color}))
 assert.equal(paletteFit(exact,p).cost,0)
 assert.equal(paletteFit(exact).cost,0)
}
for(const [system,names] of Object.entries(systems)){
 for(const name of names)assert.equal(nearestSeason(seasons[name],system),name)
}
const estimate=portraitEstimate({cheeks:['#b47560','#b47560'],eyes:['#352524','#352524']})
assert.equal(estimate.skin,'#b47560')
assert(estimate.values.every(v=>Number.isFinite(v)&&v>=0&&v<=100))
const outfit=[by('tee0'),by('jeans2'),by('shoe1')]
db.mode='explore'
const baseline=stackScore(outfit)
const scores=[]
for(const name of ['True Summer','True Autumn']){
 db.profile={name,values:seasons[name],skin:'#987654',useContrast:true}
 db.mode='explore'
 assert.deepEqual(stackScore(outfit),baseline)
 assert(!shoppingReport(ideas[0],owned).includes(name))
 db.mode='personal'
 assert(stackScore(outfit)[1].includes(name))
 scores.push(stackScore(outfit)[0])
 assert(shoppingReport(ideas[0],owned).includes(name))
}
assert.notEqual(scores[0],scores[1])
assert.equal(completeLooks(ideas[0],[]),'')
const target=book[347]
const selected=suggestSet(owned,[],'Jacket',[],[],target)
assert.equal(selected.length,4)
assert.equal(paletteFit(selected,target).palette.id,348)
const profileA={...estimate,values:seasons['Light Summer'],quality:1}
const profileB={...estimate,values:seasons['Dark Autumn'],quality:.1}
const combined=combinePortraits([profileA,profileB],'Classic 12')
assert.equal(combined.name,'Light Summer')
assert.notEqual(combined.secondary,combined.name)
assert.equal(combined.confidence,'Low')
assert.equal(combinePortraits([],'Classic 12'),null)
assert.equal(combinePortraits([profileA,profileA,profileA],'Classic 12').confidence,'High')
const tempProfile={name:'Light Summer',values:profileA.values,secondary:'Dark Autumn'}
const shade='#592314'
assert.equal(affinity(shade,tempProfile),.7*seasonAffinity(shade,profileA)+.3*seasonAffinity(shade,profileB))
const uneven=portraitEstimate({cheeks:['#775641','#d4b9a9'],eyes:['#332111','#322019'],faceWidth:115})
assert(uneven.quality<estimate.quality)
assert(uneven.flags.includes('Small face'))
const tinted=portraitEstimate({cheeks:['#b45422','#b45422'],eyes:['#38211a','#38211a']})
assert(tinted.flags.includes('Possible color cast'))
assert.match(portraitGuidance(tinted),/daylight/)
const clean={...estimate,quality:1,flags:[]}
assert.match(portraitGuidance(clean),/One photo/)
assert.equal(combinePortraits([clean],'Classic 12').name,nearestSeason(clean.values,'Classic 12'))
assert.equal(combinePortraits([profileA,profileA,profileA,{...profileB,quality:1}],'Classic 12').name,'Light Summer')
const newTop={id:'new',type:'Tops',name:'Test shirt',color:'#9b5249'}
const trialLook=suggestSet([...owned,newTop],[newTop],'Three',[],[])
assert(trialLook.includes(newTop)&&trialLook.filter(x=>x!==newTop).every(x=>owned.includes(x)))
console.log('Passed wardrobe, import, season, shopping and 348 palette tests')
`)
