const scales=[
 ['Temperature','Cool','Warm','Compare icy pink with warm coral.'],
 ['Value','Deep','Light','Compare navy with pale blue.'],
 ['Chroma','Muted','Vibrant','Compare dusty rose with vivid pink.'],
 ['Contrast','Low','High','Compare tonal grays with black and white.'],
 ['Clarity','Soft','Clear','Compare smoky teal with clear turquoise.']
]
function ribbon(colors){
 return '<span class="ribbon">'+colors.map(c=>dot(c)).join('')+'</span>'
}
// Only the explicit button requests access. No frames leave the preview until capture.
let closeSelfie=()=>{}
async function openSelfie(onPhoto,status){
 closeSelfie()
 modal('Take a selfie','<p>Face a window in soft daylight. Center your face, keep both eyes visible and avoid strong shadows.</p><div class="camera"><video muted autoplay playsinline></video></div><p id="cameraStatus" role="note">Waiting for camera permission…</p><div class="line"><button id="cancelPhoto">Cancel</button><button class="primary" id="snap" disabled>Capture selfie</button></div>')
 const video=dialog.querySelector('video'),snap=$('#snap'),note=$('#cameraStatus')
 let stopped=false,stream
 const cleanup=()=>{
  if(stopped)return
  stopped=true
  stream?.getTracks().forEach(t=>t.stop())
  video.srcObject=null
  window.removeEventListener('pagehide',finish)
  document.removeEventListener('visibilitychange',hidden)
  dialog.removeEventListener('close',cleanup)
  closeSelfie=()=>{}
 }
 const finish=()=>{cleanup();dialog.close()}
 const hidden=()=>{if(document.hidden)finish()}
 closeSelfie=finish
 $('#cancelPhoto').onclick=$('#close').onclick=finish
 dialog.addEventListener('close',cleanup)
 window.addEventListener('pagehide',finish)
 document.addEventListener('visibilitychange',hidden)
 try{
  stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:1280},height:{ideal:960}},audio:false})
  if(stopped||!dialog.open){stream.getTracks().forEach(t=>t.stop());return}
  video.srcObject=stream
  await video.play()
  if(stopped)return
  note.textContent='Capture one frame for local analysis. The camera stops immediately.'
  snap.disabled=false
  snap.onclick=()=>{
   if(!video.videoWidth||!video.videoHeight){note.textContent='Waiting for a clear frame. Try again.';return}
   const canvas=document.createElement('canvas')
   canvas.width=video.videoWidth;canvas.height=video.videoHeight
   canvas.getContext('2d').drawImage(video,0,0)
   finish()
   canvas.toBlob(blob=>{
    if(!status.isConnected)return
    if(blob)onPhoto([new File([blob],'Selfie.jpg',{type:'image/jpeg'})])
    else status.textContent='Could not capture a frame. Upload a portrait instead.'
   },'image/jpeg',.95)
  }
 }catch(error){
  if(stopped)return
  finish()
  status.textContent=(error.name==='NotAllowedError'?'Camera permission was denied.':'Camera unavailable in this browser.')+' Upload a photo or open Fold in Safari and allow camera access.'
 }
}

