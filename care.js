import {kinds,applyCare,duel,fighter,identity,health,line,stage,nextEgg,careProtocol,parseNest} from './care-engine.js';
import {icon} from './art.js?v=2';
import {mini,screen} from './lcd-art.js?v=2.2';
import {tone,chime,battleMusic,stacked} from './effects.js?v=2.3';
import {signature} from './moves.js?v=2.1';
import {openLobby} from './lobby.js?v=2';
import {openSave} from './care-save.js';

const $=id=>document.getElementById(id);
const root=$('nursery');
const num=n=>String(n).padStart(2,'0');
const pic=(id,mono=false)=>`<img class="dotPet" src="${mini(id,mono)}" alt="">`;
const rate=p=>p.played?Math.floor(100*p.wins/p.played)+'%':'—';
const phase=p=>['孵化中','幼年期','成長期','完全體'][stage(p)];
const name=p=>kinds[identity(p)]?.name||'神祕獸蛋';
const meter=(n,max)=>`<span class="careMeter"><i style="width:${100*n/max}%"></i></span>`;

function machine(i,keys,gauge='') {
  const side=i?'B':'A';
  return `<div class="device ${i?'ocean':'mango'}" id="device${i}">${gauge}
    <div class="outerShell">
      <i class="screw tl"></i><i class="screw tr"></i><i class="screw bl"></i><i class="screw br"></i>
      <div class="hardware"><span class="powerLed"></span>BLITZ<span class="stripes"></span><span>${side} · 0${i+1}</span></div>
      <div class="glass"><div class="display"><canvas width="112" height="64" id="screen${i}" aria-label="${i?'對手':'我方'}的怪獸"></canvas></div></div>
      <div class="keyPad">${keys?keys.map(([id,key,label])=>`<button id="${id}" class="plastic">${icon(key)}${label}</button>`).join(''):
      '<span class="pressDot"></span><span class="pressDot"></span><span class="pressDot"></span>'}<i class="grate"></i></div>
    </div></div>`;
}

