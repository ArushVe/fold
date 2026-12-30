const $=s=>document.querySelector(s), dialog=$('dialog'), uid=()=>crypto.randomUUID()
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
function toast(msg){let el=$('[role=status]');el.textContent=msg;el.hidden=false;clearTimeout(timer);timer=setTimeout(()=>el.hidden=true,3500)}
async function post(path,body){
 let r=await fetch('/'+path,{method:'POST',body})
 if(!r.ok)throw Error('Could not process request')
 return r.json()
}
let queue=Promise.resolve()
function persist(){
 const body=JSON.stringify(db)
 queue=queue.then(()=>post('state',body)).catch(()=>alert('Save failed. Check the local server before closing this window.'))
 return queue
}
function modal(title,html){
 dialog.innerHTML='<div class="line"><h2>'+title+'</h2><button id="close" aria-label="Close">×</button></div>'+html
 $('#close').onclick=()=>dialog.close()
 if(!dialog.open)dialog.showModal()
}
async function load(src){let im=new Image();im.src=src;await im.decode();return im}
function colorOf(im){
 let c=document.createElement('canvas'),ctx=c.getContext('2d')
 ctx.drawImage(im,0,0,72,72)
 let d=ctx.getImageData(9,9,54,54).data,bins={}
 for(let i=0;i<d.length;i+=4){
 if(d[i+3]<180)continue
 let key=[d[i]>>5,d[i+1]>>5,d[i+2]>>5].join()
 let b=bins[key]??=[0,0,0,0];b[3]++;for(let j=0;j<3;j++)b[j]+=d[i+j]
 }
 let b=Object.values(bins).sort((x,y)=>y[3]-x[3])[0]||[140,140,140,1]
 return '#'+b.slice(0,3).map(n=>Math.round(n/b[3]).toString(16).padStart(2,'0')).join('')
}
let db,page=0,filter='All',picks=[],pins=new Set(),recent=[],timer,batch=[],shopping=false
const all=()=>[...db.items,...db.wanted]
const find=id=>all().find(x=>x.id===id)
const dot=c=>'<i style="background:'+c+'"></i>'
const thumb=x=>'<span class="thumb">'+garment(x)+'</span>'
const button=(label,action,id='',cls='')=>'<button class="'+cls+'" data-act="'+action+'" data-id="'+esc(id)+'">'+label+'</button>'
const potential=x=>db.wanted.includes(x)
function go(n){
 if(n===0&&picks.some(potential)){picks.filter(potential).forEach(drop);suggest()}
 page=n;if(page===3)renderProfile();filter='All';$('#query').value=''
 render()
}
function card(x){
 return '<article>'+button(garment(x),'pick',x.id,picks.includes(x)?'selected':'')+
 button('•••','edit',x.id,'edit')+'<div class="name">'+dot(x.color)+esc(x.name)+'</div><small>'+esc([x.brand,x.model,x.misc,x.size].filter(Boolean).join(' · ')||x.type)+'</small>'+
 (potential(x)?'<p class="report">'+esc(shoppingReport(x,db.items))+'</p><div class="actions">'+button('Try outfits','try',x.id)+button('Bought it','buy',x.id)+'</div>':'')+'</article>'
}
function render(){
 document.querySelectorAll('nav button').forEach((el,i)=>el.classList.toggle('on',i===page))
 $('#catalog').hidden=page===3
 $('#profile').hidden=page!==3
 if(page===3){studio();return}
 $('#title').textContent=['My closet','Saved outfits','Potential wardrobe'][page]
 $('#add').textContent=['＋ Add clothes','New outfit','＋ Upload item'][page]
 $('#browse').hidden=page===1
 $('#mode').textContent=db.originals?'Show studio images':'Show my photos'
 const items=page===2?db.wanted:db.items
 const q=$('#query').value.toLowerCase().trim()
 const shown=items.filter(x=>(filter==='All'||x.type===filter)&&[x.name,x.type,x.brand,x.model,x.misc,x.size,x.store,colorTitle(x.color)].join(' ').toLowerCase().includes(q))
 $('#count').textContent=page===1?db.looks.length+' saved':(shown.length===items.length?'':shown.length+' of ')+items.length+(page?' considering':' owned')
 $('#filters').innerHTML=['All',...types.filter(t=>items.some(x=>x.type===t))].map(t=>button(t,'filter',t,t===filter?'on':'')).join('')
 $('#browse').hidden=page===1||!items.length
 $('#grid').innerHTML=page===1?db.looks.map((l,i)=>{
  const a=l.ids.map(find).filter(Boolean)
  return '<article>'+button(a.map(thumb).join(''),'open',i,'look')+button('×','delete',i,'edit')+'<div class="name">'+esc(l.name)+'</div><small>'+(a.some(potential)?'Shopping • ':'')+a.length+' pieces</small></article>'
 }).join('')||'<p>Build an outfit and choose Save look to keep it here.</p>':
 shown.map(card).join('')||'<p>'+(!items.length?page?'Upload a product photo or save an idea below. Try it with your clothes before you buy.':'Add photos to start your closet.':'No matching items.')+'</p>'
 const recs=page===2?recommendations(db.items,db.wanted):[]
 $('#ideas').innerHTML=recs.length?'<h2>What to buy next</h2><p>Ideas in colors missing from each category, ranked by how well they pair with your closet.</p>'+recs.map(x=>'<div class="row">'+thumb(x)+'<div><b>'+x.name+'</b><small>Pairs with '+esc(x.matches.map(y=>y.name.toLowerCase()).join(', '))+'</small></div>'+button('Save & try','idea',x.id)+'</div>').join(''):''
 if(page===2&&db.wanted.length)$('#ideas').insertAdjacentHTML('afterbegin','<details><summary>How are matches counted?</summary><p>Counts show close Wada color matches in each category. Core outfits include the potential piece, a top, bottoms and shoes. A one-piece replaces the top and bottoms. Personal also checks your profile. A plus sign means Fold checked the first 600 combinations. Confirm fit and sizing separately.</p></details>')
 document.querySelectorAll('article').forEach(el=>{
  el.firstElementChild.setAttribute('aria-label',el.querySelector('.name').textContent)
  el.children[1].setAttribute('aria-label',(page===1?'Delete ':'Edit ')+el.querySelector('.name').textContent)
 })
 studio()
}
function studio(){
 const p=personal()
 $('#personal').classList.toggle('on',!!p)
 $('#explore').classList.toggle('on',!p)
 $('#context').textContent=p?p.name+' · Season and Wada harmony':'All seasons · Wada harmony'

 picks.sort((a,b)=>rank(a)-rank(b))
 $('#notice').innerHTML=picks.some(potential)?'Includes potential items '+button('Use owned only','owned'):''
 $('#stage').innerHTML=picks.map(x=>'<div class="row">'+thumb(x)+'<div><small>'+(potential(x)?'Potential · ':'')+singular[rank(x)]+'</small><b>'+esc(x.name)+'</b></div>'+button(pins.has(x.id)?'Pinned':'Pin','pin',x.id,pins.has(x.id)?'on':'')+button('×','drop',x.id,'remove')+'</div>').join('')||'<p>Select clothes or suggest an outfit to start.</p>'
 $('#save').disabled=!picks.length
 const fit=paletteFit(picks,chosen)
 const sample=fit.palette&&picks.length>1?'<small>'+(chosen?'Chosen':'Nearest')+' Wada #'+fit.palette.id+(fit.cost>closeMatch?' · loose match':'')+'</small>'+ribbon(fit.palette.colors):''
 $('#palette').innerHTML=picks.length?sample+'<div>'+picks.map(x=>dot(x.color)).join('')+'</div>'+esc(stackScore(picks)[1]):''
}
let chosen
function reset(){chosen=null;picks=[];pins.clear()}
function drop(x){pins.delete(x.id);picks=picks.filter(y=>y!==x)}
function pick(x){
 for(const y of picks)if(conflict(x,y))drop(y)
 picks.push(x)
}
const historyKey=()=>personal()?'personalHistory':'foldHistory'
function suggest(target){
 recent=JSON.parse(localStorage.getItem(historyKey())||'[]')
 chosen=target
 const locked=picks.filter(x=>pins.has(x.id))
 picks=suggestSet([...db.items,...locked.filter(potential)],locked,$('#plan').value,recent,picks,target)
 if(picks.length){
  recent.unshift(picks.map(x=>x.id))
  if(recent.length>500)recent.length=60
  localStorage.setItem(historyKey(),JSON.stringify(recent))
 }else toast('Add clothes to your closet to get suggestions.')
 render()
}
function trial(x){
 for(const y of picks)if(potential(y))drop(y)
 pick(x);pins.add(x.id);suggest()
 if(innerWidth<761)$('aside').scrollIntoView()
}
document.onclick=e=>{
 const el=e.target.closest('[data-act]')
 if(!el)return
 const {act,id}=el.dataset,x=find(id)
 switch(act){
 case 'pick':if(potential(x))return trial(x);if(picks.includes(x))drop(x);else pick(x);break
 case 'filter':filter=id;break
 case 'pin':if(pins.has(id))pins.delete(id);else pins.add(id);break
 case 'drop':drop(x);break
 case 'edit':return edit({...x})
 case 'open':reset();for(const k of db.looks[id].ids){const y=find(k);if(y){pick(y);if(potential(y))pins.add(k)}}break
 case 'delete':if(confirm('Delete this saved outfit?')){db.looks.splice(+id,1);persist()}break
 case 'owned':picks.filter(potential).forEach(drop);return suggest()
 case 'try':return trial(x)
 case 'buy':db.wanted=db.wanted.filter(y=>y!==x);db.items.unshift(x);filter='All';persist();toast('Moved to your closet');break
 case 'idea':{
  const y={...ideas.find(i=>i.id===id),id:uid()}
  db.wanted.unshift(y);persist();go(2);return trial(y)
 }
 }
 render()
}
$('#suggest').onclick=()=>suggest()
$('#clear').onclick=()=>{reset();render()}
$('#mode').onclick=()=>{db.originals=!db.originals;persist();render()}
$('#query').oninput=render
$('#save').onclick=()=>{
 const name=prompt('Name this outfit',visibleTop(picks)?.name||'Look '+(db.looks.length+1))
 if(!name?.trim())return
 db.looks.unshift({name:name.trim(),ids:picks.map(x=>x.id)});persist();render();toast('Saved to Outfits')
}
$('#colors').onclick=browseBook
$('#personal').onclick=()=>{
 if(!db.profile){if(page!==3)go(3);else toast('Save a profile to enable Personal.');return}
 db.mode='personal';persist();suggest()
}
$('#explore').onclick=()=>{db.mode='explore';persist();suggest()}
$('#add').onclick=()=>{if(page===1){reset();go(0);return}shopping=page===2;uploads()}
$('#files').onchange=e=>{startBatch(e.target.files);e.target.value=''}
async function next(){
 dialog.close()
 const file=batch.shift()
 if(!file)return
 modal('Analyzing photo','<p>Checking the garment, color and closest items on this Mac…</p>')
 $('#close').hidden=true
 dialog.oncancel=e=>e.preventDefault()
 try{
  const info=await post('cut',file)
  const {fields,guess}=importDetails(file.name,colorOf(await load(info.src)),info,db.items)
  dialog.oncancel=null
  edit({id:uid(),source:file.name,src:info.src,...fields},file,info.cut,guess)
 }catch(err){dialog.oncancel=null;console.error(err);alert('Could not import '+file.name+'. Try a smaller JPEG, PNG or HEIC.');next()}
}
function edit(x,file,cut,guess){
 modal(file?(shopping?'Potential purchase':'Add piece'):'Edit piece','<div class="review">'+garment(x)+'</div>'+(file&&cut?'<button id="original">Use original photo</button>':'')+'<form><label>Category<select id="type">'+types.map(t=>'<option>'+t+'</option>').join('')+'</select></label><label>Name (optional)<input id="name" maxlength="70" placeholder="Auto-name by color and category" value="'+esc(x.name)+'"></label><label>Brand (optional)'+(file&&x.brand?(guess.fromFile?' · From filename':' · Check label guess'):'')+'<input id="brand" maxlength="60" value="'+esc(x.brand)+'"></label><div class="line"><label>Model<input id="model" maxlength="45" value="'+esc(x.model)+'"></label><label>Size<input id="size" maxlength="30" value="'+esc(x.size)+'"></label><label>Store<input id="store" maxlength="35" value="'+esc(x.store)+'"></label></div><label>Misc details<input id="misc" maxlength="255" value="'+esc(x.misc)+'"></label><small>'+esc(x.source)+'</small><label>Main color<input type="color" id="color" value="'+x.color+'"></label><div class="line"><button type="button" id="skip">'+(file?'Skip':'Remove')+'</button><button class="primary">'+(file&&batch.length?'Add & next ('+batch.length+' left)':file?'Add piece':'Save changes')+'</button></div></form>')
 $('#type').value=x.type
 const autoLabel=()=>basicLabel($('#color').value,$('#type').value,guess?.detail)
 if(file){
  $('#name').oninput=()=>{guess.auto=!$('#name').value.trim()}
  $('#type').onchange=$('#color').oninput=()=>{if(guess.auto)$('#name').value=autoLabel()}
 }
 const read=()=>Object.assign(x,{name:$('#name').value.trim(),type:$('#type').value,brand:$('#brand').value.trim(),misc:$('#misc').value.trim(),size:$('#size').value.trim(),model:$('#model').value.trim(),store:$('#store').value.trim(),color:$('#color').value})
 if($('#original'))$('#original').onclick=async()=>{read();try{let y=await post('original',file);x.src=y.src;x.color=colorOf(await load(y.src));if(guess.auto)x.name=basicLabel(x.color,x.type,guess.detail);edit(x,file,false,guess)}catch{alert('Could not load original.')}}
 $('#skip').onclick=()=>{
  if(file)return next()
  if(!confirm('Remove this piece from your wardrobe and saved outfits? Its photo will remain on disk.'))return
  drop(find(x.id))
  for(const key of ['wanted','items'])db[key]=db[key].filter(y=>y.id!==x.id)
  db.looks=db.looks.filter(l=>{l.ids=l.ids.filter(id=>id!==x.id);return l.ids.length})
  dialog.close();filter='All';persist();render()
 }
 if(file){
  $('.review').insertAdjacentHTML('afterend','<p>'+(guess.uncertain?'Check the category. ':'')+(guess.near?'Closest in your closet · '+esc(guess.near.name):'Review the suggested details.')+'</p>')
  if(shopping&&!batch.length)$('form .primary').textContent='Save & try outfits'
 }
 $('form').onsubmit=async e=>{
  e.preventDefault();read()
  if(!x.name)x.name=autoLabel()
  if(file)db[shopping?'wanted':'items'].unshift(x)
  else{
   const y=find(x.id)
   Object.assign(y,x)
   if(picks.includes(y))for(const z of picks)if(z!==y&&conflict(y,z))drop(z)
  }
  dialog.close();filter='All';$('#query').value=''
  const saving=persist()
  if(file&&shopping)trial(x);else render()
  if(file&&batch.length){await saving;next()}
 }
}
async function init(){
 const r=await fetch('/state')
 if(!r.ok)throw Error('Catalog unavailable')
 db=await r.json()
 db.items??=[];db.wanted??=[];db.looks??=[]
 if(!db.shoppingVersion){
  all().forEach(migrate)
  for(const key of ['person','book','references','outfits'])delete db[key]
  db.shoppingVersion=1
  await persist()
 }
 picks=[8707,8710,8701,8721,8729].map(n=>db.items.find(x=>x.source==='IMG_'+n+'.HEIC')).filter(Boolean)
 document.querySelectorAll('nav button').forEach((b,i)=>b.onclick=()=>go(i))
 render()
}
init().catch(err=>{console.error(err);toast('Unable to open the catalog. Check the local server.')})
