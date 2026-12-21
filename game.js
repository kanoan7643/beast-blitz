import {species,actions,level,maxHP,form,STEP,CAP,simulate,blankSave,readSave,grow} from './engine.js?v=2';
import {sprite,icon,drawAll,atlas} from './art.js?v=2';
import {audio,tone,chime,battleMusic,windup,impact,burst,floating} from './effects.js?v=2.3';
import {openLobby} from './lobby.js?v=2';
import {createNursery} from './care.js?v=2.3';

const $ = id=>document.getElementById(id);
const show = (id,on=true)=>$(id).toggleAttribute('hidden',!on);
const sleep = ms=>new Promise(r=>setTimeout(r,ms));
const key='beast-blitz-v1';
let save=blankSave(), memoryOnly=false;
try {save=readSave(JSON.parse(localStorage.getItem(key)))} catch {memoryOnly=true}
function persist() {
  try { localStorage.setItem(key,JSON.stringify(save)) } catch {
    if (!memoryOnly) notice('無法寫入瀏覽器，進度暫時只保留到關閉分頁。');
    memoryOnly=true;
  }
}
const sides=['left','right'];
const tints=['#733848','#214b77','#375a34','#5c387b'];
const xpLabel=xp=>xp===CAP?'MAX':(xp%STEP)+' / '+STEP;
const percent=xp=>xp===CAP?100:(xp%STEP)*100/STEP;
const myFighter=()=>({id:save.selected,lv:level(save.xp[save.selected])});
const rand=()=>crypto.getRandomValues(new Uint32Array(1))[0];
let rival={id:save.selected===1?0:1,lv:1};
let state='home', room=null, online=false, speed=1, timer, rivalWaiting=false, leftMessage='';
const dialog=$('popup');
let dismiss=null;
let caring=true,nursery;

function notice(message) {
  clearTimeout(timer);
  $('notice').textContent=message;show('notice');
  timer=setTimeout(()=>show('notice',false),2300);
}
function modal(title,html,cleanup=null) {
  $('title').textContent=title;
  $('content').innerHTML=html;
  dismiss=cleanup;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop=0;
}
function closeModal(cancel=true) {
  if (!dialog.open) return;
  const cb=dismiss;dismiss=null;
  dialog.close();
  if(cancel) cb?.();
}
$('close').onclick=()=>closeModal();
dialog.oncancel=e=>{e.preventDefault();closeModal()};
dialog.onclick=e=>{
  if(e.target!==dialog) return;
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) closeModal();
};
document.addEventListener('click',e=>{
  if(!e.target.closest('button')) return;
  audio(save.sound);
  tone(554,830,.07);
},true);

function settings(){
  const lcd=caring?nursery.lcd():save.lcd;
  document.body.classList.toggle('lcd',lcd);
  $('lcd').setAttribute('aria-pressed',lcd);
  $('sound').setAttribute('aria-pressed',save.sound);
  $('sound').innerHTML=icon(save.sound?'sound':'mute');
  $('sound').title=save.sound?'關閉音樂與音效':'開啟音樂與音效';
  $('lcd').title=lcd?'切換彩色螢幕':'切換懷舊液晶螢幕';
}
// The game also fits the visible viewport on phones without the Fullscreen API.
const expand=$('expand');
function displayMode() {
  const active=!!document.fullscreenElement;
  expand.hidden=!document.fullscreenEnabled;
  expand.setAttribute('aria-pressed',active);
  expand.title=expand.ariaLabel=active?'退出全螢幕':'全螢幕';
}
expand.onclick=async()=>{
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {notice('瀏覽器無法切換全螢幕，遊戲會自動配合畫面大小。')}
};
document.addEventListener('fullscreenchange',displayMode);
displayMode();
$('lcd').onclick=()=>{
  if(caring){nursery.toggleLCD();settings();return}
  save.lcd=!save.lcd;persist();settings();drawAll($('stage'),save.lcd);
};
$('sound').onclick=()=>{
  save.sound=!save.sound;persist();settings();audio(save.sound);tone(784,1047,.1);
};
$('help').onclick=()=>{
  if(caring) return nursery.guide();
  modal('對打說明',`<div class="guide">
    <h3>挑一隻怪獸就能開打</h3>
    <p>「單人快打」挑戰電腦。「連線對戰」由一人建立房間，朋友掃碼或輸入房間碼加入。配對完成即自動對打。</p>
    <h3>怎麼決勝負？</h3>
    <p>HP 先歸零就輸。最多 8 回合，結束時剩餘 HP 較多的一方獲勝，同血量算平手。</p>
    <div class="tips"><b>快攻</b>打斷重擊<span>8% 失手</span><b>重擊</b>擊破格擋<span>20% 失手</span><b>格擋</b>反制快攻<span>減免必殺</span><b>必殺</b>能量滿自動施放<span>12% 失手</span></div>
    <p>怪獸會按個性、雙方血量、能量和上一輪出招自行選招。不同屬性會相剋，試著從交手中找出規律。每回合累積 1 格能量，受傷較多再加 1 格。集滿 3 格後，下回合放必殺。格擋能把必殺傷害降至 6 點，並擋下額外效果。</p>
    <h3>如何養成？</h3><p>出戰贏得 18 經驗與 2 顆果實，平手 15 經驗，落敗 12 經驗，兩者都拿 1 顆果實。每顆可餵任一隻怪獸，加 10 經驗。每 30 經驗升級，3 級、6 級進化，最高 10 級。升級提升 HP，每次進化增加 1 點攻擊傷害。</p>
    <p>${memoryOnly?'目前瀏覽器無法儲存進度，關閉分頁會遺失。':'進度存在這台裝置的瀏覽器。清除網站資料會重置進度。'}</p>
    <h3>本機戰績</h3><p>共 ${save.total} 場，獲勝 ${save.wins} 場。</p></div>`);
};

