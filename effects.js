import {species} from './engine.js?v=2';
import {signature,renderMove,motion} from './moves.js';
const specialFX=['flame','frost','stone','bolt'];
const canvas = document.getElementById('bursts');
const ctx = canvas.getContext('2d');
const lowMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const targets=['left','right'].map(id=>document.getElementById(id));
const sparks=[];
let sound, muted=true;
let projectiles=[];
let last=0;
const pos=i=>i===0?.24:.76;
const palettes = [['#ff424b','#ffb107','#fff680'],['#54a5fc','#67f7ff','#edffff'],['#4edf81','#a9f154','#ffff96'],['#aa56ff','#ee7eff','#fff450']];

export function audio(enable) {
  muted=!enable;
  if (!enable) return;
  try {
    sound??=new (window.AudioContext||window.webkitAudioContext)();
    if (sound.state==='suspended') sound.resume().catch(()=>{});
  } catch { muted=true; }
}

export function tone(freq=500,end=660,length=.08,delay=0,type='square',volume=.04) {
  if (muted||!sound) return;
  const osc=sound.createOscillator(),gain=sound.createGain(),t=sound.currentTime+delay;
  osc.type=type;
  osc.frequency.setValueAtTime(freq,t);
  osc.frequency.exponentialRampToValueAtTime(end,t+length);
  gain.gain.setValueAtTime(.0001,t);
  gain.gain.linearRampToValueAtTime(volume,t+.012);
  gain.gain.exponentialRampToValueAtTime(.0001,t+length);
  osc.connect(gain).connect(sound.destination);
  osc.start(t);
  osc.stop(t+length+.01);
}
export function chime(win=true) {
  (win?[523,659,784,1047]:[392,330,262]).forEach((v,i)=>tone(v,v,.22,i*.1,'triangle',.13));
}

new ResizeObserver(()=>{
  if(!canvas.clientWidth) return;
  canvas.width=Math.min(620,Math.round(canvas.clientWidth*.64));
  canvas.height=Math.round(canvas.width*canvas.clientHeight/canvas.clientWidth);
}).observe(canvas);
function rect(x,y,w,h,color) {
  ctx.fillStyle=color;
  ctx.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h));
}
function frame(time) {
  requestAnimationFrame(frame);
  if (document.body.dataset.game==='care'||time-last<28) return;
  const dt=Math.min(50,time-last)/1000;
  last=time;
  const w=canvas.width,h=canvas.height;
  ctx.clearRect(0,0,w,h);
  if (!lowMotion) for(let i=1;i<21;i++) {
    const x=w*((i*.617 + time/62000)%1);
    const y=h*(.95-((time/(6100+200*i)+i*.089)%1)*.78);
    ctx.globalAlpha=.65+.35*Math.sin(time/325+i*33);
    rect(x,y,1+(i%2),1+(i%2),'#ffffbf');
  }
  ctx.globalAlpha=1;
  for (const b of projectiles) {
    const p=Math.min(1,(time-b.start)/b.duration);
    if(p<0) continue;
    const d=b.side?-1:1;
    const y=h*(.61-.12*Math.sin(p*Math.PI)+(b.miss?-.27*p:0));
    const x=w*(pos(b.side)+d*(.11+.38*p));
    if (b.fx) {
      renderMove(ctx,b.fx,p,b.hit?w*pos(b.side):w*(pos(b.side)+d*.09),b.hit?w*pos(b.side):w*pos(1-b.side),b.hit?h*.59:y,d,false,b.hit,h/76);
      continue;
    }
    const r=h*.077;
    if(b.fast) {
      for(let j=-1;j<=1;j++) {
        const len=w*(.086-Math.abs(j)*.03);
        rect(x-(d===1?len:0),y+j*r*.47,len,2,b.palette[2]);
        rect(x-(d===1?len:0),y+j*r*.47+2,len*.7,2,b.palette[0]);
      }
      continue;
    }
    if(b.shield){
      ctx.beginPath();ctx.strokeStyle='#bdfeff';ctx.lineWidth=4;
      ctx.arc(w*(pos(b.side)+d*.055),h*.61,h*.21,b.side?2.1:-1.04,b.side?4.18:1.04);
      ctx.stroke();
      continue;
    }
    for(let i=0;i<6;i++) {
      const l=r*(1-i/7);
      rect(x-d*r*i*.55-l*.5,y-l*.48+Math.sin(i*2+p*20)*l*.34,l,l,b.palette[i%2]);
    }
    for(let i=0;i<3;i++) {
      const n=r*(1-i*.29);
      rect(x-n,y-n*.56,n*2,n*1.12,b.palette[i]);
      rect(x-n*.56,y-n,n*1.12,n*2,b.palette[i]);
    }
  }
  projectiles=projectiles.filter(p=>time<p.start+p.duration);
  for (let i=sparks.length-1;i>=0;i--) {
    const p=sparks[i];
    p.x+=p.vx*dt; p.y+=p.vy*dt; p.vy+=620*dt; p.life-=dt;
    if(p.life<=0) {sparks.splice(i,1);continue;}
    rect(p.x,p.y,p.size,p.size,p.color);
  }
}
requestAnimationFrame(frame);

