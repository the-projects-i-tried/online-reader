import {Glide} from './glide.js';

// Render on the audio thread so layout, scrolling and touch events don't
// interrupt a stretched vowel. Each gesture gets its own finite player.
class GlidePlayer extends AudioWorkletProcessor {
  constructor(options){
    super();
    this.voice=new Glide(options.processorOptions);
    this.port.onmessage=({data})=>{
      if(data==='stop')this.voice=null;
      else if(typeof data==='number')this.voice.move(data);
      else this.voice.release(data.finish);
    };
  }
  process(inputs,outputs){
    if(!this.voice)return false;
    const active=this.voice.render(outputs[0][0]);
    if(!active)this.port.postMessage('done');
    return active;
  }
}
registerProcessor('word-glide',GlidePlayer);
