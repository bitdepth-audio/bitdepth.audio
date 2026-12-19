class BloomProcessor extends AudioWorkletProcessor {
 constructor(options){super();this.w=new WebAssembly.Instance(options.processorOptions.module).exports;this.w.init(sampleRate);this.port.onmessage=e=>{if(e.data.spark)this.w.sparkle();if(e.data.scene)this.w.scene(...e.data.scene);if(e.data.midi)this.w.midi(...e.data.midi);if(typeof e.data.music==='number')this.w.music(e.data.music);if(typeof e.data.energy==='number')this.w.energy(e.data.energy)}}
 process(inputs,outputs){let out=outputs[0];if(!out.length)return true;this.w.render();let buf=new Float32Array(this.w.memory.buffer,this.w.output(),256);for(let i=0;i<out[0].length;i++){out[0][i]=buf[i*2];if(out[1])out[1][i]=buf[i*2+1]}return true}
}
registerProcessor('bloom-mini',BloomProcessor);