function changeState(next) {
  state=next;
  ['home','fight','result'].forEach(id=>show(id,id===state));
  show('versus',state==='home');
  show('round',state==='fight');
  show('banner',false);
  $('help').disabled=state==='fight';
  lockModes(state==='fight');
  document.body.dataset.page=next;
  window.scrollTo(0,0);
}

function hud(i,f,full=false) {
  const h=$(sides[i]+'HUD'),hp=f.hp??maxHP(f.lv);
  const team=i?(online?'2P':'CPU'):'1P';
  const hpStyle=`--percent:${hp*100/maxHP(f.lv)}%`;
  if(!full && h.querySelector('.life i')) {
    h.querySelector('.life i').style.cssText=hpStyle;
    h.querySelector('.hpValue').textContent=hp+' HP';
    h.querySelectorAll('.hudBottom i').forEach((el,j)=>el.classList.toggle('on',j<f.power));
    return;
  }
  h.innerHTML=`<div class="hudHead"><strong>${team}</strong><span>${species[f.id].name}</span><small>Lv.${f.lv}</small></div>
  <span class="life"><i style="${hpStyle}"></i></span>
  <div class="hudBottom" ${state==='home'?'hidden':''}><span class="hpValue">${hp} HP</span><b><i></i><i></i><i></i></b></div>`;
}

function stage(pair) {
  pair.forEach((f,i)=>{
    const el=$(sides[i]);
    el.classList.remove('out');
    el.innerHTML=sprite(f.id,form(f.lv));
    hud(i,f,true);
  });
  return drawAll($('stage'),save.lcd);
}
function roster() {
  $('fruitCount').textContent='×'+save.fruit;
  $('roster').innerHTML=species.map((s,i)=>{
    const xp=save.xp[i],selected=i===save.selected;
    return `<button class="card" data-id="${i}" aria-pressed="${selected}" aria-label="${s.name}，等級 ${level(xp)}" style="--tint:${tints[i]};--accent:${s.color}">
      <span class="portrait">${sprite(i,form(level(xp)))}</span>
      <span class="bio"><strong>${icon(s.element)}${s.name}</strong><small>Lv.${level(xp)}</small>
      <span class="meter"><i style="--percent:${percent(xp)}%"></i></span></span>
      ${selected?' <span class="tick">'+icon('check')+'</span>':''}</button>`;
  }).join('');
  drawAll($('roster'));
}
function home() {
  room?.close();room=null;online=false;
  leftMessage='';rivalWaiting=false;
  changeState('home');
  if (rival.id===save.selected) rival.id=(rival.id+1)%4;
  rival.lv=Math.max(1,myFighter().lv-1);
  roster();stage([myFighter(),rival]);
}
$('roster').onclick=e=>{
  const button=e.target.closest('button');
  if (!button || state!=='home') return;
  const id=+button.dataset.id;
  if (save.selected===id) {raise();return}
  const old=save.selected;
  save.selected=id;
  if(id===rival.id) rival.id=old;
  persist();home();burst(0,id);
  if (e.detail===0) $('roster').children[id].focus();
  tone(465+id*80,700+id*100,.13);
};

