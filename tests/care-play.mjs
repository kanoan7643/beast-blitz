import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {launch} from './browser.mjs';
import {CARE_KEY,parseNest,applyCare,identity,newNest} from '../care-engine.js';

const app=await launch();
const out=process.env.GAME_URL?'.check/nursery-live/':'.check/nursery-local/';
await mkdir(out,{recursive:true});
const shot=async(p,n)=>{await p.waitForTimeout(280);await p.screenshot({path:out+n+'.png',fullPage:true})};
const stored=async p=>parseNest(await p.evaluate(k=>localStorage.getItem(k),CARE_KEY));
async function taps(p,names){
  for(const id of names) {await p.click('#'+id);await p.waitForTimeout(245)}
}
async function grow(p){
  await taps(p,['heat','sing','knock']);
  await taps(p,['meal','drill','meal','drill','meal','drill']);
  const data=await stored(p);
  assert.equal(data.pets[0].care,'FTFTFT');assert.equal(identity(data.pets[0]),1);
}
async function compare(a,b){
  await Promise.all([a,b].map(p=>p.waitForSelector('#careAgain:visible',{timeout:42000})));
  const [left,right]=await Promise.all([a,b].map(async p=>({
    result:await p.getAttribute('#post','data-outcome'),
    count:await p.textContent('#hitCount'),hp:await p.locator('.gauge em').allTextContents()
  })));
  console.log('LCD match',left,right);
  assert.equal(left.count,right.count);
  assert.equal(left.result,({win:'loss',loss:'win',draw:'draw'})[right.result]);
  assert.deepEqual(left.hp,right.hp.reverse());
}
async function connect() {
  const [a,b]=await Promise.all([app.page(),app.page(375,667)]);
  await a.waitForSelector('#heat');await shot(a,'egg');
  await grow(a);await a.reload();await a.waitForSelector('#challenge');
  await shot(a,'middle');
  await a.tap('#challenge');await a.tap('#careOnline');await a.tap('#create');
  await a.waitForSelector('.roomCode');const code=await a.textContent('.roomCode');
  await shot(a,'qr');
  assert.match(code,/^\d{6}$/);
  await b.goto(app.url+'#care='+code);
  await b.waitForSelector('.careHint.updated, .careHint');
  await taps(b,['knock','sing','heat']);
  await b.waitForSelector('#code');
  assert.equal(await b.inputValue('#code'),code);
  await b.tap('#join');
  await Promise.all([a,b].map(p=>p.waitForSelector('.twin')));
  await b.tap('#lcd');
  await a.waitForSelector('#nursery[data-from]');
  assert(await a.isDisabled('#quickMode'));
  const first=await a.getAttribute('#nursery','data-from');
  assert.notEqual(first,await b.getAttribute('#nursery','data-from'));
  await shot(a,'turn');
  await a.waitForFunction(x=>document.querySelector('#nursery').dataset.from===x,first==='0'?'1':'0');
  await a.waitForTimeout(1820);await shot(a,'impact');
  await compare(a,b);await shot(a,'result');
  assert.equal((await stored(a)).pets[0].played,1);
  await a.tap('#careAgain');
  await b.waitForFunction(()=>document.getElementById('nextStatus').textContent.includes('朋友已準備'));
  await b.tap('#careAgain');
  // The mobile rematch reclaims the empty button row for the two screens.
  await Promise.all([a,b].map(p=>p.waitForSelector('body[data-page="fight"] #post:empty',{state:'attached'})));
  await compare(a,b);
  await b.tap('#careBack');await a.waitForSelector('#careAgain:disabled');await a.tap('#careBack');
  assert.equal((await stored(b)).pets[0].played,2);
  await a.tap('#challenge');await a.tap('#careSolo');await a.waitForSelector('#careAgain',{timeout:42000});
  await a.tap('#careBack');
  const p=(await stored(a)).pets[0];
  assert.equal(p.played,3);assert.equal(p.adult,p.wins>=2?6:5);
  await shot(a,'adult');await a.tap('#newEgg');await a.waitForSelector('#heat');
  await a.tap('#codex');await a.tap('[data-gen="0"]');await a.waitForSelector('#challenge');
  await a.reload();assert.equal(identity((await stored(a)).pets[0]),p.adult);
  assert.equal((await stored(a)).pets.length,2);
  await a.close();await b.close();
  console.log('PASS: live paired rooms, invitation during incubation, turn order, rematch, disconnect, solo, evolution, next egg, switching and reloading.');
}
async function saves(){
  const p=await app.page(1440,900);
  const old={selected:2,xp:[35,0,155,67],wins:12,total:23,sound:false,lcd:true,fruit:13};
  await p.evaluate(s=>localStorage.setItem('beast-blitz-v1',JSON.stringify(s)),old);
  await p.reload();await p.waitForSelector('#heat');await shot(p,'desktop');
  await grow(p);
  await p.click('#quickMode');await p.waitForSelector('#left canvas[data-stage="2"][width="76"]');
  assert.equal(await p.getAttribute('.card[aria-pressed=true]','data-id'),'2');
  assert.equal(await p.textContent('#fruitCount'),'×13');
  await p.click('#careMode');await p.click('#backup');
  const [file]=await Promise.all([p.waitForEvent('download'),p.click('#export')]);
  const text=await readFile(await file.path(),'utf8');
  assert.deepEqual(parseNest(text),await stored(p));
  await p.click('#close');await taps(p,['meal']);
  const newer=await stored(p);await p.click('#backup');
  async function pick(value){
    await p.setInputFiles('#importFile',{name:'backup.json',mimeType:'application/json',buffer:Buffer.from(value)});
  }
  await pick('{"version":42}');await p.waitForFunction(()=>!!document.getElementById('saveHint').textContent);
  assert.deepEqual(newer,await stored(p));
  await pick(text);await p.waitForSelector('#confirmLoad');await p.click('#cancelLoad');
  assert.deepEqual(newer,await stored(p));
  await pick(text);await p.click('#confirmLoad');
  assert.deepEqual(parseNest(text),await stored(p));
  await p.click('#backup');await p.click('#undoImport');await p.click('#confirmLoad');
  assert.deepEqual(newer,await stored(p));
  assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('beast-blitz-v1'))),old);
  const mature=newNest();const pet=mature.pets[0];
  for(const a of ['warm','warm','warm','T','T','T','T','F','T','win','loss','win'])applyCare(pet,a);
  await p.click('#backup');await pick(JSON.stringify(mature));await p.click('#confirmLoad');
  await p.waitForSelector('#newEgg');await shot(p,'grown');
  await p.click('#challenge');await p.click('#careSolo');await p.waitForSelector('#nursery[data-from]');
  await shot(p,'units');await p.waitForTimeout(8900);await shot(p,'skill');
  await p.waitForSelector('#careAgain',{timeout:42000});
  await p.close();
  console.log('PASS: v1 progress unchanged, both LCD states, file download, corrupt import, cancel, restore, fully grown battle.');
}
try{
  console.log('Testing',app.url);
  await Promise.all([connect(),saves()]);
  assert.deepEqual(app.errors,[]);
}finally{await app.close()}
