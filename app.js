import {lessons} from './lessons.js';
import {spells,join,cue,findParts,soundIndex,trackStops,shuffled} from './model.js';
import {icon,sun} from './ui.js';
import {speak,stop,prepare,slide,sound,word} from './audio.js?v=2';
import {recorded} from './recorded.js';

const $=(s,root=document)=>root.querySelector(s);
const $$=(s,root=document)=>[...root.querySelectorAll(s)];
const stage=$('#stage'), dialog=$('#dialog'), live=$('#live');
const settingsKey='sing-read-options-1';
const settings={voice:true,mask:false};
try{const opts=JSON.parse(localStorage.getItem(settingsKey));if(opts)for(const k in settings)if(typeof opts[k]==='boolean')settings[k]=opts[k]}catch{}
const state={lesson:0,mode:'blend',step:0,order:[],hints:false};
let slider,focusBefore,activeButton;
const lesson=()=>lessons[state.lesson];
const currentWord=()=>lesson().words[state.step];
const partClips=s=>recorded.has(s)?['media/parts/'+s+'.mp3']:spells(s).map(sound);

const action=(id,title,symbol='',cls='quiet',attrs='')=>`<button type="button" class="${cls}" data-action="${id}" ${attrs}>${symbol?icon(symbol):''}${title}</button>`;
const speechButton=()=>action('hear','Hear word','hear','listen');
const voiceButton=()=>action('toggleVoice',settings.voice?'Sound on':'Sound off','hear','listen '+(settings.voice?'':'off'),`aria-pressed="${settings.voice}"`);
const top=(extra='')=>`<div class="paper-head"><div class="lesson-name"><span class="tag">Lesson ${state.lesson+1}</span><strong>${lesson().title}</strong></div>${extra}</div>`;
const hint=(s,symbol='hand')=>`<div class="hint">${icon(symbol)}<span>${s}</span></div>`;
function footer(n,next,previous='Back'){
  const dots=Array.from({length:n},(_,i)=>`<button data-go="${i}" aria-label="Go to ${state.mode==='blend'?'word':'step'} ${i+1}" ${state.step===i?'aria-current="step"':''}><span></span></button>`).join('');
  return `<div class="bar">${action('back',previous,'','secondary')}<div class="progress">${dots}</div>${action('next',next,'','primary')}</div>`;
}
function say(urls,btn,hi,done){
  stop();
  activeButton=btn;
  btn?.classList.add('playing');
  speak(urls,hi,done);
}
document.addEventListener('clipend',()=>{
  activeButton?.classList.remove('playing');activeButton=null;
});
function recite(target) {
  if(activeButton===target){stop();return}
  const w=state.mode==='blend'?join(currentWord()):state.order[state.step];
  if(w)say([word(w)],target);
}
function displayWord(parts,interactive){
  return `<div class="word-line ${interactive?'':'plain'}">${parts.map((p,j)=>
    `<${interactive?'button':'span'} class="part c${j}" ${interactive?`data-part="${p}" aria-label="Listen to part ${j+1}, ${p}"`:''}>
    <span class="letters">${spells(p).map(g=>`<span class="unit">${g}</span>`).join('')}</span>
    ${interactive?'<svg viewBox="0 0 100 12" preserveAspectRatio="none" class="arc" aria-hidden="true"><path d="M3 3 Q50 14 97 3" stroke-width="5.5" fill="none" stroke="currentColor" stroke-linecap="round"/></svg>':''}
    </${interactive?'button':'span'}>`).join('')}</div>`;
}
function fit(){
  for(const line of $$('.word-line',stage)){
    const parent=line.parentElement;
    line.style.fontSize='';
    const limit=parent.clientWidth-4;
    const size=parseFloat(getComputedStyle(line).fontSize);
    if(line.scrollWidth>limit)line.style.fontSize=Math.floor(size*limit/line.scrollWidth)+'px';
  }
  slider?.measure();
}
function blendPage(){
  const parts=currentWord().split('.');
  return `${top(speechButton())}
    <div class="blend-body">
      <div class="word-wrap">${displayWord(parts,true)}</div>
      <div class="sweep" tabindex="0" role="slider" aria-label="Slide the sun through the word" aria-valuemin="0" aria-valuenow="0" aria-valuemax="${parts.flatMap(spells).length}">
        <div class="rail"><div class="fill"></div><div class="ticks"></div><div class="sun-holder">${sun}</div></div>
      </div>
      <div class="directions">${hint('Slide slowly to stretch the sounds.')}</div>
    </div>
    ${footer(lesson().words.length,state.step===lesson().words.length-1?'Try reading':'Next word',state.step===0?'Sounds':'Back')}`;
}
function attachSlide(){
  let pos=0,count=0,edges=[],owner=null;
  const pieces=$$('.unit',stage), bar=$('.sweep'),rail=$('.rail'),dest=$('.directions');
  const letters=pieces.map(u=>u.textContent);
  const name=join(currentWord());
  if(settings.voice)prepare(name);
  let voice;
  let mode='rest';
  function measure(){
    const box=rail.getBoundingClientRect();
    const widths=pieces.map(u=>u.getBoundingClientRect().width);
    const gaps=pieces.slice(1).map((el,i)=>el.parentElement===pieces[i].parentElement?0:parseFloat(getComputedStyle(el.closest('.part')).marginLeft));
    const positions=trackStops(widths,gaps,box.width);
    edges=positions.edges;
    $('.ticks').innerHTML=positions.marks.map(m=>`<i style="left:${m*100}%"></i>`).join('');
  }
  function move(val){
    pos=Math.min(1,Math.max(0,val));
    if(pos>.985)pos=1;
    count=soundIndex(pos,edges);
    rail.style.setProperty('--travel',pos*100+'%');
    bar.setAttribute('aria-valuenow',count);
    bar.setAttribute('aria-valuetext',count===0?'Start':pieces.slice(0,count).map(e=>e.textContent).join(''));
    const next=pos===1?'end':pos===0?'rest':'partway';
    stage.classList.toggle('covered',settings.mask&&next!=='end');
    stage.classList.toggle('tracing',next==='partway');
    stage.classList.toggle('joined',next==='end');
    pieces.forEach((u,i)=>{
      u.classList.toggle('said',i<count);
      u.classList.toggle('current',next==='partway'&&i===count-1);
    });
    if(next!==mode){
      dest.innerHTML=next==='end'?action('reset','Again','redo','repeat')+hint('Now say the whole word.','music'):hint('Slide slowly to stretch the sounds.');
      mode=next;
    }
  }
  function fromEvent(e){
    const r=rail.getBoundingClientRect();
    move((e.clientX-r.left)/r.width);
  }
  bar.onpointerdown=e=>{
    if(e.button!==0||owner!==null)return;
    e.preventDefault();stop();measure();owner=e.pointerId;
    bar.setPointerCapture(owner);bar.classList.add('held');
    const previous=pos;
    fromEvent(e);
    if(settings.voice)voice=slide(name,letters,edges,previous===0&&pos<.1?0:pos);
  };
  bar.onpointermove=e=>{
    if(owner!==e.pointerId)return;
    fromEvent(e);
    voice?.move(pos);
  };
  function lift(){
    voice=null;owner=null;bar.classList.remove('held');
  }
  bar.onpointerup=e=>{
    if(owner!==e.pointerId)return;
    fromEvent(e);
    const whole=count===pieces.length;
    if(whole)move(1);
    voice?.move(pos);
    voice?.release(whole);
    lift();
  };
  bar.onlostpointercapture=bar.onpointercancel=e=>{
    if(owner!==e.pointerId)return;
    stop();lift();
  };
  bar.onkeydown=e=>{
    let step=count;
    switch(e.key){
      case 'Home':step=0;break;
      case 'End':step=pieces.length;break;
      case 'ArrowLeft':case 'ArrowDown':step--;break;
      case 'ArrowRight':case 'ArrowUp':step++;break;
      default:return;
    }
    e.preventDefault();stop();
    const old=count;
    move(step<=0?0:step>=pieces.length?1:((edges[step-2]||0)+edges[step-1])/2);
    if(settings.voice&&old!==count&&count>0)say([sound(letters[count-1])]);
  };
  function tap(btn){
    const part=btn.dataset.part;
    let upto=pieces.indexOf($$('.unit',btn).at(-1))+1;
    move(upto===pieces.length?1:edges[upto-1]-.001);
    say(partClips(part),btn);
  }
  measure();move(0);
  return {measure,tap,reset(){stop();move(0);bar.focus({preventScroll:true})},refresh(){move(pos)}};
}
function soundsPage(){
  const d=lesson();
  const pairs=state.step===1;
  const entries=pairs?d.parts:d.sounds;
  const title=pairs?'Blend two sounds':'Say each sound';
  const tiles=entries.map((k,i)=>{
    if(!pairs)return `<button class="tile" data-phone="${k}" aria-label="Sound ${k} as in ${cue[k]}">${k}</button>`;
    const [a,b]=k.split('/');
    return `<button class="tile pair" data-pair="${k}" aria-label="Blend ${a}, then say ${a+b}"><span>${a}</span><small>${a+b}</small></button>`;
  }).join('');
  return `${top(voiceButton())}
    <div class="sounds-body">
      <h1>${title}</h1>
      <div class="tiles ${pairs?'pairs':''} count${entries.length}" style="--cols:${Math.ceil(entries.length/2)}">${tiles}</div>
      <div class="cue" aria-live="polite">${hint(pairs?'Tap a pair. Then sing the part below it.':'Tap a sound, then echo it.')}</div>
    </div>
    ${footer(2,pairs?'Blend words':'Try pairs',pairs?'Back':'Lessons')}`;
}
function tilePlay(btn){
  stop();
  $$('.picked',stage).forEach(el=>el.classList.remove('picked'));
  btn.classList.remove('ending');btn.classList.add('picked');
  const k=btn.dataset.phone;
  if(k){
    const anchor=cue[k];
    $('.cue').innerHTML=`<b>${k}</b> as in <strong>${anchor.replace(k,'<b>'+k+'</b>')}</strong>`;
    if(settings.voice)say([sound(k)],btn);
  }else{
    const [a,b]=btn.dataset.pair.split('/');
    $('.cue').innerHTML=`<strong><b>${a}</b>${b}</strong><span>Sing it in one beat.</span>`;
    if(settings.voice){
      const both=spells(a).map(sound);
      if(b)both.push(...partClips(a+b));
      else both.splice(0, both.length,...partClips(a));
      say(both,btn,i=>btn.classList.toggle('ending',i>=2),()=>btn.classList.remove('ending'));
    }
  }
}
function readPage(){
  const d=lesson();
  const w=state.order[state.step];
  const sentence=!w;
  const next=sentence?(state.lesson===lessons.length-1?'Stories':'Next lesson'):state.step===2?'Read together':'Next word';
  let inner;
  if(sentence){
    inner=`<div class="sentence">${d.question}</div>${hint('Take turns reading the question.','book')}`;
  }else{
    const chunks=findParts(d,w).split('.');
    inner=`<div class="word-wrap">${displayWord(state.hints?chunks:[w],state.hints)}</div>
      <div class="read-controls">${action('support',state.hints?'Hide parts':'Show parts','eye','tool')}${speechButton()}</div>`;
  }
  return `${top(sentence?'':action('shuffle','Shuffle','shuffle','listen'))}
    <div class="read-body"><h1>${sentence?'Read together':'Read it on your own'}</h1>${inner}</div>
    ${footer(4,next,state.step===0?'Blend':'Back')}`;
}
function switchTo(mode,step=0){
  stop();slider=null;
  state.mode=mode;state.step=step;state.hints=false;
  if(!state.order.length)state.order=lesson().check.slice();
  $$('.modes button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));
  stage.className='paper '+mode;
  stage.innerHTML=({sounds:soundsPage,blend:blendPage,read:readPage})[mode]();
  if(mode==='blend')slider=attachSlide();
  fit();
  live.textContent=`Lesson ${state.lesson+1}. ${lesson().title}. ${mode}. Step ${step+1}.`;
}
function gotoLesson(i,mode='sounds'){
  state.lesson=i;state.order=[];switchTo(mode);
}
function advance(dir){
  const {mode,step,lesson:i}=state;
  const last={sounds:1,blend:lesson().words.length-1,read:3}[mode];
  if(step+dir>=0 && step+dir<=last)return switchTo(mode,step+dir);
  if(dir===1){
    if(mode==='sounds')return switchTo('blend');
    if(mode==='blend')return switchTo('read');
    if(i===lessons.length-1)return show('stories');
    return gotoLesson(i+1);
  }
  if(mode==='read')return switchTo('blend',lesson().words.length-1);
  if(mode==='blend')return switchTo('sounds',1);
  show('lessons');
}
const stories=[
  {title:'Can it fly?', lines:['Zip has a *backpack*.','Pip has a *jetpack*.','“Can a *backpack* fly?”','“No!”','Pip slips the *jetpack* in the *backpack*.','“Can it fly now?”'], question:'What did Pip change? What happens next?'},
  {title:'A tiny hiking buddy',lines:['A *bedbug* went *backpacking*.','Dad did the *packing*.','Dad did the *lifting*.','Dad did the *huffing*.','Dad did the *puffing*.','And the *bedbug*?','The *bedbug* did the napping.'],question:'Who did the most work? How can you tell?'}
];
function storiesPanel(i){
  const {title,lines,question}=stories[i];
  return `<p>Read together. Tap a colored word to hear it.</p><article class="story"><h3>${title}</h3>
  ${lines.map(s=>'<p>'+s.replace(/\*([a-z]+)\*/g,'<button data-storyword="$1">$1</button>')+'</p>').join('')}
  </article><strong class="question">${question}</strong><div class="modal-actions">${action('lessons','Lessons','grid','secondary')}${action(i?'stories':'buddy',i?'First story':'Next story','','primary')}</div>`;
}
function library(){
  return `<p>Choose a lesson to start with its sounds.</p>
    <div class="lesson-list">${lessons.map((d,i)=>`<button data-lesson="${i}" ${i===state.lesson?'aria-current="true"':''}>
    <span class="number">${i+1}</span><span>${d.title}<small>${d.words.slice(0,2).map(join).join(' · ')}</small></span>${i===state.lesson?icon('check'):''}</button>`).join('')}</div>
    <div class="modal-actions">${action('stories','Read stories','book','secondary')}<a href="workbook.pdf" target="_blank" rel="noopener" class="tool">${icon('printer')}Workbook</a></div>`;
}
function toggle(key,heading,desc){
  return `<label class="switch"><span><strong>${heading}</strong><small>${desc}</small></span><input type="checkbox" role="switch" data-pref="${key}" ${settings[key]?'checked':''}></label>`;
}
function guide(){
  const d=lesson();
  return `<h3>${d.title}</h3><p>${d.hint} ${d.prompt}</p>
    <div class="guide-lines"><p><b>Sounds.</b> Tap a letter or team. Echo it. Choose Try pairs, then sing each part on a tune you like.</p>
    <p><b>Blend.</b> Start at the sun. Slide slowly to stretch a sound like <b>fff</b>, then move faster to join it to the next one. Short sounds like <b>t</b> stay quick. Tap a colored part or use Hear word to check it.</p>
    <p><b>Read.</b> Try three words without hints. One is new. End with the question or a story. Words to help with include ${d.help.split(', ').map(w=>'<b>'+w+'</b>').join(', ')}.</p></div>
    ${toggle('voice','Sound cues','Play the sounds as you slide or tap warm-up tiles.')}
    ${toggle('mask','Cover upcoming sounds','Reveal letters as the sun passes them.')}
    <div class="modal-actions"><a class="tool" href="workbook.pdf" target="_blank" rel="noopener">${icon('printer')}Print workbook</a>${action('close','Done','','primary')}</div>
    <p class="fine">Spoken examples use an AI voice. You lead the singing. Settings stay on this device. The reader does not record your voice.</p>`;
}
function show(kind){
  stop();
  const titles={guide:'For grown-ups',lessons:'Lessons',stories:'Read together',buddy:'Read together'};
  const views={guide,lessons:library,stories:()=>storiesPanel(0),buddy:()=>storiesPanel(1)};
  if(!dialog.open)focusBefore=document.activeElement;
  dialog.innerHTML=`<div class="dialog-top"><h2 id="dialog-title">${titles[kind]}</h2>${action('close','','x','round','aria-label="Close"')}</div><div class="content">${views[kind]()}</div>`;
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
  $('.round',dialog).focus({preventScroll:true});
}
dialog.onclose=()=>{stop();focusBefore?.focus({preventScroll:true})};
dialog.onclick=e=>{
  if(e.target!==dialog)return;
  const b=dialog.getBoundingClientRect();
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();
};
function changeSetting(key,value){
  settings[key]=value;stop();
  try{localStorage.setItem(settingsKey,JSON.stringify(settings))}catch{}
  slider?.refresh();
  const toggleBtn=$('[data-action=toggleVoice]',stage);
  if(toggleBtn){
    toggleBtn.setAttribute('aria-pressed',settings.voice);
    toggleBtn.classList.toggle('off',!settings.voice);
    toggleBtn.innerHTML=icon('hear')+(settings.voice?'Sound on':'Sound off');
  }
}
dialog.onchange=e=>{const k=e.target.dataset.pref;if(k)changeSetting(k,e.target.checked)};
document.addEventListener('click',e=>{
  const btn=e.target.closest('button');if(!btn)return;
  const d=btn.dataset;
  if(d.mode)return switchTo(d.mode);
  if(d.lesson!==undefined){dialog.close();gotoLesson(Number(d.lesson));return}
  if(d.go!==undefined)return switchTo(state.mode,Number(d.go));
  if(d.part)return slider?slider.tap(btn):say(partClips(d.part),btn);
  if(d.phone||d.pair)return tilePlay(btn);
  if(d.storyword)return say([word(d.storyword)],btn);
  switch(d.action){
    case 'hear':return recite(btn);
    case 'reset':return slider?.reset();
    case 'toggleVoice':return changeSetting('voice',!settings.voice);
    case 'guide':case 'lessons':case 'stories':case 'buddy':return show(d.action);
    case 'close':dialog.close();break;
    case 'back':return advance(-1);
    case 'next':return advance(1);
    case 'shuffle':state.order=shuffled(state.order);return switchTo('read');
    case 'support':{
      stop();state.hints=!state.hints;
      const w=state.order[state.step];
      $('.word-wrap').innerHTML=displayWord(state.hints?findParts(lesson(),w).split('.'):[w],state.hints);
      btn.innerHTML=icon('eye')+(state.hints?'Hide parts':'Show parts');fit();break;
    }
  }
});
$$('[data-icon]').forEach(s=>s.outerHTML=icon(s.dataset.icon));
window.addEventListener('resize',()=>requestAnimationFrame(fit));
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
switchTo('blend');
document.fonts.ready.then(fit);