const eggKeys=[['knock','heart','輕拍'],['heat','sun','溫蛋'],['sing','music','唱歌']];
const petKeys=[['meal','fruit','餵食'],['drill','train','訓練'],['challenge','sword','對戰']];
export function createNursery(ui) {
  let storage;
  try{storage=localStorage}catch{}
  const slot=openSave(storage);
  const pet=()=>slot.data.pets[slot.data.current];
  let anim=[],busy=false,room=null,error='',rivalReady=false,lastFrame=0,mode='home',pending='',lastAct=-Infinity;
  const lcd=()=>slot.data.lcd;
  function frame(now) {
    requestAnimationFrame(frame);
    if(document.body.dataset.game!=='care'||now-lastFrame<45)return;
    lastFrame=now;
    anim.forEach((data,i)=>{
      const c=$('screen'+i);
      if(c) screen(c,{...data,lcd:lcd(),vertical:data.battle&&stacked.matches},now);
    });
  }
  requestAnimationFrame(frame);
  function change(fn) {
    try{return slot.change(fn)}
    catch(e){ui.notice(e.message);return null}
  }
  function lock(on) {
    busy=on;ui.lockModes(on);$('help').disabled=on;
  }
  function disconnect(){
    room?.close();room=null;pending='';error='';rivalReady=false;
  }
  function info(message) {
    const p=pet(),step=stage(p),f=fighter(p),id=f.id;
    const n=step===0?p.warm:step===1?p.care.length:Math.min(3,p.care.length-3);
    const labels=['孵化進度','首次進化','再次照顧','對戰紀錄'];
    const hint=[
      '輕拍、溫蛋或唱歌，照顧 3 次就能孵化。',
      '餵食或訓練滿 3 次，牠就會第一次進化。',
      '成長後再照顧 3 次，累積 3 場對戰後進化。',
      '養成完成！可以繼續對戰，或孵下一顆蛋。'
    ][step];
    const iconId=step===0?0:id;
    const track=step===3?`<div class="trackHead">${labels[3]}<b>${p.wins} 勝 / ${p.played} 場</b></div>`:
      `<div class="trackHead">${labels[step]}<b>${n} / 3</b></div>${meter(n,3)}${step===2?`<div class="trackHead">累積對戰<b>${Math.min(3,p.played)} / 3</b></div>${meter(Math.min(3,p.played),3)}`:''}`;
    $('careInfo').innerHTML=`<div class="gen"><span>GEN ${num(slot.data.current+1)}</span><i></i>${phase(p)}</div>
    <div class="petName"><h2>${name(p)}</h2>${step?`<span>HP ${health(f)}</span>`:icon('heart')}</div>
    <div class="path">${track}</div>
    <p role="status" class="careHint ${message?'updated':''}">${message||hint}</p>
    ${step?`<div class="numbers">
      <span>${icon('fruit')}餵食<b>${f.food}</b></span>
      <span>${icon('train')}訓練<b>${f.train}</b></span>
      <span>${icon('crown')}勝率<b>${rate(p)}</b></span></div>
      <div class="personal">${icon('bolt')}${kinds[iconId].skill}<span>${p.wins} 勝 / ${p.played} 場</span></div>`:
      `<div class="eggRoad">${pic(-1)}${icon('right')}${pic(0,true)}${icon('right')}<b>?</b>${icon('right')}<b>?</b></div>`}
    ${step===3?`<button class="nextEgg" id="newEgg">${slot.data.pets.some(x=>x.adult<0)?'繼續養育':'孵下一顆蛋'} ${icon('right')}</button>`:''}
    <div class="careTools"><button class="mini" id="codex">${icon('book')}圖鑑 ${new Set(slot.data.pets.filter(x=>x.adult>=0).map(x=>x.adult)).size}/8</button>
      <button class="mini" id="backup">${icon('save')}存檔管理</button></div>
    ${slot.status?'<p class="problem">'+slot.status+'</p>':''}`;
    $('codex').onclick=codex;$('backup').onclick=backup;
    if($('newEgg'))$('newEgg').onclick=()=>{
      const ok=change(s=>{
        const growing=s.pets.findIndex(x=>x.adult<0);
        if(growing>=0){s.current=growing;return true}
        return nextEgg(s);
      });
      if(ok)home();else ui.notice('目前無法新增怪獸蛋。');
    };
  }
  function home(message='') {
    lock(false);mode='home';room?.close();room=null;rivalReady=false;error='';
    document.body.dataset.page='nursery';
    const p=pet(),id=identity(p);
    root.className='careHome';
    root.innerHTML=`<div class="cabinet">${machine(0,id<0?eggKeys:petKeys)}<div class="socket"><i></i><i></i><i></i></div></div><aside id="careInfo"></aside>`;
    anim=[{id,warm:p.warm}];
    screen($('screen0'),{...anim[0],lcd:lcd()},performance.now());
    info(message);
    if(id<0){
      $('screen0').onclick=()=>tend('warm',0);
      $('screen0').style.cursor='pointer';
      eggKeys.forEach(([key],index)=>$(key).onclick=()=>tend('warm',index));
      if(pending) $('careInfo').querySelector('.careHint').textContent='朋友正在等你！點蛋孵化後就會開啟邀請。';
    }else{
      $('meal').onclick=()=>tend('F');
      $('drill').onclick=()=>tend('T');
      $('challenge').onclick=challenge;
    }
  }
  function tend(action,index=0) {
    const now=performance.now();
    if(now-lastAct<200 || busy)return;
    lastAct=now;
    const update=change(s=>applyCare(s.pets[s.current],action));
    if(!update){ui.notice(action==='F'?'已吃飽了！':'訓練已達上限。');return}
    const p=pet();
    if(update.changed){
      home((update.before===-1?'孵化成功！':'進化成功！')+' 迎接'+name(p)+'。');
      chime();
      hatchFlash();
      if(pending) {
        const code=pending;pending='';
        invite(code);
      }
      return;
    }
    if(action==='F') {tone(380,240,.12);tone(780,880,.12,.14)}
    else if(action==='T') {tone(230,90,.14);tone(115,55,.19,.26,'sawtooth')}
    else if(index===2)chime();else tone(index===0?430:560,820,.18);
    anim=[{id:identity(p),warm:p.warm,action,start:now}];
    info(action==='warm'?(p.warm===1?'蛋殼微微晃動了！再照顧 2 次。':'蛋殼裂開了，再照顧 1 次就孵化！'):'');
  }
  function hatchFlash(){
    $('screen0')?.animate([{filter:'brightness(1)'},{filter:'brightness(1.85)'},{filter:'brightness(1)'}],{duration:760});
  }
  function codex(){
    const owned=new Set(slot.data.pets.map(x=>x.adult));
    ui.modal('進化圖鑑',`<div class="records"><p>發現 ${[...owned].filter(id=>id>=3).length} / 8 種完全體</p>
      <div class="album">${kinds.slice(3).map(k=>`<div class="${owned.has(k.id)?'known':'unknown'}">${pic(k.id)}<b>${owned.has(k.id)?k.name:'???'}</b><small>${line(k.id).slice(0,2).join(' → ')}<br>勝率${line(k.id)[2]}</small></div>`).join('')}</div>
      <p>前後兩個階段各看 3 次照顧，以次數較多的項目決定路線。勝率在進化當下結算。</p>
      <h3>我的怪獸</h3><div class="kennel">${slot.data.pets.map((p,i)=>`<button class="mini" data-gen="${i}" aria-pressed="${i===slot.data.current}">${pic(identity(p))}第 ${i+1} 代　${name(p)}<span>${i===slot.data.current?'養育中':'切換'}</span></button>`).reverse().join('')}</div></div>`);
    $('content').querySelectorAll('[data-gen]').forEach(b=>b.onclick=()=>{
      change(s=>{s.current=Number(b.dataset.gen)});
      ui.closeModal();pending='';home();
    });
  }
  function guide(){
    ui.modal('養育手冊',`<div class="guide">
      <h3>從一顆蛋開始</h3><p>按掌機上的按鈕，或點一下蛋殼。照顧 3 次就會孵出糰糰獸。每次餵食增加 2 HP，每次訓練累積攻擊力，兩項各有 8 次機會。</p>
      <h3>如何進化？</h3><p>孵化後的前 3 次照顧，餵食較多或訓練較多會走向不同的成長期。第 4 至 6 次照顧再決定一次分支。完成這 6 次照顧並累積 3 場對戰，就會依當時的勝率進化。平手計入總場數。</p>
      <h3>接上另一台掌機</h3><p>孵化後按「對戰」，選擇電腦或連線。兩台裝置輪流出招，第二次出手開始會使出專屬招式。屬性會相剋，強大的怪獸也會失手。HP 歸零即分勝負，最多交手 8 次，剩餘 HP 較多的一方獲勝。</p>
      <h3>收藏與存檔</h3><p>完全體能繼續對戰。孵下一顆蛋會保留舊夥伴，可從圖鑑切換。進度自動存在這個瀏覽器，可從「存檔管理」匯出及匯入。兩種遊戲模式各自存檔，連線時需選同一模式。</p></div>`);
  }
  function backup(){
    ui.modal('養育存檔',`<div class="backup guide">
      <h3>第 ${slot.data.current+1} 代　${name(pet())}</h3>
      <p>${slot.status||'每次操作都會自動保存在目前的瀏覽器。更新遊戲會沿用原存檔。'}</p>
      <p>換手機或清除網站資料前，請先匯出備份檔。備份包含所有世代的養育紀錄，不包含快速模式。</p>
      <button class="mini" id="export">${icon('save')}匯出存檔</button>
      <input type="file" accept=".json,application/json" id="importFile" hidden>
      <button class="mini" id="import">匯入存檔</button>
      ${slot.backup()?'<button class="mini" id="undoImport">還原匯入前的存檔</button>':''}
      <p id="saveHint" class="problem" role="status"></p></div>`);
    $('export').onclick=()=>{
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob([slot.export()],{type:'application/json'}));
      a.download='beast-blitz-gen'+num(slot.data.current+1)+'-'+new Date().toISOString().slice(0,10)+'.json';
      document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),20000);
    };
    $('import').onclick=()=>$('importFile').click();
    $('importFile').onchange=async e=>{
      const file=e.target.files[0];if(!file)return;
      e.target.value='';
      if(file.size>500000){$('saveHint').textContent='檔案太大，請選擇有效的存檔。';return}
      try {const input=await file.text();if(e.target.isConnected) preview(input)}catch {if($('saveHint'))$('saveHint').textContent='檔案無法讀取。'}
    };
    if($('undoImport'))$('undoImport').onclick=()=>preview(slot.backup());
  }
  function preview(text) {
    let incoming;
    try{incoming=parseNest(text)}catch{$('saveHint').textContent='存檔格式錯誤，原紀錄未變更。';return}
    ui.modal('確認匯入',`<div class="backup"><p>包括 ${incoming.pets.length} 隻怪獸，目前為第 ${incoming.current+1} 代的${name(incoming.pets[incoming.current])}。匯入會取代本機養育進度，原紀錄會先備份。</p>
      <button id="confirmLoad" class="mini">確認匯入</button><button id="cancelLoad" class="mini">取消</button>
      <p class="problem" id="saveHint"></p></div>`);
    $('cancelLoad').onclick=backup;
    $('confirmLoad').onclick=()=>{
      try{slot.restore(incoming)}
      catch(e){$('saveHint').textContent=e.message;return}
      ui.closeModal();pending='';home('存檔已匯入。');ui.settings();
    };
  }
  function challenge(){
    ui.modal('對戰方式',`<div class="choiceBox">${pic(identity(pet()))}<h3>${name(pet())}</h3>
      <p>兩台掌機輪流出招，全程自動對打。</p>
      <button class="cta purple" id="careSolo">${icon('bot')}挑戰電腦</button>
      <button class="cta gold" id="careOnline">${icon('wifi')}連線對戰</button></div>`);
    $('careSolo').onclick=solo;
    $('careOnline').onclick=()=>invite('');
  }
  function solo() {
    const me=fighter(pet());
    const options=me.id===0?[0,1,2]:me.id<3?[1,2,3,5,7,9]:kinds.slice(3).map(k=>k.id);
    const opponent={id:options[ui.rand()%options.length],food:Math.max(0,me.food-1),train:Math.max(0,me.train-1)};
    battle([me,opponent],ui.rand(),0);
  }
  function invite(code) {
    if(pet().warm<3){pending=code;home();return}
    openLobby({modal:ui.modal,protocol:careProtocol,code,myFighter:()=>fighter(pet()),
      petInfo:`<div class="invited">${pic(identity(pet()))}${name(pet())}　HP ${health(fighter(pet()))}</div>`,
      match(link,players,seed,side){room=link;battle(players,seed,side)},
      rival(){rivalReady=true;if(mode==='result')$('nextStatus').textContent='朋友已準備好再戰！'},
      leave(msg){error=msg;if(mode==='result'){$('nextStatus').textContent=msg;$('careAgain').disabled=true}else ui.notice(msg+' 本場仍會自動結算。')}
    });
  }
  async function battle(players,seed,side){
    if(busy)return;
    ui.closeModal(false);lock(true);mode='fight';rivalReady=false;error='';
    const result=duel(players,seed);
    const order=arr=>[arr[side],arr[1-side]];
    const local=order(players),max=order(result.start);
    const names=local.map(f=>kinds[f.id].name);
    const unit=i=>machine(i,null,`<div class="gauge"><div><b>${i?room?'2P':'CPU':'1P'}</b>${names[i]}<em id="health${i}">${max[i]} HP</em></div>${meter(max[i],max[i])}</div>`);
    root.className='careBattle';
    document.body.dataset.page='fight';
    battleMusic(true);
    window.scrollTo(0,0);
    root.innerHTML=`<div class="versusLine"><span class="slashes"></span>${room?'好友連線':'電腦對戰'}<span class="rule"></span><b id="hitCount">接點連線中</b></div>
      <div class="twin">${unit(0)}<div class="joint"><i></i><i></i><i></i><b></b></div>${unit(1)}</div>
      <div id="announce" role="status" aria-live="polite"><h2>掌機對接中</h2><p>準備對戰…</p></div>
      <div id="post"></div>`;
    anim=local.map((f,i)=>({id:f.id,flip:!!i,battle:true}));
    tone(580,580,.13);tone(820,820,.13,.25);tone(1160,1160,.24,.54);
    await ui.sleep(610);
    $('announce').querySelector('h2').textContent='接點已連接';
    $('hitCount').textContent='通訊正常';
    await ui.sleep(940);
    for(const [index,hit] of result.strikes.entries()){
      const from=hit.from===side?0:1,to=1-from,k=kinds[local[from].id];
      const start=performance.now();
      const strike={...hit,fx:k.fx};
      root.dataset.from=from;
      $('hitCount').textContent='第 '+(index+1)+' 擊';
      const opening=['星屑','葉片','飛爪','毒孢','落石','狐火','火球','水柱','冰錐','星光','電弧'];
      $('announce').innerHTML=`<h2>${names[from]} <span>${hit.special?k.skill:opening[k.id]}</span></h2><p>${from?'對手':'我方'}出招</p>`;
      anim.forEach((data,i)=>Object.assign(data,{strike,start,attacking:i===from}));
      tone(185,440,.52,0,'triangle',.1);
      await ui.sleep(720);
      signature(tone,strike.fx,false,hit.special?1:1.55);
      await ui.sleep(540);
      root.querySelector('.joint b').animate([{translate:from?'160% 0':'-160% 0'},{translate:from?'-160% 0':'160% 0'}],{duration:270});
      tone(1200,780,.08);
      await ui.sleep(480);
      const hp=order(hit.hp);
      $('health'+to).textContent=hp[to]+' HP';
      root.querySelectorAll('.gauge i')[to].style.width=(hp[to]*100/max[to])+'%';
      $('announce').querySelector('p').textContent=hit.miss?'失手！ '+names[to]+' 躲過了攻擊':(hit.critical?'暴擊！　':'')+names[to]+'　−'+hit.damage+' HP';
      if(hit.miss)tone(640,160,.32);
      else {
        if(hit.special)signature(tone,strike.fx,true);else tone(180,50,.17,0,'triangle',.13);
        if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
          $('device'+to).animate([0,4,-5,4,-3,1,0].map(v=>({translate:v+'px 0'})),280);
      }
      await ui.sleep(1540);
      delete root.dataset.from;
      await ui.sleep(350);
    }
    const outcome=result.winner<0?'draw':result.winner===side?'win':'loss';
    const growth=change(s=>applyCare(s.pets[s.current],outcome));
    anim.forEach((s,i)=>{s.strike=null;s.ko=result.winner>=0 && (result.winner===side)!==(i===0);s.won=result.winner>=0&&!s.ko});
    battleMusic(false);
    mode='result';lock(false);
    document.body.dataset.page='result';
    const evolved=growth?.changed;
    $('hitCount').textContent='共 '+result.strikes.length+' 擊';
    $('announce').innerHTML=`<h2>${outcome==='win'?'勝利！':outcome==='draw'?'平手！':'落敗了'}${evolved?'　進化成'+name(pet())+'！':''}</h2><p>${slot.status||('累積 '+pet().played+' 場　勝率 '+rate(pet()))}</p>`;
    if(evolved)hatchFlash();
    chime(outcome==='win'||evolved);
    $('post').dataset.outcome=outcome;
    $('post').innerHTML=`<div class="pair"><button id="careBack" class="cta purple">${icon('home')}回到養育</button>
      <button id="careAgain" class="cta gold">${icon('again')}再戰一場</button></div><p id="nextStatus"></p>`;
    $('nextStatus').textContent=error||(rivalReady?'朋友已準備好再戰！':'');
    $('careBack').onclick=()=>home();
    $('careAgain').disabled=!!error;
    $('careAgain').onclick=()=>{
      if(!room){solo();return}
      $('careAgain').disabled=true;
      $('nextStatus').textContent='等待朋友按「再戰一場」…';
      room.ready(fighter(pet()));
    };
  }
  return {home,guide,lcd,disconnect,invite,busy:()=>busy,toggleLCD(){
    change(s=>{s.lcd=!s.lcd});
  }};
}
