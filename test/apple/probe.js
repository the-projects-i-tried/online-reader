// Simulator-only meter. The standalone server injects this into its local
// copy. No microphone, modified audio, simulated taps or autoplay overrides.
function report(kind,data={}){
  fetch('/events',{method:'POST',body:JSON.stringify({kind,at:Math.round(performance.now()),...data})}).catch(()=>{});
}
window.addEventListener('error',e=>report("error",{message:e.message}));
window.addEventListener('unhandledrejection',e=>report('rejection',{message:String(e.reason)}));
const one=sel=>document.querySelector(sel);
function layout(){
  const rail=one('.rail')?.getBoundingClientRect();
  const line=one('.word-line');
  const bounds=line?.getBoundingClientRect();
  const units=[...document.querySelectorAll('.unit')].map(u=>u.getBoundingClientRect());
  const wp=visualViewport||window;
  return {
    word:line?.textContent.replace(/\s/g,''),
    width:innerWidth,height:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,
    rail:rail?[rail.x,rail.y,rail.width].map(Math.round):null,
    visible:rail?rail.bottom<wp.height&&rail.top>0:null,
    fits:bounds&&units.every(u=>u.left>=0&&u.right<=innerWidth),
    count:one('.sweep')?.getAttribute('aria-valuenow'),
    complete:!!one('.joined'),warning:one('#toast:not([hidden])')?.textContent
  }
}
window.addEventListener('load',()=>document.fonts.ready.then(()=>requestAnimationFrame(()=>report('ready',layout()))));
window.addEventListener('resize',()=>requestAnimationFrame(()=>report('resize',layout())));
document.addEventListener('visibilitychange',()=>report('visibility',{state:document.visibilityState}));
document.addEventListener('click',e=>report('tap',{label:e.target.closest('button')?.getAttribute('aria-label')||e.target.innerText?.trim(),trusted:e.isTrusted}),true);
let gesture=0,down=false,moved=0,started=0;
window.addEventListener('pointerdown',e=>{
  if(!e.target.closest('.sweep'))return;
  gesture++;down=true;moved=0;started=performance.now();
  report('down',{gesture,pointer:e.pointerType,trusted:e.isTrusted,...layout()});
},true);
window.addEventListener('pointermove',e=>{if(down)moved++});
for(const type of ['pointerup','pointercancel'])window.addEventListener(type,e=>{
  if(!down)return;
  down=false;report(type,{gesture,moved,duration:Math.round(performance.now()-started),...layout()});
});
window.readerMeter=(node)=>{
  const context=node.context, analyser=context.createAnalyser();
  const n=gesture,t0=performance.now(),samples=new Float32Array(analyser.fftSize);
  let first=null,during=false,peak=0;
  node.connect(analyser);
  const info=()=>({gesture:n,source:node.constructor.name,state:context.state,rate:context.sampleRate,peak:+peak.toFixed(4),first,during,elapsed:Math.round(performance.now()-t0)});
  report('start',info());
  function poll(){
    analyser.getFloatTimeDomainData(samples);
    for(const s of samples)peak=Math.max(peak,Math.abs(s));
    if(first===null&&peak>.001){
      during=down&&gesture===n;
      first=Math.round(performance.now()-(during?started:t0));
      report('audible',info());
    }
  }
  const id=setInterval(poll,16);
  const snapshot=setTimeout(()=>report('pending',info()),4200);
  document.addEventListener('clipend',()=>{
    poll();clearInterval(id);clearTimeout(snapshot);report('end',info());
  },{once:true});
};
