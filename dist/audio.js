import {Glide} from './glide.js';
import {timing} from './timing.js';

// Only play recorded clips. Calling resume inside the user gesture is important on iPad.
let ctx, source, timer, generation=0, running=false;
const cache=new Map(), files=new Map();
let playerReady;
function context(){
  if(!ctx) ctx=new (window.AudioContext||window.webkitAudioContext)();
  if(ctx.state!=='running')ctx.resume().catch(()=>{});
  return ctx;
}
// Fetch on word display. Creating and unlocking the audio context waits for
// an actual gesture, including when the first action is dragging the sun.
function recording(url){
  if(!files.has(url)){
    const pending=fetch(url).then(r=>{
      if(!r.ok)throw Error(url);
      return r.arrayBuffer();
    }).catch(e=>{files.delete(url);throw e});
    files.set(url,pending);
  }
  return files.get(url);
}
function clip(url){
  if(!cache.has(url)){
    const pending=recording(url).then(a=>{
      files.delete(url);
      return ctx.decodeAudioData(a);
    }).catch(e=>{cache.delete(url);throw e});
    cache.set(url,pending);
  }
  return cache.get(url);
}
export function prepare(w){
  const url=word(w);
  if(!cache.has(url))recording(url).catch(()=>{});
}
function warn(){
  const t=document.getElementById('toast');
  t.hidden=false;t.textContent='Sound unavailable. Try tapping again, or read together.';
  clearTimeout(timer);timer=setTimeout(()=>t.hidden=true,3700);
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
export const sound=s=>'media/sounds/'+s+'.mp3'+(s==='f'||s==='ff'?'?v=2':'');
export const word=w=>'media/words/'+w+'.mp3?v=2';

function workletPlayer(audio,options,end,error){
  const node=new AudioWorkletNode(audio,'word-glide',{
    numberOfInputs:0,outputChannelCount:[1],processorOptions:options
  });
  node.port.onmessage=end;
  node.onprocessorerror=error;
  node.connect(audio.destination);
  return {
    move:pos=>node.port.postMessage(pos),
    release:finish=>node.port.postMessage({finish}),
    stop(){
      node.port.postMessage('stop');
      node.port.close();
      node.disconnect();
    }
  };
}

// On browsers without AudioWorklet, schedule contiguous blocks of exactly
// the same audio, keeping a short buffer ahead of the device clock.
function bufferedPlayer(audio,options,end){
  const voice=new Glide(options);
  const output=audio.createGain();
  output.connect(audio.destination);
  const size=Math.round(audio.sampleRate*.025);
  let at=audio.currentTime+.008;
  function fill(){
    while(at<audio.currentTime+.06){
      const batch=audio.createBuffer(1,size,audio.sampleRate);
      const more=voice.render(batch.getChannelData(0));
      const node=audio.createBufferSource();
      node.buffer=batch;
      node.connect(output);
      if(!more){clearInterval(tick);node.onended=end}
      at=Math.max(at,audio.currentTime);
      node.start(at);
      at+=batch.duration;
      if(!more)break;
    }
  }
  const tick=setInterval(fill,15);
  fill();
  return {
    move:pos=>voice.move(pos),
    release:finish=>voice.release(finish),
    stop(){clearInterval(tick);output.disconnect()}
  };
}

export function slide(w,letters,edges,start){
  stop();
  const id=generation;
  running=true;
  let player,latest=start,released=false,finish=false;
  function end(){if(generation===id)stop()}
  function error(){if(generation===id){stop();warn()}}
  async function begin(){
    const audio=context();
    if(!playerReady){
      playerReady=audio.audioWorklet&&window.AudioWorkletNode
        ?audio.audioWorklet.addModule(new URL('./glide-player.js',import.meta.url)).then(()=>true,()=>false)
        :Promise.resolve(false);
    }
    const [buffer,ready]=await Promise.all([clip(word(w)),playerReady]);
    if(id!==generation)return;
    const options={pcm:buffer.getChannelData(0),rate:buffer.sampleRate,timing:timing[w],letters,edges,start};
    if(ready){
      try{player=workletPlayer(audio,options,end,error)}catch{/* Use the buffered path below. */}
    }
    if(!player)player=bufferedPlayer(audio,options,end);
    source=player;
    player.move(latest);
    if(released)player.release(finish);
  }
  begin().catch(error);
  return {
    move(pos){latest=pos;if(id===generation)player?.move(pos)},
    release(full){released=true;finish=full;if(id===generation)player?.release(full)}
  };
}
