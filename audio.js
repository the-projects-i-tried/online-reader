// Only play recorded clips. Calling resume inside the user gesture is important on iPad.
let ctx, source, timer, generation=0, running=false;
const cache=new Map();
function context(){
  if(!ctx) ctx=new (window.AudioContext||window.webkitAudioContext)();
  if(ctx.state!=='running')ctx.resume().catch(()=>{});
  return ctx;
}
function clip(url) {
  if(!cache.has(url)){
    const pending=fetch(url).then(r=>{
      if(!r.ok)throw Error(url);
      return r.arrayBuffer();
    }).then(a=>ctx.decodeAudioData(a)).catch(e=>{cache.delete(url);throw e});
    cache.set(url,pending);
  }
  return cache.get(url);
}
function warn(){
  const t=document.getElementById('toast');
  t.hidden=false;t.textContent='Sound unavailable. Try tapping again, or read together.';
  clearTimeout(timer);timer=setTimeout(()=>t.hidden=true,3700);
}
export function warm(urls) {
  try{
    context();
    for(const url of new Set(urls))clip(url).catch(()=>{});
  }catch{ /* Playback can show a warning if requested. */ }
}
export function stop(){
  generation++;
  if(source){
    source.onended=null;
    try{source.stop();}catch{}
    source=null;
  }
  if(running){running=false;document.dispatchEvent(new Event('clipend'))}
}
export async function speak(playlist,highlight=()=>{},done=()=>{}){
  stop();
  const id=generation;
  running=true;
  try{
    const audio=context();
    const queue=await Promise.all(playlist.map(clip));
    if(id!==generation)return;
    function next(i){
      if(id!==generation)return;
      if(i===queue.length){source=null;stop();done();return}
      const node=audio.createBufferSource();source=node;
      node.buffer=queue[i];node.connect(audio.destination);
      node.onended=()=>next(i+1);
      highlight(i);node.start(audio.currentTime+(i===2?0.3:0));
    }
    next(0);
  }catch{
    if(id===generation){stop();warn();done()}
  }
}
export const sound=s=>'media/sounds/'+s+'.mp3';
export const word=w=>'media/words/'+w+'.mp3';
