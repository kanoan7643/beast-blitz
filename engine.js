// The simulation has no browser state or wall clock. Both peers replay the same seed.
export const species = [
  {name:'焰角龍', element:'fire',   color:'#ff8569', move:'爆炎彈', skill:'造成 41 點傷害',      role:'重擊', weights:[32,44,24]},
  {name:'霜牙狼', element:'ice',    color:'#72dfff', move:'冰晶刺', skill:'造成 35 點傷害，回復 1 格能量', role:'快攻', weights:[44,28,28]},
  {name:'森岩怪', element:'leaf',   color:'#a0ed71', move:'森之拳', skill:'造成 29 點傷害，回復 9 HP',  role:'格擋', weights:[31,31,38]},
  {name:'雷翼蝠', element:'bolt',   color:'#dba0ff', move:'雷鳴擊', skill:'造成 37 點傷害，削減對方 1 格能量',role:'干擾', weights:[36,35,29]},
];
export const LIMIT = 8, MAX_LEVEL = 10, STEP = 30, CAP = (MAX_LEVEL-1)*STEP;
export const types={
  fire:{name:'火',beats:'leaf',color:'#ff875b'},
  leaf:{name:'草',beats:'bolt',color:'#abe872'},
  bolt:{name:'雷',beats:'ice',color:'#ffda5a'},
  ice:{name:'冰',beats:'fire',color:'#82e3ff'},
  normal:{name:'無',beats:null,color:'#cdc4e6'}
};
export const advantage=(a,b)=>types[a].beats===b?1:types[b].beats===a?-1:0;
export const adjust=(damage,edge)=>Math.round(damage*(edge>0?1.2:edge<0?.9:1));
export const MISS = [0.08,0.20,0,0.12];
export const actions = ['快攻','重擊','格擋','必殺'];
export const level = xp => Math.min(MAX_LEVEL, Math.floor(xp / STEP)+1);
export const form = lv => lv >= 6 ? 2 : lv >= 3 ? 1 : 0;
export const maxHP = lv => 100 + Math.round((lv-1)*1.5);
export const reward = outcome => outcome === 'win' ? [18,2] : outcome === 'draw' ? [15,1] : [12,1];
export const isFighter = f => !!f && Number.isInteger(f.id) && !!species[f.id] &&
  Number.isInteger(f.lv) && f.lv >= 1 && f.lv <= MAX_LEVEL;

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// Simultaneous decisions. Only information from previous rounds can affect the AI.
function decide(me, rival, random) {
  if (me.power === 3) return 3;
  const w = species[me.id].weights.slice();
  if (rival.power === 3) w[2] += 55;
  if (rival.last === rival.before && rival.last >= 0 && rival.last < 3) {
    w[(rival.last+2)%3] += 44;
  }
  if (rival.hp <= 23) w[0] += 20;
  if (me.hp < rival.hp - 25) w[1] += 18;
  if (me.last === 2) w[2] *= .55;
  const roll = random() * (w[0]+w[1]+w[2]);
  return roll < w[0] ? 0 : roll < w[0]+w[1] ? 1 : 2;
}

// Calculate from a snapshot, so neither side has first-strike advantage.
function hit(attacker, a, b, missed, otherMissed) {
  if (missed) return 0;
  const boost = form(attacker.lv);
  if (a === 3) return b === 2 ? 6 : [41,35,29,37][attacker.id]+boost;
  if (b === 3 && !otherMissed) return 0;
  if (a === 2) return b === 0 && !otherMissed ? 25+boost : 0;
  if (otherMissed) return (a === 0 ? 23 : 29)+boost;
  if (a === b) return (a === 0 ? 11 : 15)+boost;
  if (a === 0 && b === 1) return 23+boost;
  if (a === 1 && b === 2) return 29+boost;
  return 0;
}

export function exchange(pair, moves, miss) {
  const edges=pair.map((f,i)=>advantage(species[f.id].element,species[pair[1-i].id].element));
  const dmg = pair.map((f,i)=>{
    const amount=hit(f,moves[i],moves[1-i],miss[i],miss[1-i]);
    return moves[i]===3&&moves[1-i]===2?amount:adjust(amount,edges[i]);
  });
  const specials = moves.map((m,i)=>m === 3 && !miss[i] && moves[1-i] !== 2);
  const after = pair.map((f,i)=>{
    const heal = specials[i] && f.id === 2 ? 9 : 0;
    const hp = Math.min(maxHP(f.lv), Math.max(0,f.hp + heal - dmg[1-i]));
    const gain = moves[i] === 3 ? Number(specials[i] && f.id === 1) :
      f.power + 1 + Number(dmg[1-i] > dmg[i]);
    const drained = specials[1-i] && pair[1-i].id === 3;
    return {...f, hp, power:Math.max(0,Math.min(3,gain)-Number(drained)), last:moves[i], before:f.last};
  });
  return {moves,miss,dmg,after,specials,edges};
}

export function simulate(fighters, seed) {
  if (fighters.length !== 2 || !fighters.every(isFighter)) throw new Error('Invalid fighters');
  const random = rng(seed);
  let pair = fighters.map(({id,lv})=>({id,lv,hp:maxHP(lv),power:0,last:-1,before:-2}));
  const start = pair;
  const rounds = [];
  for (let i=0; i<LIMIT; i++) {
    const moves = pair.map((p,j)=>decide(p,pair[1-j],random));
    const turn = exchange(pair,moves,moves.map(m=>random()<MISS[m]));
    rounds.push(turn);
    pair = turn.after;
    if (pair.some(p=>p.hp===0)) break;
  }
  const winner = pair[0].hp === pair[1].hp ? -1 : pair[0].hp > pair[1].hp ? 0 : 1;
  return {start,rounds,winner};
}

export function blankSave() {
  return {selected:0,fruit:3,xp:[0,0,0,0],wins:0,total:0,lcd:false,sound:true};
}
export function readSave(data) {
  const save = blankSave();
  if (!data || typeof data !== 'object') return save;
  const ok = (n,max=1e7)=>Number.isSafeInteger(n) && n>=0 && n<=max;
  if (ok(data.selected,3)) save.selected = data.selected;
  for (const k of ['fruit','wins','total']) if (ok(data[k])) save[k]=data[k];
  for (const k of ['sound','lcd']) if (typeof data[k]==='boolean') save[k]=data[k];
  if (Array.isArray(data.xp)) save.xp=save.xp.map((_,i)=>ok(data.xp[i],CAP) ? data.xp[i] : 0);
  return save;
}
export function grow(save,id,outcome) {
  const feeding = outcome === 'feed';
  if (feeding && (!save.fruit || save.xp[id] >= CAP)) return null;
  const [gain,fruits] = feeding ? [10,-1] : reward(outcome);
  const old = save.xp[id];
  save.xp[id] = Math.min(CAP,old+gain);
  save.fruit += fruits;
  if (!feeding) { save.total++; if (outcome === 'win') save.wins++; }
  const lv = level(save.xp[id]);
  return {lv,gain:save.xp[id]-old,fruits,up:lv>level(old),evolved:form(lv)>form(level(old))};
}
