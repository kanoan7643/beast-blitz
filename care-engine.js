import {rng,advantage,adjust} from './engine.js?v=2';

export const CARE_KEY='beast-blitz-nursery-v1';
export const MAX_STRIKES=8;
export const kinds=[
  // Name, signature, animation, pigment, HP, force, accuracy bonus
  ['糰糰獸','彈跳星星','star','#efaa4b',0,0,0],
  ['芽角獸','飛葉旋風','leaf','#71b843',4,0,1],
  ['迅爪獸','疾風爪','claw','#de7546',0,2,2],
  ['菇甲龜','孢子爆破','spore','#db653c',9,1,1],
  ['森岩王','大地裂震','stone','#739347',8,3,0],
  ['炭尾狐','鬼火三連','wisp','#ee7e44',2,3,3],
  ['焰角龍','熔岩吐息','flame','#ee462f',2,5,1],
  ['冰潮鯨','巨浪衝擊','wave','#36b2cb',7,1,2],
  ['霜牙狼','冰牙突刺','frost','#498bd2',3,3,4],
  ['星夜梟','流星雨','meteor','#9a69ca',4,2,3],
  ['雷翼蝠','連鎖閃電','bolt','#a16ce1',1,4,3],
].map(([name,skill,fx,color,hp,force,aim],id)=>({id,name,skill,fx,color,hp,force,aim,
  element:['normal','leaf','bolt','leaf','leaf','fire','fire','ice','ice','bolt','bolt'][id]}));

export const egg=()=>({warm:0,care:'',wins:0,played:0,adult:-1});
export const newNest=()=>({version:1,current:0,pets:[egg()],lcd:true});
const count=(s,c)=>[...s].filter(x=>x===c).length;
const path=s=>Number(count(s,'T')>=2);
export const stage=p=>p.warm<3?0:p.care.length<3?1:p.adult<0?2:3;
export function identity(p){
  if(p.warm<3) return -1;
  if(p.adult>=3) return p.adult;
  return p.care.length<3?0:1+path(p.care.slice(0,3));
}
export const line=(id)=>[id>=7?'訓練':'餵食',Math.floor((id-3)/2)%2?'訓練':'餵食',id%2?'低於 50%':'至少 50%'];
export function fighter(p) {
  return {id:identity(p),food:count(p.care,'F'),train:count(p.care,'T')};
}
export function applyCare(p,action){
  const before=identity(p);
  if (before===-1) {
    if (action!=='warm') return null;
    p.warm++;
  } else if (action==='F'||action==='T') {
    if(count(p.care,action)>=8) return null;
    p.care+=action;
  } else if (['win','loss','draw'].includes(action)){
    p.played++;
    p.wins+=Number(action==='win');
  } else return null;
  // Two independent majorities and the win rate at maturity. Later fights never rewrite a form.
  if(p.adult===-1 && p.care.length>=6 && p.played>=3) {
    p.adult=3+4*path(p.care.slice(0,3))+2*path(p.care.slice(3,6))+Number(p.wins*2>=p.played);
  }
  return {before,after:identity(p),changed:before!==identity(p)};
}
export function nextEgg(nest) {
  if(nest.pets.some(p=>p.adult<0) || nest.pets.length>=999) return false;
  nest.current=nest.pets.push(egg())-1;
  return true;
}
const int=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
export function parseNest(value) {
  const bad=()=>{throw new Error('無法讀取，請選擇怪獸對打機的養育存檔。')};
  const n=typeof value==='string'?JSON.parse(value):value;
  if(!n||n.version!==1||!Array.isArray(n.pets)||!int(n.pets.length,1,999)||
    !int(n.current,0,n.pets.length-1)||typeof n.lcd!=='boolean') bad();
  const pets=n.pets.map((p,i)=>{
    if(!p||!int(p.warm,0,3)||typeof p.care!=='string'||!/^[FT]{0,16}$/.test(p.care)||
      count(p.care,'F')>8||count(p.care,'T')>8||!int(p.played,0,1e8)||!int(p.wins,0,p.played)||
      (p.warm<3&&(p.care||p.played))) bad();
    const grown=p.care.length>=6&&p.played>=3;
    if(grown){
      const base=3+4*path(p.care.slice(0,3))+2*path(p.care.slice(3,6));
      if(!int(p.adult,base,base+1)) bad();
    } else if(p.adult!==-1 || i!==n.pets.length-1) bad();
    const {warm,care,played,wins,adult}=p;
    return {warm,care,played,wins,adult};
  });
  return {version:1,current:n.current,lcd:n.lcd,pets};
}
export const careProtocol={
  prefix:'beast-blitz-care1-',
  valid:f=>!!f&&int(f.id,0,kinds.length-1)&&int(f.food,0,8)&&int(f.train,0,8),
  copy:({id,food,train})=>({id,food,train})
};
export const health=f=>100+kinds[f.id].hp+2*f.food;
export function duel(fighters,seed) {
  if(fighters.length!==2||!fighters.every(careProtocol.valid)) throw new Error('Invalid fighters');
  const random=rng(seed);
  const hp=fighters.map(health),start=hp.slice();
  const strikes=[];
  const first=Number(random()<.5);
  for(let n=0;n<MAX_STRIKES;n++){
    const from=(first+n)%2,to=1-from,f=fighters[from],k=kinds[f.id];
    const special=n>=2;
    const miss=random()<(special?.16:.12)-k.aim/100;
    const critical=!miss&&random()<.12;
    const base=special?35:27;
    const strength=base+Math.floor(random()*38)+k.force+Math.round(f.train*.8)+(critical?12:0);
    const edge=advantage(k.element,kinds[fighters[to].id].element);
    const damage=miss?0:Math.min(hp[to],90,adjust(strength,edge));
    hp[to]-=damage;
    strikes.push({from,special,miss,critical,damage,edge,hp:hp.slice()});
    if(hp[to]===0) break;
  }
  return {start,strikes,winner:hp[0]===hp[1]?-1:Number(hp[1]>hp[0])};
}