export function burst(i,id,celebrate=false) {
  const w=canvas.width,h=canvas.height;
  for (let j=0;j<(lowMotion?4:celebrate?56:24);j++){
    const angle=Math.random()*Math.PI*2,speed=h*(.26+Math.random()*.77);
    sparks.push({x:w*pos(i),y:h*(celebrate?.47:.58),vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed-h*(celebrate?.95:.33),
      life:.21+Math.random()*(celebrate?.76:.34),color:palettes[id][j%3],size:1+Math.random()*3});
  }
}
export function floating(i,text,color,ms=820){
  const el=document.createElement('span');
  el.className='float';el.textContent=text;el.style.color=color;
  targets[i].append(el);
  const a=el.animate([{transform:'translateY(10%) scale(.75)'},{transform:'translateY(-24%) scale(1.1)',offset:.28},{transform:'translateY(-48%)',opacity:1,offset:.78},{transform:'translateY(-80%)',opacity:0}],{duration:ms,fill:'forwards'});
  a.finished.then(()=>el.remove());
}
export function windup(turn,speed) {
  targets.forEach((el,i)=>{
    const move=turn.moves[i],d=i?-1:1;
    const kind=turn.after[i].id;
    const fx=move===3?specialFX[kind]:null;
    if(fx) signature(tone,fx,false,speed);
    else if(move===2) signature(tone,'guard',false,speed);
    else if(move===1) tone(60,195,.41/speed,.04,'sawtooth',.045);
    else tone(1050,280,.13/speed,.16,'triangle',.13);
    if(!lowMotion) {
      el.animate(motion(fx||['quick','heavy','guard'][move],d),{easing:'ease-in-out',duration:(move===0?590:920)/speed});
    }
    if (move===3) burst(i,turn.after[i].id);
    const launch=[345,255,45,80][move];
    projectiles.push({side:i,miss:turn.miss[i],fx,fast:move===0,shield:move===2,palette:palettes[kind],
      start:performance.now()+launch/speed,duration:(590-launch)/speed});
  });
}
export function impact(turn,speed) {
  const big=turn.dmg.some(n=>n>=30);
  if(turn.dmg.some(Boolean)){
    tone(big?195:130,38,.22/speed,0,'sawtooth',.08);
    tone(73,40,.28/speed,0,'triangle',.15);
  } else tone(420,220,.18);
  targets.forEach((el,i)=>{
    const lost=turn.dmg[1-i];
    if(turn.specials[1-i]) {
      const fx=specialFX[turn.after[1-i].id];
      signature(tone,fx,true,speed);
      projectiles.push({side:i,fx,hit:true,start:performance.now(),duration:670/speed});
    }
    if (lost) {
      burst(i,turn.after[1-i].id);
      const d=i?1:-1;
      if(!lowMotion) el.animate([{filter:'brightness(3)'},{transform:'translate('+d*14+'%,-7%)',filter:'brightness(1.7)',offset:.3},{transform:'translate(0)',filter:'brightness(1)'}],{duration:375/speed});
      floating(i,'−'+lost,lost>=30?'#ffde52':'#fff6e5',790/speed);
    } else if (turn.miss[i]) floating(i,'失手','#ffb7bc',790/speed);
    else if (turn.moves[i]===2) floating(i,turn.dmg[i]?'反擊':'格擋','#99f3ff',790/speed);
    else if (turn.specials[i]) floating(i,species[turn.after[i].id].move,'#ffec7c',790/speed);
  });
}
