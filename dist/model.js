export const spells = part => part.match(/sh|ch|th|ck|ee|oo|oa|ai|ng|ff|pp|ll|./g) || [];
export const join = s=>s.replaceAll('.','');
export const cue = {a:'apple',b:'bed',c:'cat',d:'dog',e:'egg',f:'fish',g:'gum',h:'hat',i:'itch',j:'jet',k:'kid',l:'lip',m:'map',n:'nap',o:'ox',p:'pen',r:'run',s:'sun',t:'top',u:'up',x:'box',ch:'chip',sh:'ship',th:'thin',ck:'duck',ee:'feet',ai:'rain',oa:'boat',ng:'sing',oo:'moon',ll:'bell',ff:'puff',pp:'napping'};
export function findParts(lesson,word){
  return [...lesson.words,lesson.fresh].find(v=>join(v)===word);
}
export function soundIndex(progress,stops){
  if(progress<=0)return 0;
  const index=stops.findIndex(v=>progress<v);
  return index<0?stops.length:index+1;
}
export function shuffled(values,random=Math.random){
  const a=values.slice();
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];
  }
  if(a.length>1&&a.join(' ')==values.join(' '))a.push(a.shift());
  return a;
}

// Use the actual printed widths, rescaling into the available track for long words.
export function trackStops(widths,space,track){
  const total=widths.reduce((s,v)=>s+v,0)+space.reduce((s,v)=>s+v,0);
  const span=Math.min(.92,total/track), scale=span/total;
  const marks=[],edges=[];
  let at=(1-span)/2;
  for(let i=0;i<widths.length;i++){
    const w=widths[i]*scale,gap=(space[i]||0)*scale;
    marks.push(at+w/2);
    edges.push(i===widths.length-1?1:at+w+gap/2);
    at+=w+gap;
  }
  return {edges,marks};
}
