import {launch} from './browser.mjs';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';

const app=await launch();
const out=process.env.GAME_URL?'.check/live/':'.check/local/';
await mkdir(out,{recursive:true});
const screenshot=async (page,file)=>{
  await page.waitForTimeout(280);
  await page.screenshot({path:out+file+'.png',fullPage:true});
};
async function save(page) {
  return page.evaluate(()=>JSON.parse(localStorage.getItem('beast-blitz-v1')));
}
async function quickScreen(page) {
  await page.waitForFunction(()=>document.querySelectorAll('#roster canvas[width="500"]').length===4 &&
    document.querySelectorAll('#stage .fighter canvas[width="500"]').length===2);
  await page.evaluate(()=>document.fonts.ready);
  assert.equal(await page.locator('.quickShell:visible').count(),2);
  assert(await page.isVisible('.quickPlug'));
  const [left,plug,right]=await Promise.all(['.quickShell.mango','.quickPlug','.quickShell.ocean'].map(s=>page.locator(s).boundingBox()));
  const {width,height}=page.viewportSize();
  if(width<=840 && width<=height){
    assert(left.width>width*.75 && left.y+left.height<right.y);
    assert(plug.y<left.y+left.height && plug.y+plug.height>right.y);
  } else {
    assert(left.x+left.width<right.x && plug.x<left.x+left.width && plug.x+plug.width>right.x);
  }
}
async function fightResult(page) {
  await page.waitForSelector('#result:visible');
  return {result:await page.getAttribute('#result','data-outcome'),hp:await page.locator('.hpValue').allTextContents(),round:await page.textContent('#round')};
}
async function compare(a,b) {
  const [x,y]=await Promise.all([fightResult(a),fightResult(b)]);
  assert.equal(x.round,y.round);
  assert.equal(x.result,({win:'loss',loss:'win',draw:'draw'})[y.result]);
  assert.deepEqual(x.hp,[y.hp[1],y.hp[0]]);
  console.log('MATCH',x,y);
}
async function train(){
  const p=await app.page(375,667);
  await p.tap('#quickMode');
  await p.tap('.card[data-id="2"]');
  await p.tap('#raise');await p.waitForSelector('#forms canvas[width="500"]');
  await p.tap('#feed');await p.tap('#feed');await p.tap('#feed');
  assert.equal((await save(p)).xp[2],30);
  assert.equal((await save(p)).fruit,0);
  assert(await p.isDisabled('#feed'));
  await p.tap('#close');
  await p.tap('#lcd');
  await p.tap('#sound');
  await p.reload();
  assert.equal(await p.getAttribute('.card[aria-pressed=true]','data-id'),'2');
  assert.equal(await p.getAttribute('#sound','aria-pressed'),'false');
  await p.waitForSelector('#left canvas[width="76"]');
  await screenshot(p,'lcd');
  await p.tap('#solo');await p.tap('#speed');
  await p.waitForSelector('#log .logRow');
  assert(!await p.isVisible('#versus'));
  await screenshot(p,'lcd-battle');
  await p.tap('#lcd');await p.waitForSelector('#left canvas[width="500"]');
  await fightResult(p);
  assert.equal((await save(p)).total,1);
  await p.tap('#back');
  await p.tap('#help');await p.waitForSelector('.guide');await p.tap('#close');
  await p.tap('#raise');await p.tap('#feed');
  await p.tap('#close');
  if((await save(p)).xp[2]<60) {
    await p.tap('#solo');await fightResult(p);await p.tap('#back');
  }
  await p.reload();await p.waitForSelector('#left canvas[data-stage="1"]');
  await screenshot(p,'growth');
  console.log('PASS: feeding, level, storage, sound, LCD swap during play, automatic solo, evolution');
  await p.close();
}
async function duel(){
  const [a,b]=await Promise.all([app.page(),app.page(430,932)]);
  await a.tap('#quickMode');
  await quickScreen(a);
  await screenshot(a,'home');
  await a.tap('#online');await screenshot(a,'lobby');await a.tap('#create');
  await a.waitForSelector('.roomCode');await screenshot(a,'room');
  const code=await a.textContent('.roomCode');
  assert.match(code,/^\d{6}$/);
  assert(await a.isVisible('.qr svg'));
  await a.context().grantPermissions(['clipboard-read','clipboard-write']);
  await a.tap('#copy');
  const url=await a.evaluate(()=>navigator.clipboard.readText());
  assert.equal(url,app.url+'#room='+code);
  await b.goto(url);
  await b.waitForSelector('#code');
  assert.equal(await b.inputValue('#code'),code);
  await b.tap('[data-pick="3"]');await b.tap('#join');
  await Promise.all([a,b].map(p=>p.waitForSelector('#log .logRow')));
  assert.equal(await a.textContent('#leftHUD .hudHead span'),await b.textContent('#rightHUD .hudHead span'));
  assert.equal(await a.textContent('#rightHUD .hudHead span'),'雷翼蝠');
  assert.equal(await b.textContent('#leftHUD .hudHead span'),'雷翼蝠');
  assert(!await a.isVisible('#versus'));
  await b.tap('#lcd');
  await Promise.all([screenshot(a,'battle'),screenshot(b,'guest-battle')]);
  await compare(a,b);
  await screenshot(a,'result');
  await a.tap('#again');await b.waitForFunction(()=>document.getElementById('againStatus').textContent.includes('朋友已準備'));
  await b.tap('#again');
  await Promise.all([a,b].map(p=>p.waitForSelector('#fight .strip:visible')));
  await compare(a,b);
  assert.equal((await save(a)).total,2);
  assert.equal((await save(b)).total,2);
  await b.tap('#back');
  await a.waitForSelector('#again:disabled');
  await a.tap('#back');
  console.log('PASS: invitation URL, QR, matching HP on both phones, rematch, leave');
  await a.tap('#online');await a.tap('#create');await a.waitForSelector('.roomCode');
  const newCode=await a.textContent('.roomCode');
  await b.tap('#online');await b.fill('#code',newCode);await b.tap('#join');
  await a.waitForSelector('#fight .strip:visible');await b.waitForSelector('#fight .strip:visible');
  await compare(a,b);
  console.log('PASS: numeric room code');
  await a.close();await b.close();
}
async function sizes(){
  for(const [w,h] of [[320,568],[360,640],[390,844],[412,915],[768,1024],[844,390],[1280,720],[1440,900]]){
    const p=await app.page(w,h);
    await p.waitForSelector('#heat');
    await screenshot(p,'incubator'+w);
    await p.click('#quickMode');
    await quickScreen(p);
    const dim=await p.evaluate(()=>({width:document.body.scrollWidth,win:innerWidth,height:document.body.scrollHeight,vh:innerHeight,bottom:document.getElementById('online').getBoundingClientRect().bottom}));
    assert(dim.width<=dim.win && dim.bottom<=dim.vh,JSON.stringify(dim));
    console.log(w,dim);
    await screenshot(p,'screen'+w);
    await p.close();
  }
}
try {
  console.log('Testing',app.url);
  await Promise.all([duel(),train(),sizes()]);
  assert.deepEqual(app.errors,[]);
  console.log('All browser checks passed.');
}finally{await app.close()}