function raise(fed) {
  const {id,lv}=myFighter(),xp=save.xp[id],s=species[id];
  const msg=fed?(fed.evolved?'進化成功！':fed.up?'升級成功！':'')+' 經驗 +'+fed.gain:
    lv===10?'已達最高等級':lv<6?'升到 '+(lv<3?3:6)+' 級進化':'已進化至最終型態';
  modal('怪獸養成',`<div class="nurture" style="--accent:${s.color}">
    <div id="forms">${[1,3,6].map((v,j)=>`<div class="form ${j===form(lv)?'current':''} ${lv<v?'locked':''}">${sprite(id,j)}<span>Lv.${v}</span></div>`).join(icon('right'))}</div>
    <h3>${icon(s.element)}${s.name} <small>Lv.${lv}</small></h3>
    <div class="expLine"><span>HP ${maxHP(lv)}　偏好${s.role}</span><span>EXP　${xpLabel(xp)}</span></div>
    <span class="meter"><i style="--percent:${percent(xp)}%"></i></span>
    <p id="growth" role="status">${msg}</p>
    <p class="skill"><b>${s.move}</b>${s.skill}${form(lv)?'，進化傷害 +'+form(lv):''}</p>
    <button id="feed" class="cta gold" ${!save.fruit||xp===CAP?'disabled':''}>${icon('fruit')} ${xp===CAP?'已滿級':!save.fruit?'參加對戰獲得果實':'餵食一顆　＋10 EXP'}</button>
    <p class="storage">剩餘 ${save.fruit} 顆果實</p></div>`);
  drawAll($('content'));
  if (fed) {
    const c=$('forms').querySelector('.current canvas');
    c.animate([{transform:'translateY(0)'},{transform:'translateY(-13%)',filter:'brightness(1.5)'},{transform:'translateY(0)'}],330);
  }
  $('feed').onclick=()=>{
    const gain=grow(save,id,'feed');if(!gain)return;
    persist();home();raise(gain);
    if (gain.up) chime();else tone(650,1200,.18,0,'triangle',.12);
  };
}
$('raise').onclick=()=>raise();

function banner(title,detail) {
  $('banner').innerHTML=title+(detail?'<small>'+detail+'</small>':'');
  show('banner');
  $('banner').animate([{scale:'.72',opacity:.1},{scale:'1.06',offset:.6},{scale:'1',opacity:1}],{duration:300});
}
function row(turn,n) {
  const moves=turn.moves.map((m,i)=>{
    const s=species[turn.after[i].id];
    const action=m===3?s.move:actions[m];
    const taken=turn.dmg[1-i];
    const result=taken?'−'+taken:turn.dmg[i]?(m===2?'反擊':'命中'):'無傷';
    return `<div class="choice ${m===3?'special':''}">${icon(m===3?s.element:m===2?'shield':'sword')}${action}${turn.miss[i]?'<em>失手</em>':''}<b class="${taken?'hit':''}">${result}</b></div>`;
  });
  const log=$('log');
  log.insertAdjacentHTML('afterbegin',`<div class="logRow">${moves[0]}<small>R${n}</small>${moves[1]}</div>`);
  if(log.children.length>3) log.lastChild.remove();
}

async function fight(fighters,seed,side) {
  if(state==='fight') return;
  closeModal(false);
  online=!!room;
  rivalWaiting=false;leftMessage='';
  const battle=simulate(fighters,seed);
  const order=x=>side?[x[1],x[0]]:x;
  const pair=order(battle.start);
  changeState('fight');
  battleMusic(true);
  $('round').textContent='R1/8';
  $('mode').textContent=online?'好友對戰':'單人快打';
  $('log').innerHTML='';
  show('live',online);show('speed',!online);
  await stage(pair);
  banner('開戰！','BATTLE');
  tone(330,660,.29);tone(660,990,.2,.2);
  await sleep(960);
  show('banner',false);
  const pace=()=>online?1:speed;
  for(const [n,round] of battle.rounds.entries()){
    const turn=Object.fromEntries(Object.entries(round).map(([k,v])=>[k,order(v)]));
    $('round').textContent='R'+(n+1)+'/8';
    const rate=pace();
    windup(turn,rate);
    await sleep(590/rate);
    impact(turn,rate);
    turn.after.forEach((f,i)=>hud(i,f));
    row(turn,n+1);
    await sleep(890/rate);
  }
  const outcome=battle.winner<0?'draw':battle.winner===side?'win':'loss';
  const gain=grow(save,pair[0].id,outcome);
  persist();
  battleMusic(false);
  changeState('result');
  if(outcome!=='draw'){
    const winner=outcome==='win'?0:1;
    $(sides[1-winner]).classList.add('out');
    burst(winner,pair[winner].id,true);
  }
  const [title,english]={win:['勝利！','VICTORY'],loss:['落敗','DEFEAT'],draw:['平手','DRAW']}[outcome];
  banner(title,english);chime(outcome==='win');
  const name=species[pair[0].id].name;
  const xp=save.xp[pair[0].id];
  const sums=order(battle.rounds.at(-1).after);
  $('prizes').innerHTML=`<div class="rewardLine"><strong>${name}　Lv.${gain.lv}</strong><span>${gain.gain?'EXP +'+gain.gain:'滿級'}</span><span>${icon('fruit')} +${gain.fruits}</span></div>
    <div class="meter"><i style="--percent:${percent(xp)}%"></i></div>
    <p>${gain.evolved?'進化成功！回主畫面看看新外觀。':gain.up?'升級了！目前 HP '+maxHP(gain.lv):battle.rounds.length+' 回合　我方 '+sums[0].hp+' HP　對手 '+sums[1].hp+' HP'}</p>`;
  $('result').dataset.outcome=outcome;
  $('again').innerHTML=icon('again')+'再戰一場';$('again').disabled=!!leftMessage;
  $('againStatus').textContent=leftMessage||(rivalWaiting?'朋友已準備好再戰！':'');
}
$('speed').onclick=()=>{
  speed=speed===1?2:1;
  $('speed').querySelector('b').textContent=speed+'×';
  $('speed').setAttribute('aria-label','對戰速度 '+speed+' 倍，點擊切換');
};
function solo() {
  if(state==='result') rival.id=[0,1,2,3].filter(i=>i!==save.selected)[rand()%3];
  rival.lv=Math.max(1,myFighter().lv-1);
  fight([myFighter(),rival],rand(),0);
}
$('solo').onclick=solo;
$('back').onclick=home;
$('again').onclick=()=>{
  if(!online){solo();return}
  if(!room||room.closed)return;
  $('again').disabled=true;
  $('againStatus').textContent='等朋友按「再戰一場」…';
  room.ready(myFighter());
};

