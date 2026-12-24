// Stretch one recorded word. Finger position chooses a point in the recording,
// while each short frame still plays at its original pitch.
const brief=new Set(['b','c','ck','d','g','h','j','k','p','pp','t','ch','x']);
const airy=new Set(['s','sh','f','ff','th']);
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));

export class Glide {
  constructor({pcm,rate,timing,letters,edges,start}){
    this.pcm=pcm;
    this.ms=rate/1000;
    // Some MP3 decoders keep the encoder delay and final frame padding.
    const delay=pcm.length/this.ms-timing.duration>20 ? 23 : 0;
    this.marks=timing.marks.map(t=>Math.round((t+delay)*this.ms));
    this.end=Math.min(pcm.length,this.marks.at(-1));
    this.letters=letters;
    this.edges=edges;
    this.hop=Math.round(14*this.ms);
    this.frame=new Float32Array(this.hop);
    this.window=Float32Array.from(this.frame,(_,i)=>.5-.5*Math.cos(Math.PI*i/this.hop));
    this.offset=this.hop;
    this.previous=-1;
    this.level=0;
    this.idle=0;
    this.age=0;
    this.peak=start;
    this.position=start;
    this.revisited=-1;
    this.cursor=this.marks[this.index(start)];
    this.done=false;
  }
  index(pos){
    let i=0;
    while(i<this.edges.length-1 && pos>=this.edges[i])i++;
    return i;
  }
  move(pos){
    if(this.released || pos===this.position)return;
    this.idle=0;
    this.position=pos;
    this.peak=Math.max(this.peak,pos);
    // Move deliberately back to revisit a sound. Never reverse the speech.
    if(pos===this.peak)this.revisited=-1;
    if(this.peak-pos>.035){
      this.peak=pos;
      const i=this.index(pos);
      if(i!==this.revisited){
        this.revisited=i;
        this.cursor=this.marks[i];
        this.exhausted=false;
      }
    }
  }
  release(finish){
    this.released=true;
    if(finish)this.position=1;
    else this.cut=Math.max(140*this.ms,this.age+40*this.ms);
  }
  core(i,fraction){
    const a=this.marks[i],b=this.marks[i+1];
    // Leave space for the second half of a frame, especially in short
    // nasals. Replaying even a few ms of the following stop makes it buzz.
    const room=Math.max(this.ms*5,b-a-this.hop*2-this.ms*5);
    return a+Math.min(room,(b-a)*fraction);
  }
  // Stay in the voiced or fricative core between transitions. In a run of
  // stops (as in "ck-p"), sustain the previous sound until the release, then
  // play the closure and burst once, at their original speed.
  target(){
    if(this.position===1)return this.end;
    const i=this.index(this.position);
    const left=this.edges[i-1]||0;
    const fraction=(this.position-left)/(this.edges[i]-left);
    if(!brief.has(this.letters[i]))return this.core(i,.22+.52*fraction);

    let from=i,to=i;
    while(from>0&&brief.has(this.letters[from-1]))from--;
    while(to<this.letters.length&&brief.has(this.letters[to]))to++;
    if(from>0&&this.cursor<this.marks[from] && (i<to-1 || fraction<.36)){
      return this.core(from-1,.76);
    }
    if(to===this.letters.length)return this.end;
    return this.core(to,.22);
  }
  // Waveform-similarity overlap-add (WSOLA). Find a nearby frame whose
  // first half matches the previous frame's tail. A coarse search followed
  // by single-sample refinement keeps this inexpensive on a tablet.
  align(want,tail){
    const pcm=this.pcm,n=this.hop;
    const radius=Math.round(this.ms*6);
    const lo=Math.max(0,want-radius),hi=Math.min(pcm.length-n,want+radius);
    if(tail>=lo&&tail<=hi)return tail;
    if(tail<0||tail+n>pcm.length||lo>hi)return want;
    const stride=Math.max(1,Math.round(this.ms/10));
    let best=want,score=-Infinity,energy=0;
    for(let j=0;j<n;j+=stride)energy+=pcm[tail+j]**2;
    const consider=k=>{
      let dot=0,sum=0;
      for(let j=0;j<n;j+=stride){
        const s=pcm[k+j];
        dot+=s*pcm[tail+j];sum+=s*s;
      }
      const similarity=dot/Math.sqrt(1e-12+energy*sum)-.04*Math.abs(k-want)/radius;
      if(similarity>score){score=similarity;best=k}
    };
    for(let k=lo;k<=hi;k+=stride)consider(k);
    const mid=best;
    for(let k=Math.max(lo,mid-stride+1);k<=Math.min(hi,mid+stride-1);k++)consider(k);
    return best;
  }
  nextFrame(){
    const n=this.hop,ms=this.ms;
    if(this.exhausted || this.cursor>=this.end || (this.cut!==undefined&&this.age>=this.cut)){
      this.frame.fill(0);
      if(this.released)this.done=true;
      return;
    }
    const i=this.marks.findIndex(t=>t>this.cursor)-1;
    const fast=brief.has(this.letters[i]);
    const goal=this.target();
    const finalFrames=goal===this.end&&this.end-this.cursor<2*n;
    const step=fast||finalFrames ? n : clamp((goal-this.cursor)*.47,0,n*1.28);
    const tail=this.previous<0?-1:this.previous+n;
    // Use different pieces of a sustained hiss to avoid a pitched buzz.
    const a=this.marks[i], b=this.marks[i+1];
    const hiss=airy.has(this.letters[i])&&step<n*.85&&this.cursor>=a+8*ms;
    const want=Math.round(this.cursor);
    let at;
    if(hiss){
      const center=clamp(want-n/2,a+6*ms,b-2*n-8*ms);
      const lo=Math.max(a+3*ms,center-ms*29),hi=Math.min(b-2*n-5*ms,center+ms*29);
      at=Math.round(lo+Math.random()*(hi-lo));
    }else if(fast&&tail>=0&&Math.abs(tail-want)<n){
      at=tail;
    }else{
      at=this.align(want,tail);
    }
    const idleGain=this.released&&!this.cut?1:clamp((1500-this.idle/ms)/400,0,1);
    const cutGain=this.cut?clamp((this.cut-this.age-n)/(25*ms),0,1):1;
    const level=idleGain*cutGain;
    for(let j=0;j<n;j++){
      const w=this.window[j],s=this.pcm[at+j]||0;
      const prev=tail<0?s:this.pcm[tail+j]||0;
      let out=prev*(1-w)+s*w;
      if(hiss&&tail>=0&&tail!==at)out*=1+1.25*w*(1-w);
      const fade=clamp((this.end-at-j)/(9*ms),0,1);
      this.frame[j]=out*fade*(this.level+(level-this.level)*w);
    }
    this.previous=at;
    this.level=level;
    this.cursor+=step;
    this.age+=n;this.idle+=n;
    if(this.cursor>=this.end||at+n>=this.end)this.exhausted=true;
  }
  render(out){
    let j=0;
    while(j<out.length){
      if(this.offset===this.hop){this.nextFrame();this.offset=0}
      const count=Math.min(this.hop-this.offset,out.length-j);
      for(let k=0;k<count;k++)out[j++]=this.frame[this.offset++];
    }
    return !this.done;
  }
}
