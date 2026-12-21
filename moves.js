// Each pattern has a travel phase and a separate impact. Coordinates are in LCD dots.
const colors={
  flame:['#cb262b','#ff7820','#ffe75b'],wisp:['#bb2367','#ff3c82','#ffeb72'],
  frost:['#2477ee','#66dcff','#f5ffff'],wave:['#3146d8','#39bbff','#dafff3'],
  stone:['#462833','#a47648','#ffdd70'],leaf:['#296333','#8ae544','#edff98'],
  bolt:['#8b32dd','#ffd839','#fffed5'],meteor:['#813de3','#f09aff','#ffefce'],
  spore:['#406516','#d4ef4a','#fffdda'],star:['#eb6d2a','#ffcd38','#fffcc6'],
  claw:['#5f528e','#f8caa6','#fffbec'],guard:['#207ec4','#40d7fd','#e8ffff'],
};
const pi=Math.PI;
export function renderMove(c,fx,t,start,end,y,dir,lcd,impact,s) {
  const palette=lcd?['#1e3122','#536838','#223722']:colors[fx]||colors.star;
  const x=impact?end:start+(end-start)*t;
  const a=impact?t*2*pi:0;
  const limit=impact?Math.sin(pi*t):1;
  c.save(); c.translate(Math.round(x),Math.round(y));c.scale(dir*s,s);
  const box=(x,y,w,h,i=0)=>{
    c.fillStyle=palette[i];c.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h));
  };
  const line=(ax,ay,bx,by,w=1,color=0)=>{
    const n=Math.max(1,Math.ceil(Math.hypot(bx-ax,by-ay)));
    for(let j=0;j<=n;j++)box(ax+(bx-ax)*j/n,ay+(by-ay)*j/n,w,w,color);
  };
  const orb=(x,y,r)=>{
    for(let k=0;k<3;k++){
      const v=r*(1-.31*k);
      box(x-v,y-v*.52,v*2,v*1.04,k);box(x-v*.52,y-v,v*1.04,v*2,k);
    }
  };
  const star=(x,y,r)=>{
    box(x-r,y-1,r*2,3,1);box(x-1,y-r,3,r*2,1);
    box(x-2,y-2,5,5,2);
  };
  const rain=impact?14:5;
  switch(fx) {
    case 'flame': {
      for(let j=0;j<rain;j++) {
        const angle=j*2.4;
        const dx=impact?Math.cos(angle)*t*23:-j*5;
        const dy=impact?Math.sin(angle)*t*21:Math.sin(t*12+j)*3;
        const r=(impact?9-j*.22:7-j*.6)*limit;
        for(let u=0;u<r*2;u+=2)box(dx-u,dy-r+u*.45,3,2*r-u*.9,j%2);
        orb(dx,dy,r*.85);
      }
      break;
    }
    case 'frost': {
      for(let i=-2;i<=2;i++){
        const h=impact?(28+9*Math.cos(i))*Math.max(0,Math.sin(pi*(t*1.12-Math.abs(i)*.1))):13;
        if(!h) continue;
        const dx=impact?i*8:-Math.abs(i)*6,dy=impact?21:i*4;
        for(let j=0;j<h;j++) {
          const w=(1-j/h)*4;
          if(impact){
            box(dx-w,dy-j,w*2+1,1,0);box(dx-w,dy-j,w,1,2);
          }else{
            box(dx+j-10,dy-w,1,w*2,0);box(dx+j-10,dy-w,1,w,2);
          }
        }
      }
      break;
    }
    case 'bolt': {
      const pulse=Math.floor(t*11);
      for(let i=0;i<(impact?3:1);i++){
        let px=(i-1)*13,py=-29;
        for(let j=1;j<=9;j++){
          const rx=(i-1)*13+Math.sin(27*j+31*pulse+i)*7,ry=-29+j*5;
          const q=impact?[px,py,rx,ry]:[py,px+12,ry,rx+12];
          line(...q,4,0);line(...q,2,1);line(...q,1,2);px=rx;py=ry;
        }
      }
      if(impact)star(0,0,11*limit);
      break;
    }
    case 'stone': {
      if(impact) {
        for(let j=0;j<6;j++){
          const x=(j-2.5)*8;
          box(x,19-15*limit*(j%2+1),7,16*limit*(j%2+1),0);
          box(x,19-15*limit*(j%2+1),7,3,2);
        }
        for(let i=0;i<14;i++)box(Math.cos(i*2)*27*t,16-Math.sin(t*pi)*(21+i*1.63),4,5,i%2);
      }else{
        orb(-7,3,9);box(-14,-6,15,11,1);box(-8,-6,8,6,2);
        box(-26,8,7,4);box(-20,-8,3,4);
      }
      break;
    }
    case 'wave': {
      for(let j=0;j<32;j++) {
        const h=(13+7*Math.sin(t*9+j*.22)+3*Math.cos(t*8-j*.49))*limit;
        const x=(impact?j*1.4-20:1-j);
        box(x,8-h,2,h,0);box(x,6-h,2,h*.7,1);box(x,5-h,2,3,2);
      }
      for(let i=0;i<8;i++)orb(Math.sin(i*4)*23*(impact?t:1),-10-Math.cos(i)*8*limit,1+i%3);
      break;
    }
    case 'meteor': {
      for(let j=0;j<(impact?8:3);j++){
        const p=(t*1.4+j*.38)%1;
        const dx=impact?Math.sin(j*4)*18:-j*6,dy=impact?p*52-32:Math.sin(j*6+t*12)*7;
        line(dx-10,dy-14,dx,dy,2,0);
        star(dx,dy,4+j%3);
      }
      break;
    }
    case 'spore':
      for(let i=0;i<(impact?26:8);i++){
        const r=impact?t*(11+i*.67):5+i*.6;
        const u=i*2.4+t*4;
        orb(Math.cos(u)*r,Math.sin(u)*r-5*t,1+i%4);
      }
      break;
    case 'wisp':
      for(let i=0;i<3;i++){
        const u=t*6+i*2*pi/3,r=impact?(1-t)*23:9;
        const dx=Math.sin(u)*r,dy=Math.cos(u)*r;
        orb(dx,dy,5);line(dx-7,dy-8,dx,dy,2,1);
      }
      if(impact)star(0,0,11*t);
      break;
    case 'leaf':
      for(let i=0;i<9;i++){
        const u=t*10+i*.69;
        const dx=Math.sin(u)*(impact?18:10),dy=(i-4)*4;
        line(dx-3,dy+2,dx+2,dy-2,3,0);line(dx-2,dy+2,dx+2,dy-1,2,1);
      }
      break;
    case 'claw':
      for(let j=-1;j<2;j++){
        line(j*6-12,12,j*6+12,-12,3,0);
        line(j*6-11,12,j*6+12,-11,2,2);
      }
      break;
    case 'guard':
      for(let j=-17;j<17;j++){
        const x=6*Math.cos(j*.08);
        box(x,j,5,1,0);box(x,j,2,1,2);
      }
      break;
    default:
      star(0,0,9*limit);
      for(let i=0;i<5;i++)star(Math.sin(a+i*1.26)*15,Math.cos(a+i*1.26)*12,3*limit);
  }
  c.restore();
}

