const $=s=>document.querySelector(s), dialog=$('dialog'), uid=()=>crypto.randomUUID()
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
function toast(msg){let el=$('[role=status]');el.textContent=msg;el.hidden=false;clearTimeout(timer);timer=setTimeout(()=>el.hidden=true,3500)}
async function post(path,body){
 let r=await fetch('/'+path,{method:'POST',body})
 if(!r.ok)throw Error('Could not process request')
 return r.json()
}
let queue=Promise.resolve(),catalogVersion,stale=false
function persist(){
 const body=JSON.stringify(db)
 queue=queue.then(async()=>{
  if(stale)return
  const response=await fetch('/state',{method:'POST',body,headers:{'If-Match':catalogVersion}})
  if(response.status===412){
   stale=true
   alert('Your wardrobe changed in another window or on another device. This edit was not saved. Reload Fold before making more edits.')
   return
  }
  if(!response.ok)throw Error('Save failed')
  catalogVersion=response.headers.get('ETag')
 }).catch(()=>alert('Save failed. Check the connection to your Mac before closing this window.'))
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
const routes=['closet','outfits','shopping','analysis']
let comparing
function go(n,push=true){
 if(push&&location.hash!=='#'+routes[n])history.pushState(null,'','#'+routes[n])
 if(page===3&&n!==3){closeSelfie();$('#profile').replaceChildren()}
 if(n===0)picks.filter(potential).forEach(drop)
 page=n
 if(page===1&&!picks.length&&db.items.length)picks=suggestSet(db.items,[],$('#plan').value,JSON.parse(localStorage.getItem(historyKey())||'[]'),[])
 if(page===3&&!$('#profile').children.length)renderProfile()
 filter='All';$('#query').value=''
 render();window.scrollTo(0,0)
}
function route(){go(Math.max(0,routes.indexOf(location.hash.slice(1))),false)}
function compareItem(x){
 if(!x)return ''
 const same=db.items.filter(y=>y.type===x.type).sort((a,b)=>distance(x.color,a.color)-distance(x.color,b.color))
 const partners=['Tops','Midlayers','Jackets','Bottoms','Shoes'].map(role=>
  db.items.filter(y=>wearType(y)===role&&!conflict(x,y))
   .map(y=>({y,cost:paletteFit([x,y]).cost})).filter(p=>p.cost<closeMatch)
   .sort((a,b)=>a.cost-b.cost)[0]?.y).filter(Boolean)
 const pairs=partners.map(y=>button(thumb(y)+esc(y.name),'pair',y.id)).join('')
 const detail=y=>'<div class="row">'+thumb(y)+'<div><b>'+esc(y.name)+'</b><small>'+dot(y.color)+' '+esc([colorTitle(y.color),y.brand,y.model,y.misc,y.size].filter(Boolean).join(' · '))+'</small></div></div>'
 return '<div class="panel split"><div><small>CONSIDERING</small>'+detail(x)+(templateFor(x)&&!db.originals?'<small>Approximate studio shape · Show my photos for exact details</small>':'')+'<p>'+esc(shoppingReport(x,db.items))+'</p>'+button('Try outfits','try',x.id,'primary')+(pairs?'<h3>Try together</h3><div class="pairs">'+pairs+'</div>':'')+'</div><div><b>Owned '+x.type.toLowerCase()+' · '+same.length+'</b><small>Closest colors first</small><div class="compareList">'+(same.map(detail).join('')||'<p>No pieces in this category yet.</p>')+'</div></div></div>'
}
function card(x){
 return '<article>'+button(garment(x),'pick',x.id,picks.includes(x)?'selected':'')+
 button('•••','edit',x.id,'edit')+'<div class="name">'+dot(x.color)+esc(x.name)+'</div><small>'+esc([x.brand,x.model,x.misc,x.size].filter(Boolean).join(' · ')||x.type)+'</small>'+
 (potential(x)?'<div class="actions">'+button('Compare','compare',x.id)+button('Try','try',x.id)+button('Bought it','buy',x.id)+'</div>':'')+'</article>'
}
let shoppingFocus=''
function renderIdeas(){
 const root=$('#ideas')
 if(page!==2){root.replaceChildren();return}
 const hidden=db.hiddenStyles||[]
 const recs=recommendations(db.items,db.wanted,shoppingFocus,hidden)
 const options=shoppingStyles.map(([style])=>'<option value="'+style+'">'+style[0].toUpperCase()+style.slice(1)+'</option>').join('')
 const prefs=shoppingStyles.filter(([,,,formal])=>!formal).map(([style])=>
  '<label><input type="checkbox" value="'+style+'" '+(hidden.includes(style)?'':'checked')+'> '+style+'</label>').join('')
 const empty=!db.items.length?'Add clothes to your closet to get color suggestions.':
  shoppingStyles.find(([style])=>style===shoppingFocus)?.[1]==='Bottoms'?
   'Add tops or layers, or choose another style if you already have these colors.':
   'Check your style preferences or try another item. Fold needs a pairing piece and skips similar colors you already have.'
 root.innerHTML=`<div class="line ideaHeading"><h2>What to buy next</h2>
  <label>Looking for<select id="shoppingFocus"><option value="">Surprise me</option>${options}</select></label></div>
  <small>${personal()?esc(db.profile.name):'Explore'} · Ranked by color harmony, closet matches and new shades.</small>
  <details id="stylePrefs"><summary>Styles for automatic suggestions</summary>
  <p>Uncheck styles you rarely wear. You can still request them above. Dress shirts appear only on request.</p>
  <div>${prefs}</div></details>
  <div aria-live="polite">${recs.map(x=>`<div class="row ideaRow">${thumb(x)}<div>
   <b>${dot(x.color)}${esc(x.name)}</b>
   <small>${x.count} of ${x.total} ${x.type==='Bottoms'?'tops and layers':'bottoms'} are close Wada matches.</small>
   <small>${x.count?'Pairs with':'Closest options'} ${esc(x.matches.map(y=>y.name).join(', '))}</small>
   <small>${esc(x.why)}</small></div>${button('Save & compare','idea',x.id)}</div>`).join('')||'<p>'+empty+'</p>'}</div>`
 const select=$('#shoppingFocus')
 select.value=shoppingFocus
 select.onchange=()=>{shoppingFocus=select.value;renderIdeas();$('#shoppingFocus').focus({preventScroll:true})}
 $('#stylePrefs').onchange=e=>{
  const {value,checked}=e.target
  db.hiddenStyles=checked?hidden.filter(s=>s!==value):[...hidden,value]
  persist();renderIdeas()
  $('#stylePrefs').open=true
  $('#stylePrefs input[value="'+value+'"]').focus({preventScroll:true})
 }
 if(page===2&&db.wanted.length)$('#ideas').insertAdjacentHTML('beforeend','<details><summary>How are matches counted?</summary><p>Counts show close Wada color matches in each category. Core outfits include the potential piece, a top, bottoms and shoes. A one-piece replaces the top and bottoms. Personal also checks your profile. A plus sign means Fold checked the first 600 combinations. Confirm fit and sizing separately.</p></details>')
}
let figureView=true
function outfitPreview(){
 const swatch=db.profile?.skin||db.skin
 const tone=db.mannequinTone||swatch||'#b47e68'
 const source=db.mannequinTone?'Custom tone':swatch?'Profile tone':'Sample tone'
 const tabs='<div class="views">'+button('Mannequin','figure','',figureView?'on':'')+button('Flat lay','flat','',figureView?'':'on')+'</div>'
 const board='<div class="board">'+(picks.map(x=>'<div>'+thumb(x)+'<small>'+esc(x.name)+'</small></div>').join('')||'<p>Choose pieces from your closet or suggest an outfit.</p>')+'</div>'
 const note=picks.some(x=>x.type==='Accessories')?' Accessories appear in Flat lay.':''
 return tabs+(figureView&&picks.length?`<div class="fitting">
  <div class="tone"><label><input id="figureTone" type="color" value="${esc(tone)}"><span>${source}</span></label>
  <button id="resetTone" data-act="resetTone" ${db.mannequinTone?'':'hidden'}>${swatch?'Use profile':'Reset'}</button></div>
  <div id="illustration">${studioPlan(picks)?'<div class="figure preparing">Preparing preview…</div>':mannequin(picks,tone)}</div>
  <small>Approximate colors and cuts. Missing pieces appear in neutral tones.${note}</small></div>`:board)
}
function bindTone(){
 const input=$('#figureTone')
 if(!input)return
 const update=()=>drawStudio($('#illustration'),[...picks],input.value)
 update()
 input.oninput=()=>{
  if(!studioPlan(picks))$('#illustration').innerHTML=mannequin(picks,input.value)
  update()
  $('.tone span').textContent='Custom tone'
  $('#resetTone').hidden=false
 }
 input.onchange=()=>{db.mannequinTone=input.value;persist()}
}
function render(){
 document.querySelectorAll('nav button').forEach((el,i)=>{el.classList.toggle('on',i===page);el.setAttribute('aria-current',i===page?'page':'false')})
 $('main').className=routes[page]
 $('aside').hidden=page!==1
 document.title=['Closet','Outfits','Shopping','Color analysis'][page]+' · Fold'
 $('#catalog').hidden=page===3
 $('#profile').hidden=page!==3
 if(page===3)return
 $('#title').textContent=['My closet','Outfits','Shopping'][page]
 $('#add').textContent=['＋ Add clothes','Choose pieces','＋ Upload item'][page]
 const candidate=db.wanted.find(x=>x.id===comparing)||db.wanted[0]
 $('#feature').innerHTML=page===2?'<p>Compare a potential purchase with the same category in your closet, then try it with pieces you own.</p>'+compareItem(candidate):page===1?outfitPreview():''
 $('#savedTitle').hidden=page!==1
 if(page===1)bindTone()
 $('#tray').innerHTML=page===0&&db.items.length?'<div class="line"><span>'+picks.length+' selected</span><div>'+button('Clear','reset')+' '+button('Style outfit','style','','primary')+'</div></div>':''
 $('#mode').textContent=db.originals?'Show studio images':'Show my photos'
 const items=page===2?db.wanted:db.items
 const q=$('#query').value.toLowerCase().trim()
 const shown=items.filter(x=>(filter==='All'||x.type===filter)&&[x.name,x.type,kindOf(x),x.brand,x.model,x.misc,x.size,x.store,colorTitle(x.color)].join(' ').toLowerCase().includes(q))
 $('#count').textContent=page===1?db.looks.length+' saved':(shown.length===items.length?'':shown.length+' of ')+items.length+(page?' considering':' owned')
 $('#filters').innerHTML=['All',...types.filter(t=>items.some(x=>x.type===t))].map(t=>button(t,'filter',t,t===filter?'on':'')).join('')
 $('#browse').hidden=page===1||!items.length
 $('#grid').innerHTML=page===1?db.looks.map((l,i)=>{
  const a=l.ids.map(find).filter(Boolean)
  return '<article>'+button(a.map(thumb).join(''),'open',i,'look')+button('×','delete',i,'edit')+'<div class="name">'+esc(l.name)+'</div><small>'+(a.some(potential)?'Shopping • ':'')+a.length+' pieces</small></article>'
 }).join('')||'<p>Build an outfit and choose Save look to keep it here.</p>':
 shown.map(card).join('')||'<p>'+(!items.length?page?'Upload a product photo or save an idea below. Try it with your clothes before you buy.':'Add photos to start your closet.':'No matching items.')+'</p>'
 renderIdeas()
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
 $('#context').textContent=p?[p.name,p.secondary].filter(Boolean).join(' + ')+' · Wada harmony':'All seasons · Wada harmony'

 picks.sort((a,b)=>rank(a)-rank(b))
 $('#notice').innerHTML=picks.some(potential)?'Includes potential items '+button('Use owned only','owned'):''
 $('#stage').innerHTML=picks.map(x=>'<div class="row">'+thumb(x)+'<div><small>'+(potential(x)?'Potential · ':'')+(outfitSlots(picks)[0]===x?'Top':rank(x)===1&&!picks.some(y=>rank(y)===2)?'Outer layer':singular[rank(x)])+'</small><b>'+esc(x.name)+'</b></div>'+button(pins.has(x.id)?'Pinned':'Pin','pin',x.id,pins.has(x.id)?'on':'')+button('×','drop',x.id,'remove')+'</div>').join('')||'<p>Select clothes or suggest an outfit to start.</p>'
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
function trial(x,partner){
 if(partner){reset();pick(partner);pins.add(partner.id)}
 for(const y of picks)if(potential(y))drop(y)
 pick(x);pins.add(x.id);go(1);suggest()
}
document.onclick=e=>{
 const el=e.target.closest('[data-act]')
 if(!el)return
 const {act,id}=el.dataset,x=find(id)
 switch(act){
 case 'figure':case 'flat':figureView=act==='figure';break
 case 'resetTone':delete db.mannequinTone;persist();break
 case 'style':go(1);if(!picks.length)suggest();return
 case 'reset':reset();break
 case 'compare':comparing=id;render();$('#feature').scrollIntoView();return
 case 'pick':if(potential(x)){comparing=id;render();$('#feature').scrollIntoView();return}if(picks.includes(x))drop(x);else pick(x);break
 case 'filter':filter=id;break
 case 'pin':if(pins.has(id))pins.delete(id);else pins.add(id);break
 case 'drop':drop(x);break
 case 'edit':return edit({...x})
 case 'open':reset();for(const k of db.looks[id].ids){const y=find(k);if(y){pick(y);if(potential(y))pins.add(k)}}break
 case 'delete':if(confirm('Delete this saved outfit?')){db.looks.splice(+id,1);persist()}break
 case 'owned':picks.filter(potential).forEach(drop);return suggest()
 case 'pair':return trial(db.wanted.find(y=>y.id===comparing)||db.wanted[0],x)
 case 'try':return trial(x)
 case 'buy':pins.delete(id);db.wanted=db.wanted.filter(y=>y!==x);db.items.unshift(x);filter='All';persist();toast('Moved to your closet');break
 case 'idea':{
  const y={...ideas.find(i=>i.id===id),id:uid()}
  db.wanted.unshift(y);comparing=y.id;persist();go(2);return
 }
 }
 render()
}
$('#suggest').onclick=()=>{
 suggest()
 if(matchMedia('(max-width:760px)').matches)$('#feature').scrollIntoView({block:'start'})
}
$('#clear').onclick=()=>{reset();render()}
$('#mode').onclick=()=>{db.originals=!db.originals;persist();render()}
$('#query').oninput=render
$('#save').onclick=()=>{
 const name=prompt('Name this outfit',visibleTop(picks)?.name||'Look '+(db.looks.length+1))
 if(!name?.trim())return
 db.looks.unshift({name:name.trim(),ids:picks.map(x=>x.id)});persist();render();toast('Saved to Outfits')
}
$('#colors').onclick=browseBook
function usePersonal(){
 db.mode='personal';persist();suggest()
}
$('#personal').onclick=()=>{
 if(db.profile)return usePersonal()
 const options=Object.keys(seasons).sort().map(name=>'<option>'+name+'</option>').join('')
 modal('Choose your season',`
  <p>Save a season for Personal outfits. If you’re unsure, keep exploring or try Color analysis later.</p>
  <label>Season<select id="quickSeason"><option value="">Select a season</option>${options}</select></label>
  <div class="line"><button id="cancelSeason">Keep exploring</button><button class="primary" id="saveSeason" disabled>Save &amp; use Personal</button></div>`)
 const select=$('#quickSeason'),save=$('#saveSeason')
 $('#cancelSeason').onclick=()=>dialog.close()
 select.onchange=()=>save.disabled=!select.value
 save.onclick=()=>{
  const name=select.value
  const system=Object.keys(systems).find(key=>systems[key].includes(name))
  if(!system)return
  db.profile={name,system,values:[...seasons[name]],secondary:'',useContrast:false,skin:null}
  dialog.close()
  usePersonal()
 }
}
$('#explore').onclick=()=>{db.mode='explore';persist();suggest()}
$('#add').onclick=()=>{if(page===1){go(0);return}shopping=page===2;uploads()}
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
// Analyze only the selected piece in a full-body photo or shop screenshot.
// Reuse the import review so the user can check color and style before saving.
async function focusGarment(x,file,cut,guess){
 const photo=await load(x.src)
 if(!dialog.open)return
 modal('Select one garment','<p>Drag a box around the piece you want to try. Include its full outline.</p><canvas id="focusPhoto"></canvas><div class="line"><button id="backPhoto">Back</button><button class="primary" id="useArea" disabled>Analyze selection</button></div>')
 const canvas=$('#focusPhoto'),ctx=canvas.getContext('2d'),apply=$('#useArea')
 canvas.width=photo.naturalWidth;canvas.height=photo.naturalHeight
 let start,box
 function point(e){
  const r=canvas.getBoundingClientRect()
  return [Math.round(canvas.width*Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))),
          Math.round(canvas.height*Math.max(0,Math.min(1,(e.clientY-r.top)/r.height)))]
 }
 function draw(e){
  if(!start)return
  const [x,y]=point(e),[a,b]=start
  box=[Math.min(a,x),Math.min(b,y),Math.abs(x-a),Math.abs(y-b)]
  ctx.clearRect(0,0,canvas.width,canvas.height)
  ctx.drawImage(photo,0,0)
  ctx.fillStyle='#14252188';ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.clearRect(...box)
  ctx.drawImage(photo,...box,...box)
  ctx.lineWidth=canvas.width/140;ctx.strokeStyle='#fff';ctx.strokeRect(...box)
  apply.disabled=box[2]<32||box[3]<32
 }
 ctx.drawImage(photo,0,0)
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);start=point(e);draw(e)}
 canvas.onpointermove=draw
 canvas.onpointerup=e=>{draw(e);start=null}
 canvas.onpointercancel=()=>{start=null}
 $('#backPhoto').onclick=()=>edit(x,file,cut,guess)
 apply.onclick=async()=>{
  const area=document.createElement('canvas')
  area.width=box[2];area.height=box[3]
  area.getContext('2d').drawImage(photo,...box,0,0,area.width,area.height)
  apply.disabled=true;apply.textContent='Analyzing…';canvas.inert=true
  $('#backPhoto').disabled=true
  try{
   const info=await post('cut',await new Promise(resolve=>area.toBlob(resolve)))
   const color=colorOf(await load(info.src))
   if(!apply.isConnected||!dialog.open)return
   const result=importDetails(file.name,color,info,db.items)
   const fields=result.fields
   if(!guess.auto)fields.name=x.name
   for(const key of ['brand','size','misc'])if(x[key])fields[key]=x[key]
   edit({...x,kind:undefined,...fields,src:info.src},file,true,{...result.guess,auto:guess.auto})
  }catch{
   if(apply.isConnected&&dialog.open){edit(x,file,cut,guess);alert('Could not read this area. Try a wider selection.')}
  }
 }
}
function edit(x,file,cut,guess){
 modal(file?(shopping?'Potential purchase':'Add piece'):'Edit piece','<div class="review"></div>'+(file&&cut?'<button id="original">Use original photo</button>':'')+'<form><label>Garment style<select id="kind"><option value="">Other</option>'+Object.keys(garmentKinds).map(k=>'<option>'+k+'</option>').join('')+'</select></label><label>Category<select id="type">'+types.map(t=>'<option>'+t+'</option>').join('')+'</select></label><label>Name (optional)<input id="name" maxlength="70" placeholder="Auto-name by color and category" value="'+esc(x.name)+'"></label><label>Brand (optional)'+(file&&x.brand?(guess.fromFile?' · From filename':' · Check label guess'):'')+'<input id="brand" maxlength="60" value="'+esc(x.brand)+'"></label><div class="line"><label>Model<input id="model" maxlength="45" value="'+esc(x.model)+'"></label><label>Size<input id="size" maxlength="30" value="'+esc(x.size)+'"></label><label>Store<input id="store" maxlength="35" value="'+esc(x.store)+'"></label></div><label>Misc details<input id="misc" maxlength="255" value="'+esc(x.misc)+'"></label><small>'+esc(x.source)+'</small><label>Main color<input type="color" id="color" value="'+x.color+'"></label><div class="line"><button type="button" id="skip">'+(file?'Skip':'Remove')+'</button><button class="primary">'+(file&&batch.length?'Add & next ('+batch.length+' left)':file?'Add piece':'Save changes')+'</button></div></form>')
 $('#type').value=x.type
 const kind=$('#kind'),category=$('#type'),color=$('#color'),name=$('#name')
 kind.value=kindOf(x)
 const autoLabel=()=>kind.value?styleLabel(color.value,kind.value):basicLabel(color.value,category.value,guess?.detail)
 let auto=guess?.auto||x.name===autoLabel()||x.name===basicLabel(x.color,x.type)
 name.oninput=()=>{auto=!name.value.trim()}
 function preview(){
  const item={...x,kind:kind.value,type:category.value,color:color.value}
  const source='<img alt="Uploaded photo" src="'+esc(x.src)+'">'
  const show=templateFor(item)&&!db.originals
  $('.review').classList.toggle('dual',!!show)
  $('.review').innerHTML=show?source+garment(item):item.src?source:garment(item)
 }
 function refresh(){if(auto)name.value=autoLabel();preview()}
 kind.onchange=()=>{if(kind.value)category.value=garmentKinds[kind.value];refresh()}
 category.onchange=()=>{if(garmentKinds[kind.value]!==category.value)kind.value='';refresh()}
 color.oninput=refresh
 preview()
 const read=()=>Object.assign(x,{kind:kind.value,name:name.value.trim(),type:category.value,brand:$('#brand').value.trim(),misc:$('#misc').value.trim(),size:$('#size').value.trim(),model:$('#model').value.trim(),store:$('#store').value.trim(),color:color.value})
 if(file){
  $('.review').insertAdjacentHTML('afterend','<button id="focusItem">Select one garment</button> ')
  $('#focusItem').onclick=()=>{read();guess.auto=auto;focusGarment(x,file,cut,guess).catch(()=>alert('Could not open photo.'))}
 }
 if($('#original'))$('#original').onclick=async()=>{read();try{let y=await post('original',file);x.src=y.src;x.color=colorOf(await load(y.src));guess.auto=auto;if(auto)x.name=x.kind?styleLabel(x.color,x.kind):basicLabel(x.color,x.type,guess.detail);edit(x,file,false,guess)}catch{alert('Could not load original.')}}
 $('#skip').onclick=()=>{
  if(file)return next()
  if(!confirm('Remove this piece from your wardrobe and saved outfits? Its photo will remain on disk.'))return
  drop(find(x.id))
  for(const key of ['wanted','items'])db[key]=db[key].filter(y=>y.id!==x.id)
  db.looks=db.looks.filter(l=>{l.ids=l.ids.filter(id=>id!==x.id);return l.ids.length})
  dialog.close();filter='All';persist();render()
 }
 if(file){
  $('.review').insertAdjacentHTML('afterend','<p>'+(guess.styles?.length?'Photo matches · '+esc(guess.styles.join(' / '))+'. Check the style and color. ':guess.uncertain?'Check the category. ':'')+(guess.near?'Closest in your closet · '+esc(guess.near.name):'Review the suggested details.')+'</p>')
  if(shopping&&!batch.length)$('form .primary').textContent='Save & compare'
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
  if(file&&shopping)comparing=x.id
  render()
  if(file&&batch.length){await saving;next()}
 }
}
async function init(){
 const r=await fetch('/state')
 if(!r.ok)throw Error('Catalog unavailable')
 catalogVersion=r.headers.get('ETag')
 db=await r.json()
 db.items??=[];db.wanted??=[];db.looks??=[]
 for(const x of all()){
  if(x.kind===undefined&&kindOf(x)==='Zip-up hoodie'&&x.type==='Jackets'&&x.name===basicLabel(x.color,x.type))
   x.name=styleLabel(x.color,'Zip-up hoodie')
 }
 if(!db.shoppingVersion){
  all().forEach(migrate)
  for(const key of ['person','book','references','outfits'])delete db[key]
  db.shoppingVersion=1
  await persist()
 }
 picks=[]
 document.querySelectorAll('nav button').forEach((b,i)=>b.onclick=()=>go(i))
 window.onpopstate=route
 route()
 void preloadStudio()
}
init().catch(err=>{console.error(err);toast('Unable to open the catalog. Check the local server.')})
