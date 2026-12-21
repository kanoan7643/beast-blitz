import {simulate,species,advantage} from '../engine.js';
import {duel,kinds} from '../care-engine.js';
export function check(fast,repeats){
  const sets=fast?species:kinds.slice(3);
  const rates=[];
  for(const a of sets) {
    let w=0,l=0,d=0,hits=0,n=0;
    for(const b of sets) {
      if(advantage(a.element,b.element)!==1)continue;
      const pair=[a,b].map(k=>fast?{id:species.indexOf(k),lv:4}:{id:k.id,food:4,train:4});
      for(let seed=0;seed<repeats;seed++){
        const result=(fast?simulate:duel)(pair,seed+41);
        n++;
        if(result.winner===0)w++;else if(result.winner===1)l++;else d++;
        hits+=(fast?result.rounds:result.strikes).length;
      }
    }
    rates.push({name:a.name,n,w,l,d,turns:hits/n});
  }
  return rates;
}
if(process.argv[1]?.endsWith('types.js')){
  for(const fast of [false,true]){
    const results=check(fast,2000);
    console.table(results);
    const sum=k=>results.reduce((n,r)=>n+r[k],0);
    console.log('wins/total',sum('w'),sum('n'),sum('w')/sum('n'));
  }
}
