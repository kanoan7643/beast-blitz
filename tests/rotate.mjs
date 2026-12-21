// Rotate an active battle without reloading or simulating a new match.
import {launch} from './browser.mjs';
import assert from 'node:assert/strict';

const app=await launch();
const sizes=[[390,844],[844,390],[320,568],[568,320],[375,667],[667,375],[412,915],[915,412]];
const page=await app.page();
async function geometry(mode,phase) {
  const care=mode==='care';
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height});
    await page.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h,[width,height],{timeout:2800});
    const vertical=height>width;
    const check=await page.evaluate(({care,phase,vertical})=>{
      const problems=[];
      const rect=s=>document.querySelector(s).getBoundingClientRect();
      const inside=(x,y)=>x.left>=y.left-1&&x.right<=y.right+1&&x.top>=y.top-1&&x.bottom<=y.bottom+1;
      const viewport={left:0,right:innerWidth,top:0,bottom:innerHeight};
      const [a,b]=Array.from(document.querySelectorAll(care?'.twin .device':'.quickShell'),n=>n.getBoundingClientRect());
      const c=rect(care?'.twin .joint':'.quickPlug');
      if(document.body.dataset.page!==phase)problems.push('battle state changed');
      if(!inside(a,viewport)||!inside(b,viewport))problems.push('clipped');
      if(vertical ? !(b.bottom<a.top && c.top<b.bottom && c.bottom>a.top) : !(a.right<b.left && c.left<a.right && c.right>b.left))
        problems.push('connector');
      const rival=document.querySelector(care?'#device1 .outerShell':'#right');
      if((getComputedStyle(rival).rotate==='180deg')!==vertical)problems.push('rival orientation');
      if(!vertical && phase==='fight' && a.height<innerHeight*.70)problems.push('small landscape arena');
      if(a.width<innerWidth*(vertical?.82:.40)||a.height<innerHeight*(vertical?.24:.45))problems.push('small shell');
      for(const [i,shell] of [a,b].entries()){
        const hud=rect(care?'#device'+i+' .gauge':i?'#rightHUD':'#leftHUD');
        const image=rect(care?'#screen'+i:i?'#right':'#left');
        if(!inside(hud,shell)||!inside(image,shell))problems.push('HUD / monster outside '+i);
        if(care && (vertical && i ? hud.top<=image.bottom : hud.bottom>=image.top))problems.push('gauge overlap');
        if(image.height<78 || (care && image.width<innerWidth*(vertical?.74:.34)))problems.push('small screen');
      }
      for(const node of document.querySelectorAll('button')){
        const r=node.getBoundingClientRect();
        if(r.width && !inside(r,viewport))problems.push('offscreen '+node.id);
      }
      return problems;
    },{care,phase,vertical});
    assert.deepEqual(check,[],[mode,phase,width,height,check].join(' '));
  }
  console.log('PASS',mode,phase,sizes.length,'phone sizes, two devices, gauges, contacts and controls');
}
try {
  await page.tap('#quickMode');
  await page.waitForSelector('#left canvas[width="500"]');
  if(await page.isVisible('#expand')){
    await page.tap('#expand');
    await page.waitForSelector('#expand[aria-pressed="true"]');
    await page.tap('#expand');
    await page.waitForSelector('#expand[aria-pressed="false"]');
    console.log('PASS fullscreen on/off');
  }
  await page.tap('#solo');
  await page.waitForSelector('#fight .strip');
  await geometry('quick','fight');
  await page.waitForSelector('#result:visible');
  await geometry('quick','result');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('beast-blitz-v1')).total),1);
  await page.tap('#back');await page.tap('#careMode');
  for(const id of ['heat','knock','sing']){
    await page.tap('#'+id);await page.waitForTimeout(250);
  }
  await page.tap('#challenge');await page.tap('#careSolo');
  await page.waitForSelector('#nursery[data-from]');
  await geometry('care','fight');
  await page.waitForSelector('#careAgain',{timeout:42000});
  await geometry('care','result');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('beast-blitz-nursery-v1')).pets[0].played),1);
  assert.deepEqual(app.errors,[]);
  console.log('PASS one match per mode, no resets or duplicate rewards on rotation');
}finally{await app.close()}
