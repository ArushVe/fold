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
function renderProfile(){
 const saved=db.profile
 const root=$('#profile')
 root.innerHTML='<h1>My colors</h1><p>Choose a season, estimate one from a portrait, or tune the sliders by comparing colors in daylight. You can always use Explore without a profile.</p>'+
 '<div class="panel"><h2>Find my season</h2><p>Use a close, front-facing photo of just you. Avoid filters, tinted light and deep shadows.</p><input hidden type="file" id="portrait" accept="image/*,.heic,.heif"><button id="analyze">Choose portrait</button><p id="result" aria-live="polite">Processed on this Mac. Fold discards the portrait after analysis. Only saved settings and the optional skin swatch stay in your profile.</p></div>'+
 '<div class="panel"><div class="line"><label>Palette system<select id="system">'+Object.keys(systems).map(s=>'<option>'+s+'</option>').join('')+'</select></label><label>Season<select id="season"></select></label></div>'+
 '<div id="preview"></div><small>Suggested colors from the Wada library</small>'+
 '<details id="adjust"><summary>Guided comparisons & fine tuning</summary>'+scales.map(([title,left,right,help],i)=>'<label>'+title+'<small>'+help+'</small><span class="axis">'+left+'<input type="range" min="0" max="100" id="range'+i+'">'+right+'</span></label>').join('')+
 '<button id="estimate">Match sliders to a season</button></details>'+
 '<label><input type="checkbox" id="useSkin"> Compare my skin swatch with the outer layer</label><input type="color" aria-label="Skin swatch" id="swatch">'+
 '<div class="line"><button id="forget">Clear profile</button><button class="primary" id="apply">Save & use Personal</button></div></div>'
 const system=$('#system'),season=$('#season'),swatch=$('#swatch'),use=$('#useSkin')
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
 function preview(){
  const p={values:values()}
  const colors=wadaColors.map(([c])=>c).sort((a,b)=>affinity(b,p)-affinity(a,p))
  const result=[]
  for(const c of colors)if(result.every(h=>distance(c,h)>.085)&&result.length<7)result.push(c)
  $('#preview').innerHTML=ribbon(result)
  swatch.hidden=!use.checked
 }
 function set(v){ranges.forEach((r,i)=>r.value=v[i]);preview()}
 function populate(name){
  season.innerHTML=systems[system.value].map(s=>'<option value="'+s+'">'+(s==='Deep Summer'?'Deep Summer / Dark Summer':s==='Neutral Autumn'?'Neutral Autumn / Fall':s)+'</option>').join('')
  if(name)season.value=name
  set(seasons[season.value])
 }
 populate(saved?.name)
 if(saved)set(saved.values)
 else $('#preview').insertAdjacentHTML('beforebegin','<small>Preview a season below. Your profile starts when you save.</small>')
 system.onchange=()=>populate(nearestSeason(values(),system.value))
 season.onchange=()=>set(seasons[season.value])
 ranges.forEach(r=>r.oninput=preview)
 use.onchange=preview
 $('#estimate').onclick=()=>{season.value=nearestSeason(values(),system.value);toast('Closest season · '+season.value)}
 $('#analyze').onclick=()=>$('#portrait').click()
 $('#portrait').onchange=async e=>{
  const file=e.target.files[0]
  if(!file)return
  e.target.value=''
  const output=$('#result'),trigger=$('#analyze')
  trigger.disabled=true
  output.textContent='Measuring cheek color and eye contrast locally…'
  try{
   const data=await post('portrait',file)
   if(!root.contains(output))return
   if(data.error){output.textContent=data.error;return}
   const {values:v,skin,warn}=portraitEstimate(data)
   if(system.value==='Custom')system.value='Classic 12'
   season.value=nearestSeason(v,system.value)
   use.checked=true;swatch.value=skin
   set(seasons[season.value].map((n,i)=>Math.round((n+v[i])/2)))
   output.textContent='Initial estimate · '+season.value+'. '+(warn?'Uneven light or weak contrast detected. Try another photo. ':'')+'Based on cheek color and eye contrast. Lighting can shift the result. Check the swatch and adjust before saving.'
  }catch{output.textContent='Could not analyze this image. Try a smaller JPEG, PNG or HEIC under 40 MB.'}
  finally{trigger.disabled=false}
 }
 $('#forget').onclick=()=>{
  if((db.profile||db.skin)&&!confirm('Remove your saved season and skin swatch?'))return
  delete db.skin;delete db.contrast;delete db.profile;delete db.pref
  db.mode='explore';persist();renderProfile();render()
 }
 $('#apply').onclick=()=>{
  db.profile={name:season.value,system:system.value,values:values(),useContrast:use.checked,skin:use.checked?swatch.value:null}
  delete db.skin;delete db.contrast;delete db.pref
  db.mode='personal';persist();toast('Saved '+season.value);go(0)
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
  dialog.close();go(0);suggest(p)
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
