import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {Glide} from '../dist/glide.js';
import {lessons} from '../dist/lessons.js';
import {timing} from '../dist/timing.js';
import {join,spells,trackStops} from '../dist/model.js';

const words=new Map(lessons.flatMap(l=>l.words.map(w=>[join(w),w.split('.').flatMap(spells)])));
function create(name,rate=24000,pcm,padded=false){
  const letters=words.get(name), info=timing[name];
  const {edges}=trackStops(letters.map(g=>65*g.length),letters.slice(1).map(()=>6),560);
  const length=Math.round((info.duration+(padded?36:0))*rate/1000);
  return new Glide({letters,edges,timing:info,rate,pcm:pcm??new Float32Array(length),start:0});
}
function sweep(g,ms){
  const block=new Float32Array(128);
  const stop=Math.ceil(ms*g.ms/128);
  const visited=new Set();
  let peak=0;
  for(let i=0;i<stop+Math.ceil(1500*g.ms/128);i++){
    if(i<stop)g.move(i/stop);
    if(i===stop)g.release(true);
    visited.add(g.marks.findIndex(t=>t>g.cursor)-1);
    const more=g.render(block);
    for(const sample of block)peak=Math.max(peak,Math.abs(sample));
    if(!more)return {seconds:(i+1)*128/(g.ms*1000),peak,visited};
  }
  assert.fail('Released gesture did not finish');
}

test('Each guided word maps exactly to the recorded sounds, including teams',()=>{
  assert.deepEqual(new Set(Object.keys(timing)),new Set(words.keys()));
  for(const [name,letters] of words){
    const {marks,duration}=timing[name];
    assert.equal(marks.length,letters.length+1,name);
    assert.ok(marks[0]>=0&&marks.at(-1)<=duration,name);
    marks.slice(1).forEach((v,i)=>assert.ok(marks[i]<v,name));
  }
});
test('A fast flick still crosses every sound, a slow drag stretches playback',()=>{
  for(const rate of [44100,48000]){
    const quick=sweep(create('sunset',rate),160);
    const slow=sweep(create('sunset',rate),3200);
    assert.ok(quick.seconds>.8&&quick.seconds<1.25);
    assert.ok(slow.seconds>=3.2&&slow.seconds<3.5);
    for(let i=0;i<6;i++)assert.ok(quick.visited.has(i)&&slow.visited.has(i));
    assert.ok(create('sunset',rate,undefined,true).marks[0]===Math.round(93*rate/1000));
  }
});
test('A hold fades, movement resumes, going back revisits a sound and lifting partway stops',()=>{
  const g=create('sunfish');
  const render=ms=>g.render(new Float32Array(ms*g.ms));
  g.move((g.edges[2]+g.edges[3])/2);
  render(1800);
  assert.equal(g.level,0);
  assert.ok(g.cursor>=g.marks[3]&&g.cursor<g.marks[4]);
  g.move(g.edges[3]+.05);
  render(160);
  assert.equal(g.level,1);
  g.move(.01);
  render(120);
  assert.ok(g.cursor<g.marks[1]);
  g.release(false);
  assert.equal(render(100),false);
});
test('Final stop plays once even when a finger rests at the end',()=>{
  const g=create('sunset');
  g.move(1);
  g.render(new Float32Array(48000));
  assert.ok(g.exhausted);
  const end=g.cursor;
  g.render(new Float32Array(12000));
  assert.equal(g.cursor,end);
  g.release(true);
  assert.equal(g.render(new Float32Array(1000)),false);
});

const ffmpeg=spawnSync('ffmpeg',['-version']).status===0;
test('Fast and slow sweeps of every bundled MP3 complete with finite, audible samples',
  {skip:!ffmpeg&&'Requires ffmpeg'},()=>{
    for(const name of words.keys()){
      const bytes=execFileSync('ffmpeg',['-v','error','-i','dist/media/words/'+name+'.mp3','-ar','24000','-ac','1','-f','f32le','-']);
      const pcm=new Float32Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/4);
      assert.ok(Math.abs(pcm.length/24-timing[name].duration)<1,name);
      for(const ms of [200,3700]){
        const {peak,seconds}=sweep(create(name,24000,pcm),ms);
        assert.ok(peak>.04&&peak<=1,name+' peak '+peak);
        assert.ok(seconds>=ms/1000&&seconds<ms/1000+1.2,name+' time '+seconds);
      }
    }
  });