function lobby(code) {
  openLobby({modal,closeModal,notice,myFighter,code,roster:()=>save.xp.map(level),
    select(id){save.selected=id;persist();home()},
    match(link,fighters,seed,side){room=link;fight(fighters,seed,side)},
    rival(){
      rivalWaiting=true;
      if(state==='result') $('againStatus').textContent='朋友已準備好再戰！';
    },
    leave(message) {
      leftMessage=message;
      if (state==='result') {
        $('again').disabled=true;
        $('againStatus').textContent=message;
      } else notice(message+' 本場仍會自動結算。');
    }
  });
}
$('online').onclick=()=>lobby('');
window.addEventListener('pagehide',()=>{room?.close();nursery.disconnect();closeModal()});
window.addEventListener('pageshow',e=>{if(e.persisted&&!busy())selectGame(caring)});
document.querySelectorAll('[data-icon]').forEach(e=>e.outerHTML=icon(e.dataset.icon));
for (let k=0;k<120;k++) {
  const star=document.createElement('i');
  if(k%6===0) star.className='cross';
  const size=k%6===0?7+k%9:k%3+1;
  star.style.cssText=`left:${(k*43.387)%100}%;top:${(k*k*7.724+23)%100}%;--s:${size}px;--t:${2+k%4}s;color:${['#a586f6','#589dff','#8e7fee','#7164cd','#cfa5ff'][k%5]}`;
  $('stars').append(star);
}
function lockModes(on) {
  $('careMode').disabled=$('quickMode').disabled=on;
}
function busy(){return caring?nursery.busy():state==='fight'}
nursery=createNursery({modal,closeModal,notice,settings,lockModes,rand,sleep});
function selectGame(isCare) {
  if(busy()) return;
  closeModal();room?.close();room=null;nursery.disconnect();
  caring=isCare;
  document.body.dataset.game=caring?'care':'quick';
  $('careMode').setAttribute('aria-pressed',caring);
  $('quickMode').setAttribute('aria-pressed',!caring);
  try{localStorage.setItem('beast-blitz-mode',caring?'care':'quick')}catch{}
  settings();
  if(caring) nursery.home(); else home();
}
$('careMode').onclick=()=>{if(!caring)selectGame(true)};
$('quickMode').onclick=()=>{if(caring)selectGame(false)};
let preferred=true;
try {preferred=localStorage.getItem('beast-blitz-mode')!=='quick'}catch{}
selectGame(preferred);
function visitInvite() {
  const invitation=location.hash.match(/^#(room|care)=(\d{6})$/);
  if(!invitation) return;
  history.replaceState(null,'',location.pathname+location.search);
  if(busy()) { notice('本場結束後，請再開啟邀請連結。');return; }
  selectGame(invitation[1]==='care');
  if(caring) nursery.invite(invitation[2]);else lobby(invitation[2]);
}
visitInvite();
window.addEventListener('hashchange',visitInvite);
atlas(0).catch(()=>{});
for(const n of [1,2]) setTimeout(()=>atlas(n).catch(()=>{}),1500*n);
