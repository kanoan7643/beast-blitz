import test from 'node:test';
import assert from 'node:assert/strict';
import {species,types,adjust,advantage,exchange} from '../engine.js';
import {CARE_KEY,identity,applyCare,newNest,parseNest,nextEgg,kinds,duel,MAX_STRIKES} from '../care-engine.js';
import {openSave} from '../care-save.js';
import {check} from './types.js';
import {signature,renderMove} from '../moves.js';

test('餵食、訓練及勝率實際影響進化，八種完全體可達，後續戰績不改寫型態',()=>{
  const nest=newNest();
  for(const first of ['FFT','TFT'])for(const next of ['FTF','TTF'])for(const outcome of ['loss','win']){
    const p=nest.pets[nest.current];
    assert.equal(identity(p),-1);
    assert.equal(applyCare(p,'win'),null);
    assert(!nextEgg(nest));
    for(let j=0;j<3;j++)applyCare(p,'warm');
    assert.equal(identity(p),0);
    for(const a of first)applyCare(p,a);
    assert.equal(identity(p),first==='FFT'?1:2);
    for(const a of next)applyCare(p,a);
    applyCare(p,'win');applyCare(p,'loss');
    assert(p.adult===-1);
    applyCare(p,outcome);
    const expected=3+(first==='FFT'?0:4)+(next==='FTF'?0:2)+(outcome==='win'?1:0);
    assert.equal(identity(p),expected);
    for(let j=0;j<10;j++)applyCare(p,outcome==='win'?'loss':'win');
    assert.equal(identity(p),expected);
    assert(nextEgg(nest));
  }
  assert.deepEqual(nest.pets.slice(0,-1).map(p=>p.adult),[3,4,5,6,7,8,9,10]);
  assert.deepEqual(parseNest(JSON.stringify(nest)),nest);
});
test('先對戰再照顧也能進化，五成勝率走同一分支，餵食和訓練各有上限',()=>{
  const p=newNest().pets[0];
  for(const a of ['warm','warm','warm','win','draw','loss','win',...'FFFFFF'])applyCare(p,a);
  assert.equal(identity(p),4);
  applyCare(p,'F');applyCare(p,'F');
  assert.equal(applyCare(p,'F'),null);
  for(let i=0;i<8;i++)applyCare(p,'T');
  assert.equal(applyCare(p,'T'),null);
});
test('保護未知的存檔版本、拒絕損壞的存檔、備份匯入前記錄及防止多分頁覆蓋',()=>{
  const mem=new Map();
  const storage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)};
  const a=openSave(storage),b=openSave(storage);
  a.change(n=>applyCare(n.pets[0],'warm'));
  assert.throws(()=>b.change(n=>n.lcd=false));
  assert.equal(openSave(storage).data.pets[0].warm,1);
  const before=mem.get(CARE_KEY);
  assert.throws(()=>a.restore({version:1,pets:[{}]}));
  assert.equal(mem.get(CARE_KEY),before);
  a.restore(newNest());assert.equal(a.backup(),before);
  mem.set(CARE_KEY,'{"version":9999}');
  const v=openSave(storage);
  assert.throws(()=>v.change(n=>n.lcd=false));
  assert.equal(mem.get(CARE_KEY),'{"version":9999}');
  assert.throws(()=>parseNest({...newNest(),current:1}));
});
test('每擊嚴格輪替，僅受擊方扣血，失手不扣血，任一方歸零立即結束',()=>{
  let total=0,miss=0;
  for (let n=1;n<=10000;n++){
    const pair=[{id:n%11,food:3,train:4},{id:(n%10)+1,food:5,train:2}];
    const match=duel(pair,n);
    assert.deepEqual(duel(pair,n),match);
    let prior=match.start,last=-1;
    for(const hit of match.strikes){
      assert.notEqual(hit.from,last);assert(prior.every(h=>h>0));
      assert.equal(hit.hp[hit.from],prior[hit.from]);
      assert.equal(hit.hp[1-hit.from],prior[1-hit.from]-hit.damage);
      assert.equal(hit.damage===0,hit.miss);
      prior=hit.hp;last=hit.from;total++;miss+=Number(hit.miss);
    }
    assert(match.strikes.length>=3 && match.strikes.length<=MAX_STRIKES);
    assert.equal(match.winner,prior[0]===prior[1]?-1:Number(prior[1]>prior[0]));
  }
  assert(total>32000&&total<54000);
  assert(miss/total>.07&&miss/total<.2);
});
test('相剋有方向性，兩種玩法都有實際優勢，仍能逆轉',()=>{
  for(const a of species) {
    assert.equal(advantage(a.element,a.element),0);
    const b=types[a.element].beats;
    assert.equal(advantage(a.element,b),1);
    assert.equal(advantage(b,a.element),-1);
    const pair=[a.element,b].map(el=>({id:species.findIndex(k=>k.element===el),lv:1,hp:100,power:0}));
    assert.deepEqual(exchange(pair,[0,0],[false,false]).dmg,[adjust(11,1),adjust(11,-1)]);
  }
  for (const fast of [true,false]){
    const results=check(fast,2000);
    for(const {w,n} of results)assert(w/n>.55 && w/n<.84);
  }
});
test('十一種專屬招式各有獨立圖案、音高與節奏',()=>{
  const sounds=new Set(),patterns=new Set();
  for(const {fx} of kinds){
    const notes=[],drawing=[];
    signature((...args)=>notes.push(args),fx);
    const c={save(){},restore(){},translate(){},scale(){},fillRect(...v){drawing.push([this.fillStyle,...v])}};
    for (const hit of [false,true]) renderMove(c,fx,.48,0,55,32,1,false,hit,1);
    assert(drawing.length>0);assert(notes.length>0);
    sounds.add(JSON.stringify(notes));patterns.add(JSON.stringify(drawing));
  }
  assert.equal(sounds.size,11);assert.equal(patterns.size,11);
});
