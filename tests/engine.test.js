import test from 'node:test';
import assert from 'node:assert/strict';
import {readSave,blankSave,grow,level,form,CAP,maxHP,exchange,simulate,MAX_LEVEL,LIMIT,isFighter} from '../engine.js';
import {sample} from './balance.js';

// Use the same species for baseline numbers. Cross-element cases run separately.
const pair = [{id:0,lv:1,hp:100,power:0},{id:0,lv:1,hp:100,power:0}];
test('快攻 > 重擊 > 格擋 > 快攻，失手改變結果',()=>{
  for(const [a,b] of [[0,1],[1,2],[2,0]]) {
    const t=exchange(pair,[a,b],[false,false]);
    assert(t.dmg[0]>0 && !t.dmg[1]);
    assert.equal(t.after[1].power,2);
    assert.equal(t.after[0].power,1);
  }
  assert.deepEqual(exchange(pair,[0,1],[true,false]).dmg,[0,29]);
  assert.deepEqual(exchange(pair,[1,0],[true,true]).dmg,[0,0]);
  assert.deepEqual(exchange(pair,[2,2],[false,false]).dmg,[0,0]);
  assert.deepEqual(exchange(pair,[0,0],[false,false]).dmg,[11,11]);
});
test('必殺技、格擋、能量和治療',()=>{
  const vs=(id,m=0,miss=false)=>exchange([{...pair[0],id,power:3,hp:75},pair[1]],[3,m],[miss,false]);
  assert.equal(vs(0).dmg[0],41);
  assert.equal(vs(1).after[0].power,1);
  assert.equal(vs(2).after[0].hp,84);
  assert.equal(vs(3).after[1].power,1);
  assert.equal(vs(2,2).after[0].hp,75);
  assert.equal(vs(0,2).dmg[0],6);
  assert.deepEqual(vs(0,1,true).dmg,[0,29]);
});
test('養成、滿等上限與資料恢復',()=>{
  const save=blankSave();
  for(let i=0;i<3;i++)grow(save,0,'feed');
  assert.equal(level(save.xp[0]),2);
  assert.equal(grow(save,0,'feed'),null);
  grow(save,0,'win');
  assert(grow(save,0,'loss').evolved);
  assert.equal(form(level(save.xp[0])),1);
  for(let n=0;n<20;n++)grow(save,0,'win');
  assert.equal(save.xp[0],CAP);assert.equal(form(level(CAP)),2);
  assert.equal(level(CAP),MAX_LEVEL);
  assert.equal(grow(save,0,'feed'),null);
  assert.deepEqual(save.xp.slice(1),[0,0,0]);
  assert.deepEqual(readSave(save),save);
  assert.deepEqual(readSave({xp:[-1,0.1,Infinity],fruit:'99',selected:9}),blankSave());
  assert(!isFighter({id:1,lv:999}));
  assert(!isFighter({id:4,lv:1}));
});
test('每個種子都能重播，勝負一致且 HP 和能量均在有效範圍',()=>{
  for (let i=0;i<1600;i++) {
    const fighters=[{id:i%4,lv:i%10+1},{id:(i>>2)%4,lv:1}];
    const result=simulate(fighters,i);
    assert.deepEqual(simulate(fighters,i),result);
    assert(result.rounds.length<=LIMIT);
    let prev=result.start;
    for(const turn of result.rounds) {
      for(const [j,p] of turn.after.entries()) {
        assert(p.hp>=0 && p.hp<=maxHP(p.lv));
        assert(p.power>=0 && p.power<=3);
        assert.equal(turn.moves[j]===3,prev[j].power===3);
      }
      prev=turn.after;
    }
    const [a,b]=prev;
    assert.equal(result.winner,a.hp===b.hp?-1:a.hp>b.hp?0:1);
    assert(!a.hp||!b.hp||result.rounds.length===LIMIT);
  }
});
test('平衡檢查，等級優勢有限，低等怪獸仍可獲勝',()=>{
  const even=sample(1,1,32000),upset=sample(1,10,32000);
  assert(even.bySpecies.every(([,rate])=>rate>42 && rate<52));
  assert(upset.wins/upset.count>.25 && upset.wins/upset.count<.43);
});
