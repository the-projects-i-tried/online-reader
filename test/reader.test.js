import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {lessons} from '../dist/lessons.js';
import {recorded} from '../dist/recorded.js';
import {spells,join,cue,findParts,soundIndex,trackStops,shuffled} from '../dist/model.js';

function playable(kind,name){
  const data=fs.readFileSync(new URL('../dist/media/'+kind+'/'+name+'.mp3',import.meta.url));
  assert.ok(data.length>400 && (data[0]===255||data.toString('ascii',0,3)==='ID3'),name);
}
test('Each lesson builds every part from two starting sounds and known spellings',()=>{
  const prev=new Set();
  for(const d of lessons){
    const parts=new Set(d.parts.map(p=>p.replace('/','')));
    const words=[...d.words,d.fresh];
    for(const p of d.parts)assert.equal(spells(p.split('/')[0]).length,2,p);
    assert.equal(d.words.length,4);
    assert.deepEqual(new Set(words.flatMap(w=>w.split('.'))),parts);
    for(const p of parts){
      const sounds=spells(p);
      assert.equal(sounds.join(''),p);
      for(const s of sounds)assert.ok(d.sounds.includes(s),s);
    }
    assert.ok(!prev.has(join(d.fresh)));
    assert.deepEqual(d.check.filter(w=>!d.words.map(join).includes(w)),[join(d.fresh)]);
    for(const w of d.check)assert.equal(join(findParts(d,w)),w);
    words.forEach(w=>prev.add(join(w)));
  }
  assert.equal(prev.size,54);
});
test('Consonant and vowel teams stay together at the correct boundary',()=>{
  assert.deepEqual(spells('fish'),['f','i','sh']);
  assert.deepEqual(spells('roof'),['r','oo','f']);
  assert.deepEqual('back.pack.ing'.split('.').flatMap(spells),['b','a','ck','p','a','ck','i','ng']);
  assert.deepEqual(spells('napp'),['n','a','pp']);
});
test('All audio, story examples, anchors and workbook are present',()=>{
  const gs=new Set(lessons.flatMap(d=>d.sounds));
  const ws=new Set(lessons.flatMap(d=>[...d.words,d.fresh].map(join)));
  const ps=new Set(lessons.flatMap(d=>d.parts.map(p=>p.replace('/',''))));
  assert.deepEqual(recorded,ps);
  for(const g of gs){assert.ok(cue[g].includes(g));playable('sounds',g)}
  for(const w of ws)playable('words',w);
  for(const p of ps)playable('parts',p);
  const page=fs.readFileSync('dist/app.js','utf8');
  for(const m of page.matchAll(/\*([a-z]{2,})\*/g))assert.ok(ws.has(m[1]),m[1]);
  assert.equal(fs.readFileSync('dist/workbook.pdf').toString('ascii',0,4),'%PDF');
});
test('Every sound is reachable in order on a narrow or wide track',()=>{
  for(const track of [214,270,500,600]){
    for(const entry of lessons.flatMap(d=>d.words)){
      const spellsInWord=entry.split('.').flatMap(spells);
      const widths=spellsInWord.map(g=>g.length*59);
      const {marks,edges}=trackStops(widths,widths.slice(1).map((_,i)=>i%3===2?12:0),track);
      assert.equal(soundIndex(0,edges),0);
      marks.forEach((m,i)=>{assert.ok(m>0&&m<1);assert.equal(soundIndex(m,edges),i+1)});
      assert.equal(soundIndex(1,edges),marks.length);
    }
  }
});
test('Shuffle preserves the new word and changes order, even with identity draws',()=>{
  for(const d of lessons){
    const result=shuffled(d.check,()=>.9999);
    assert.notDeepEqual(result,d.check);
    assert.deepEqual(result.sort(),d.check.slice().sort());
  }
});