function renderProfile(){
 const saved=db.profile,root=$('#profile')
 root.innerHTML=`<h1>Color analysis</h1><p>Start with one well-lit photo or select a season you already know. Explore works without a profile.</p>
 <div class="analysisGrid">
 <div><div class="panel"><h2>Find your colors</h2>
 <p>Face a window in soft daylight, without filters, sunglasses or a hat. You can also compare up to 50 photos of yourself.</p>
 <input hidden type="file" multiple id="portrait" accept="image/*,.heic,.heif">
 <div class="photoActions"><button class="primary" id="camera">Take a selfie</button><button id="analyze">Upload photos</button></div> <button id="discard" hidden>Clear photos</button>
 <p id="result" aria-live="polite">Processed on this Mac. Previews stay in memory until you leave this page. Only profile preferences and an optional skin swatch are saved.</p>
 <div id="summary"></div><div id="observations"></div></div>
 <div class="panel" id="drapes" hidden><h2>Virtual draping</h2><p>Compare the same portrait against two colors. Try shades from either season or choose your own.</p>
 <label>Portrait<select id="faceChoice"></select></label><div class="drapeGrid"></div>
 <small>Lighting in the original photo stays unchanged.</small></div></div>
 <div class="panel"><h2>Your palette</h2>
 <label>Palette system<select id="system">${Object.keys(systems).map(s=>'<option>'+s+'</option>').join('')}</select></label>
 <div class="line"><label>Primary<select id="season"></select></label><label>Secondary<select id="second"></select></label></div>
 <div id="preview"></div><small>Suggested Wada colors · Secondary contributes 30% when selected.</small>
 <details id="adjust"><summary>Guided comparisons & fine tuning</summary>${scales.map(([title,left,right,help],i)=>'<label>'+title+'<small>'+help+'</small><span class="axis">'+left+'<input type="range" min="0" max="100" id="range'+i+'">'+right+'</span></label>').join('')}
 <button id="estimate">Match sliders to a season</button></details>
 <label><input type="checkbox" id="useSkin"> Compare my skin swatch with the outer layer</label><input type="color" aria-label="Skin swatch" id="swatch">
 <div class="line"><button id="forget">Clear profile</button><button class="primary" id="apply">Save & use Personal</button></div></div></div>`
 const system=$('#system'),season=$('#season'),second=$('#second'),swatch=$('#swatch'),use=$('#useSkin')
 const camera=$('#camera'),result=$('#result'),trigger=$('#analyze'),picker=$('#portrait'),faces=$('#faceChoice')
 let rows=[]
 const examples=[['#eebad9','#fb856e'],['#263859','#bcdcf0'],['#b67483','#ff2584'],['#919396','#151619'],['#769a97','#15bdbb']]
 const ranges=scales.map((_,i)=>$('#range'+i))
 ranges.forEach((r,i)=>{
  r.setAttribute('aria-label',scales[i][0])
  r.parentElement.insertAdjacentHTML('beforebegin',ribbon(examples[i]))
 })
 system.value=saved?.system||'Classic 12'
 swatch.value=saved?.skin||db.skin||'#b47e68'
 use.checked=!!saved?.useContrast
 function values(){return ranges.map(r=>Number(r.value))}
 function colorsFor(p){
  const sorted=wadaColors.map(([c])=>c).sort((a,b)=>affinity(b,p)-affinity(a,p))
  const chosen=[]
  for(const c of sorted)if(chosen.every(h=>distance(c,h)>.085)&&chosen.length<7)chosen.push(c)
  return chosen
 }
 function preview(){
  $('#preview').innerHTML=ribbon(colorsFor({values:values(),secondary:second.value}))
  swatch.hidden=!use.checked
 }
 function updateFace(){
  const row=rows[Number(faces.value)]
  if(row?.preview)root.querySelectorAll('.cloth img').forEach(img=>img.src='data:image/jpeg;base64,'+row.preview)
 }
 function drape(){
  if(!faces.options.length)return
  const grid=$('.drapeGrid')
  grid.innerHTML=[season.value,second.value||season.value].map((name,i)=>{
   const options=colorsFor({values:seasons[name]})
   const hex=options[i%options.length]
   return '<div><b>'+name+'</b><div class="cloth" style="background:'+hex+'"><img alt="Portrait for color comparison"></div><div class="chips">'+options.map(c=>'<button aria-label="Try '+c+'" style="background:'+c+'" data-color="'+c+'"></button>').join('')+'</div><input aria-label="Custom drape '+(i+1)+'" type="color" value="'+hex+'"></div>'
  }).join('')
  for(const div of grid.children){
   const color=div.querySelector('input')
   color.oninput=()=>div.querySelector('.cloth').style.background=color.value
   div.querySelector('.chips').onclick=e=>{if(e.target.dataset.color){color.value=e.target.dataset.color;color.oninput()}}
  }
  updateFace()
 }
 faces.onchange=updateFace
 function set(v){ranges.forEach((r,i)=>r.value=v[i]);preview()}
 function seconds(value){
  second.innerHTML='<option value="">None</option>'+systems[system.value].filter(n=>n!==season.value).map(n=>'<option>'+n+'</option>').join('')
  if(value&&value!==season.value&&systems[system.value].includes(value))second.value=value
 }
 function populate(name,other){
  season.innerHTML=systems[system.value].map(s=>'<option value="'+s+'">'+(s==='Deep Summer'?'Deep Summer / Dark Summer':s==='Neutral Autumn'?'Neutral Autumn / Fall':s)+'</option>').join('')
  if(name)season.value=name
  seconds(other)
  set(seasons[season.value]);drape()
 }
 populate(saved?.name,saved?.secondary)
 if(saved)set(saved.values)
 else $('#preview').insertAdjacentHTML('beforebegin','<small>Preview only until saved</small>')
 function summarize(){
  const valid=rows.filter(x=>!x.error&&x.include)
  const summary=combinePortraits(valid,system.value)
  $('#observations').innerHTML=rows.map((r,i)=>'<div class="sample">'+(r.error?'':('<input aria-label="Include '+esc(r.file)+'" type="checkbox" data-row="'+i+'" '+(r.include?'checked':'')+'>'))+'<div><b>'+esc(r.file)+'</b><small>'+esc(r.error||r.flags.join(' · ')||'No quality warnings')+'</small></div>'+(r.error?'':dot(r.skin)+'<span>'+nearestSeason(r.values,system.value)+'</span>')+'</div>').join('')
  if(!summary){
   $('#summary').textContent='No photos included. Choose another portrait or set your palette manually.'
   populate(saved?.system===system.value?saved.name:null,saved?.secondary)
   use.checked=!!saved?.useContrast;swatch.value=saved?.skin||'#b47e68'
   if(saved?.system===system.value)set(saved.values)
   preview();return
  }
  const {name,secondary,skin,votes,confidence}=summary
  const single=valid.length===1
  const headline=single?'One portrait · '+(valid[0].quality>=.8?'Good sample':'Retake suggested'):confidence+' confidence · '+votes+' of '+valid.length+' agree on '+name
  const guidance=single?portraitGuidance(valid[0]):'Fold weights clear photos more heavily. Uncheck a photo to recompute. Check the original lighting before saving.'
  $('#summary').innerHTML='<h2>'+name+'</h2><p>Second choice · '+secondary+'</p><b>'+headline+'</b><p>'+guidance+'</p>'
  use.checked=true;swatch.value=skin
  populate(name,secondary)
  set(summary.values.map((v,i)=>Math.round((v+seasons[name][i])/2)))
 }
 $('#observations').onchange=e=>{rows[Number(e.target.dataset.row)].include=e.target.checked;summarize()}
 system.onchange=()=>{
  if(rows.length&&system.value!=='Custom')summarize()
  else populate(nearestSeason(values(),system.value))
 }
 season.onchange=()=>{seconds(second.value);set(seasons[season.value]);drape()}
 second.onchange=()=>{preview();drape()}
 ranges.forEach(r=>r.oninput=preview)
 use.onchange=preview
 $('#estimate').onclick=()=>{season.value=nearestSeason(values(),system.value);seconds(second.value);preview();drape();toast('Closest season · '+season.value)}
 trigger.onclick=()=>picker.click()
 $('#discard').onclick=renderProfile
 camera.onclick=()=>openSelfie(analyze,result)
 picker.onchange=e=>analyze(Array.from(e.target.files))
 async function analyze(files){
  if(!files.length)return
  picker.value=''
  if(files.length>50)return alert('Choose up to 50 photos at a time.')
  rows=[];camera.disabled=trigger.disabled=true;$('#apply').disabled=true
  $('#discard').hidden=false;$('#summary').replaceChildren();$('#observations').replaceChildren()
  $('#drapes').hidden=true;$('.drapeGrid').replaceChildren();faces.replaceChildren()
  const seen=new Set()
  for(const file of files){
   result.textContent='Checking '+(rows.length+1)+' of '+files.length+' portraits…'
   try{
    const data=await post('portrait',file)
    if(!root.contains(result))return
    if(data.error)rows.push({file:file.name,error:data.error})
    else {
     const estimate=portraitEstimate(data)
     const duplicate=seen.has(data.preview)
     if(duplicate)estimate.flags.push('Duplicate photo')
     rows.push({...estimate,include:!duplicate,file:file.name,preview:data.preview})
     seen.add(data.preview)
    }
   }catch{rows.push({file:file.name,error:'Could not read photo. Try JPEG, PNG or HEIC under 40 MB.'})}
   if(!root.contains(result))return
  }
  if(system.value==='Custom')system.value='Classic 12'
  const previews=rows.map((r,i)=>({...r,i})).filter(r=>r.preview).sort((a,b)=>b.quality-a.quality)
  faces.innerHTML=previews.map(r=>'<option value="'+r.i+'">'+esc(r.file)+'</option>').join('')
  $('#drapes').hidden=!previews.length
  result.textContent='Local estimate · '+previews.length+' of '+files.length+' analyzed. Previews clear when you leave this page.'
  camera.disabled=trigger.disabled=false;$('#apply').disabled=false;summarize()
 }
 $('#forget').onclick=()=>{
  if((db.profile||db.skin)&&!confirm('Remove your saved season and skin swatch?'))return
  delete db.skin;delete db.contrast;delete db.profile;delete db.pref
  db.mode='explore';persist();renderProfile();render()
 }
 $('#apply').onclick=()=>{
  db.profile={name:season.value,secondary:second.value,system:system.value,values:values(),useContrast:use.checked,skin:use.checked?swatch.value:null}
  delete db.skin;delete db.contrast;delete db.pref
  db.mode='personal';persist();toast('Saved '+season.value);go(1);suggest()
 }
}
function browseBook(){
 modal('Wada palettes','<p>348 combinations · Choose one to find a close match from your closet. This replaces pins and uses Explore.</p><div class="line"><input id="searchBook" type="search" placeholder="Color name or number" aria-label="Find a palette"><select id="quantity" aria-label="Palette size"><option value="">All sizes</option><option value="2">Pairs</option><option value="3">Trios</option><option value="4">Quartets</option></select></div><div id="library"></div>')
 function list(){
  const q=$('#searchBook').value.toLowerCase().replace('#','').trim()
  const n=Number($('#quantity').value)
  const choices=book.filter(p=>(!n||p.colors.length===n)&&(!q||p.id===Number(q)||p.names.join(' ').toLowerCase().includes(q)))
  $('#library').innerHTML=choices.map(p=>'<button data-palette="'+p.id+'">'+ribbon(p.colors)+'<small>#'+p.id+' · '+esc(p.names.join(' / '))+'</small></button>').join('')||'<p>No matching palettes.</p>'
 }
 $('#searchBook').oninput=$('#quantity').onchange=list
 $('#library').onclick=e=>{
  const b=e.target.closest('[data-palette]')
  if(!b)return
  const p=book[Number(b.dataset.palette)-1]
  if(!db.items.some(isUpper)||!db.items.some(x=>x.type==='Bottoms'))return alert('Add an upper layer and bottoms first.')
  reset();db.mode='explore';persist()
  const preferred=p.colors.length===4?'Jacket':'Single'
  const has=t=>db.items.some(x=>x.type===t)
  $('#plan').value=has('Jackets')&&(!has('Tops')||preferred==='Jacket')?'Jacket':!has('Tops')?'Midlayer':preferred
  dialog.close();go(1);suggest(p)
 }
 list()
}
function uploads(){
 modal(shopping?'Upload potential items':'Add clothes','<div id="zone"><h2>Drop photos here</h2><p>One garment per image. Select several files to review them in order.</p><button class="primary" id="choose">Choose photos</button></div><p>JPEG, PNG or HEIC · Under 40 MB each</p><small>Optional filename format</small><p><code>brand_item_size_misc.jpg</code><br>Example · Uniqlo_tee_L_cream.jpg</p><small>Camera filenames work too. Fold suggests a name and category locally.</small>')
 $('#choose').onclick=()=>$('#files').click()
 const zone=$('#zone')
 zone.ondragover=e=>{e.preventDefault();zone.classList.add('over')}
 zone.ondragleave=()=>zone.classList.remove('over')
 zone.ondrop=e=>{e.preventDefault();startBatch(e.dataTransfer.files)}
}
function startBatch(files){
 batch=Array.from(files).filter(f=>f.size>0&&f.size<=40000000&&(/^(image\/(jpeg|png|heic|heif|webp))$/i.test(f.type)||/\.(jpe?g|png|heic|heif|webp)$/i.test(f.name)))
 if(batch.length<files.length)alert('Skipped unsupported, empty or oversized files. Choose photos under 40 MB each.')
 if(batch.length)next()
}