// Frequency sweeps and rhythm are deliberately different even on a mono phone speaker.
const motifs={
  star:['triangle',523,784,1047,1319],leaf:['sine',730,920,650,1080,780],
  claw:['sawtooth',540,180,475,142],spore:['sine',412,615,520,808,725,980],
  stone:['square',120,83,68,145,54],wisp:['triangle',780,290,980,450,1160,610],
  flame:['sawtooth',135,192,285,226,148,87],wave:['sine',235,395,604,832,525,335,140],
  frost:['triangle',1047,1568,1320,2093,2637],meteor:['square',1320,988,784,659,494,330],
  bolt:['sawtooth',1660,173,1430,146,1140,98],guard:['triangle',494,740,988],
};
export function signature(tone,fx,impact=false,pace=1) {
  const [wave,...notes]=motifs[fx]||motifs.star;
  const gain=wave==='sawtooth'?.032:wave==='square'?.042:.085;
  notes.forEach((n,i)=>{
    const shift=impact?.65:1;
    tone(n*shift,(notes[i+1]||n*.72)*shift,.104/pace,i*.065/pace,wave,gain);
  });
  if(impact)tone(fx==='frost'?1230:152,fx==='frost'?740:36,.23/pace,0,'triangle',.11);
}
export function motion(fx,dir,vertical=false) {
  const paths={
    flame:[[-15,-2],[12,-7],[9,-4]],frost:[[-15,1],[44,-15],[18,0]],
    bolt:[[0,-25],[17,-28],[6,-6]],stone:[[0,-22],[8,-32],[5,3]],
    quick:[[-6,0],[53,-4],[18,-1]],heavy:[[-20,0],[25,-17],[31,0]],guard:[[-10,0],[-5,-4],[-3,0]]
  };
  return [[0,0],...(paths[fx]||paths.quick),[0,0]].map(([x,y])=>{
    const dx=vertical?-y*.65:x,dy=vertical?dir*x*.45:y;
    return {transform:'translate('+dir*dx+'%,'+dy+'%)'};
  });
}
