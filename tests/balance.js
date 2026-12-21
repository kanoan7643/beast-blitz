import {simulate,species} from '../engine.js';

export function sample(a,b,count) {
  let wins=0,draws=0,rounds=0;
  const rates = [0,0,0,0];
  for(let i=0; i<count; i++) {
    const id=i%4;
    const match=simulate([{id,lv:a},{id:Math.floor(i/4)%4,lv:b}],i+1);
    if(match.winner===0) { wins++; rates[id]++; }
    if(match.winner===-1) draws++;
    rounds+=match.rounds.length;
  }
  return {a,b,count,wins,draws,losses:count-wins-draws,avgRounds:rounds/count,bySpecies:rates.map((n,i)=>[species[i].name,n*400/count])};
}
if (process.argv[1]?.endsWith('balance.js')) {
  for (const [a,b] of [[1,1],[1,10],[10,1]]) console.log(sample(a,b,32000));
}
