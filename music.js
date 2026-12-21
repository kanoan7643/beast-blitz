// 160 BPM, 16 bars. Render once so playback follows the audio clock even
// during heavy canvas animation. All notes are MIDI pitches, 0 is a rest.
const roots=[38,34,36,33,38,34,31,33,34,36,38,41,34,36,33,33];
const hook=[
  [69,0,69,72,74,0,77,76],
  [74,70,0,65,70,72,74,0],
  [67,0,67,72,76,74,72,67],
  [69,0,73,76,81,0,76,73],
  [74,0,77,81,0,79,77,76],
  [77,74,0,70,74,77,81,0],
  [79,0,74,70,67,70,74,76],
  [73,0,69,73,76,0,0,0],
  [77,0,0,74,81,0,77,74],
  [79,0,0,76,84,0,79,76],
  [81,0,77,74,76,77,79,81],
  [84,0,81,77,0,76,77,81],
  [82,0,81,77,74,0,70,74],
  [79,0,76,72,76,79,84,0],
  [81,0,76,73,69,73,76,79],
  [81,0,0,0,69,72,73,76]
];
const rate=24000,step=2250; // samples per sixteenth
const sin=x=>Math.sin(2*Math.PI*x);
const hz=n=>440*2**((n-69)/12);

export function battleLoop(ctx){
  const buffer=ctx.createBuffer(1,roots.length*16*step,rate);
  const out=buffer.getChannelData(0);
  function play(start,length,volume,wave){
    const count=Math.floor(length*step);
    for(let i=0;i<count;i++){
      const envelope=Math.min(1,i/72,(count-i)/300);
      out[(start*step+i)%out.length]+=volume*envelope*wave(i/rate,i/count);
    }
  }
  let seed=17;
  function noise(){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/2147483648-1;
  }
  roots.forEach((root,bar)=>{
    const base=bar*16,fill=bar%4===3;
    for(const beat of [0,6,8,fill?10:14]){
      play(base+beat,1.8,.46,t=>sin(54*t+2.6*(1-Math.exp(-44*t)))*Math.exp(-16*t));
    }
    for(const beat of fill?[4,12,14,15]:[4,12]){
      play(base+beat,1.55,.24,t=>(noise()+.7*sin(192*t))*Math.exp(-21*t));
    }
    for(let i=0;i<16;i+=2){
      const open=i%4===2;
      play(base+i,open?1.15:.54,.09,(t,u)=>noise()*(1-u)**3);
      const f=hz(root+(i===6||i===14?12:0));
      play(base+i,1.68,.17,t=>sin(f*t)+.53*sin(2*f*t)+.28*sin(3*f*t));
    }
    // Syncopated fifths behind the lead.
    for(const beat of [0,3,6,10]){
      const f=2*hz(root);
      play(base+beat,beat===10?4:2,.08,(t,u)=>Math.tanh(2*(sin(f*t)+sin(1.5*f*t)))*(1-u));
    }
    hook[bar].forEach((note,i)=>{
      if(!note)return;
      const f=hz(note),start=base+i*2;
      const length=hook[bar][i+1]===0?3.85:1.76;
      const lead=(t,u)=>{
        const phase=f*t+.04*sin(6*t);
        return (sin(phase)+.34*sin(3*phase)+.18*sin(5*phase))*(1-.48*u);
      };
      play(start,length,.13,lead);
      play(start+3,length,.032,lead);
      if(bar>=8)play(start,1.65,.046,t=>sin(f*t/2));
    });
  });
  return buffer;
}
