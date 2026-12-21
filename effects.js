import {battleLoop} from './music.js';
import {species} from './engine.js?v=2';
import {signature,renderMove,motion} from './moves.js?v=2.1';
const specialFX=['flame','frost','stone','bolt'];
const canvas = document.getElementById('bursts');
const ctx = canvas.getContext('2d');
const lowMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const targets=['left','right'].map(id=>document.getElementById(id));
const sparks=[];
let sound, muted=true;
let projectiles=[];
let last=0;
export const stacked=matchMedia('(orientation: portrait) and (max-width: 840px)');
// Measure the anchors in stage space. CSS moves the two fighters when the
// phone turns. offset* deliberately excludes the transient lunge animations.
const anchors=[];
const screens=document.querySelectorAll('.quickShell i');
let glass;
const palettes = [['#ff424b','#ffb107','#fff680'],['#54a5fc','#67f7ff','#edffff'],['#4edf81','#a9f154','#ffff96'],['#aa56ff','#ee7eff','#fff450']];

let fighting=false,loop,track;
export function battleMusic(on){
  fighting=on;
  if(on && !muted && !track){
    loop??=battleLoop(sound);
    const source=sound.createBufferSource(),volume=sound.createGain();
    source.buffer=loop;
    source.loop=true;
    source.connect(volume).connect(sound.destination);
    volume.gain.value=0;
    source.start();
    track={source,volume};
  }
  if(!track)return;
  const {source,volume}=track;
  const now=sound.currentTime;
  volume.gain.setTargetAtTime(on && !muted ? .25 : 0,now,on ? .012 : .045);
  if(!on){
    source.stop(now+.24);
    track=null;
  }
}

export function audio(enable) {
  muted=!enable;
  if (!enable) {battleMusic(fighting);return;}
  try {
    sound??=new (window.AudioContext||window.webkitAudioContext)();
    if (sound.state==='suspended') sound.resume().catch(()=>{});
  } catch { muted=true; }
  if(fighting)battleMusic(true);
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

const resize=new ResizeObserver(()=>{
  if(!canvas.clientWidth) return;
  canvas.width=Math.min(620,Math.round(canvas.clientWidth*.64));
  canvas.height=Math.round(canvas.width*canvas.clientHeight/canvas.clientWidth);
  const k=canvas.width/canvas.clientWidth;
  // The visible LCD is the content box inside each padded bezel.
  const stage=canvas.getBoundingClientRect();
  glass=new Path2D();
  targets.forEach((el,i)=>{
    const screen=screens[i],box=screen.getBoundingClientRect();
    const pad=parseFloat(getComputedStyle(screen).paddingTop);
    const pane=new Path2D();
    pane.roundRect((box.left-stage.left+pad)*k,(box.top-stage.top+pad)*k,
      (box.width-2*pad)*k,(box.height-2*pad)*k,
      parseFloat(getComputedStyle(screen,'::before').borderRadius)*k);
    glass.addPath(pane);
    anchors[i]={pane,x:el.offsetLeft*k,y:(el.offsetTop+el.offsetHeight*.5)*k,size:el.offsetWidth*k};
  });
  sparks.length=0;
});
[canvas,...targets,...screens].forEach(el=>resize.observe(el));
function rect(x,y,w,h,color) {
  ctx.fillStyle=color;
  ctx.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h));
}
function frame(time) {
  requestAnimationFrame(frame);
  if (document.body.dataset.game==='care'||!anchors.length||time-last<28) return;
  const dt=Math.min(50,time-last)/1000;
  last=time;
  const w=canvas.width,h=canvas.height;
  ctx.clearRect(0,0,w,h);
  ctx.save();
  ctx.clip(glass);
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
    const src=anchors[b.side],dest=anchors[1-b.side];
    const dx=dest.x-src.x,dy=dest.y-src.y,dist=Math.hypot(dx,dy);
    const size=src.size;
    if (b.hit) {
      renderMove(ctx,b.fx,p,src.x,src.x,src.y,b.side?-1:1,false,true,size/36);
      continue;
    }
    if(!b.shield && p>.45 && p<.55)continue;
    ctx.save();
    // Hide the handoff inside the connector, including long projectile tails.
    if (!b.shield) ctx.clip(p<.5?src.pane:dest.pane);
    ctx.translate(src.x,src.y);
    ctx.rotate(Math.atan2(dy,dx));
    const start=size*.32;
    const x=start+(dist-start)*p;
    const y=-size*(.32*Math.sin(p*Math.PI)+(b.miss?.89*p:0));
    const r=size*.18;
    if(b.fx){
      renderMove(ctx,b.fx,p,start,dist,y,1,false,false,size/42);
    } else if(b.shield){
      ctx.beginPath();ctx.strokeStyle='#bdfeff';ctx.lineWidth=4;
      ctx.arc(0,0,size*.56,-1.05,1.05);
      ctx.stroke();
    } else if(b.fast) {
      for(let j=-1;j<=1;j++) {
        const len=size*(.6-Math.abs(j)*.21);
        rect(x-len,y+j*r*.47,len,2,b.palette[2]);
        rect(x-len,y+j*r*.47+2,len*.7,2,b.palette[0]);
      }
    } else {
      for(let i=0;i<6;i++) {
        const l=r*(1-i/7);
        rect(x-r*i*.55-l*.5,y-l*.48+Math.sin(i*2+p*20)*l*.34,l,l,b.palette[i%2]);
      }
      for(let i=0;i<3;i++) {
        const n=r*(1-i*.29);
        rect(x-n,y-n*.56,n*2,n*1.12,b.palette[i]);
        rect(x-n*.56,y-n,n*1.12,n*2,b.palette[i]);
      }
    }
    ctx.restore();
  }
  projectiles=projectiles.filter(p=>time<p.start+p.duration);
  for (let i=sparks.length-1;i>=0;i--) {
    const p=sparks[i];
    p.x+=p.vx*dt; p.y+=p.vy*dt; p.vy+=620*dt; p.life-=dt;
    if(p.life<=0) {sparks.splice(i,1);continue;}
    rect(p.x,p.y,p.size,p.size,p.color);
  }
  ctx.restore();
}
requestAnimationFrame(frame);

