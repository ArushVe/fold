// Exercise Fold's camera lifecycle without requesting a real device.
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
async function test(mode){
 const controls={},video={videoWidth:640,videoHeight:480,play:async()=>{}}
 const dialog=Object.assign(new EventTarget(),{open:false,querySelector:()=>video,close(){this.open=false;this.dispatchEvent(new Event('close'))}})
 const canvas={getContext:()=>({drawImage(src){assert.equal(src,video)}}),toBlob:fn=>fn(new Blob(['frame']))}
 const status={isConnected:true},document=Object.assign(new EventTarget(),{createElement:()=>canvas})
 let stops=0,photos=0,release
 const ready=new Promise(resolve=>release=resolve)
 const navigator={mediaDevices:{getUserMedia:async options=>{
  assert.equal(options.audio,false)
  if(mode==='denied')throw Object.assign(Error(),{name:'NotAllowedError'})
  await ready
  return {getTracks:()=>[{stop(){stops++}}]}
 }}}
 const context={navigator,dialog,window:new EventTarget(),document,File:require('node:buffer').File,
  modal:()=>{dialog.open=true},$:key=>controls[key]??={}}
 vm.runInNewContext(fs.readFileSync('profile.js','utf8'),context)
 const started=context.openSelfie(files=>{
  assert.equal(stops,1)
  assert.equal(files[0].type,'image/jpeg')
  photos+=files.length
 },status)
 if(mode==='late')controls['#close'].onclick()
 release()
 await started
 if(mode==='capture')controls['#snap'].onclick()
 if(mode==='cancel')controls['#cancelPhoto'].onclick()
 if(mode==='hidden'){document.hidden=true;document.dispatchEvent(new Event('visibilitychange'))}
 if(mode==='denied')assert.match(status.textContent,/denied/)
 assert.equal(dialog.open,false)
 assert.equal(stops,mode==='denied'?0:1)
 assert.equal(photos,mode==='capture'?1:0)
}
Promise.all(['capture','cancel','denied','late','hidden'].map(test)).then(()=>console.log('Camera lifecycle tests passed'))