export function burst(i,id,celebrate=false) {
  if(!anchors[i])return;
  const {x,y,size}=anchors[i],h=size*2.6;
  for (let j=0;j<(lowMotion?4:celebrate?56:24);j++){
    const angle=Math.random()*Math.PI*2,speed=h*(.26+Math.random()*.77);
    sparks.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed-h*(celebrate?.95:.33),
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
    // In portrait the rival is rotated, so both lunge up in local coordinates.
    const move=turn.moves[i],d=stacked.matches||i?-1:1;
    const kind=turn.after[i].id;
    const fx=move===3?specialFX[kind]:null;
    if(fx) signature(tone,fx,false,speed);
    else if(move===2) signature(tone,'guard',false,speed);
    else if(move===1) tone(60,195,.41/speed,.04,'sawtooth',.045);
    else tone(1050,280,.13/speed,.16,'triangle',.13);
    if(!lowMotion) {
      el.animate(motion(fx||['quick','heavy','guard'][move],d,stacked.matches),{easing:'ease-in-out',duration:(move===0?590:920)/speed});
    }
    if (move===3) burst(i,turn.after[i].id);
    const launch=[150,115,45,80][move];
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
      const recoil=stacked.matches?'translate(0,9%)':'translate('+d*14+'%,-7%)';
      if(!lowMotion) el.animate([{filter:'brightness(3)'},{transform:recoil,filter:'brightness(1.7)',offset:.3},{transform:'translate(0)',filter:'brightness(1)'}],{duration:375/speed});
      floating(i,'−'+lost,lost>=30?'#ffde52':'#fff6e5',790/speed);
    } else if (turn.miss[i]) floating(i,'失手','#ffb7bc',790/speed);
    else if (turn.moves[i]===2) floating(i,turn.dmg[i]?'反擊':'格擋','#99f3ff',790/speed);
    else if (turn.specials[i]) floating(i,species[turn.after[i].id].move,'#ffec7c',790/speed);
  });
}
