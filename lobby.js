import {species,form} from './engine.js';
import {sprite,icon,drawAll} from './art.js?v=2';
import {Room} from './network.js?v=2';
import qr from './vendor/qr.js';

const $=id=>document.getElementById(id);
export function openLobby(ui) {
  let link, matched=false, code=ui.code, hosting=false;
  const stop=()=>{if(!matched) link?.close()};
  const modal=(title,body)=>ui.modal(title,body,stop);
  function setup(message=''){
    const levels=ui.roster?.(), mine=ui.myFighter();
    const picker=ui.petInfo||`<p>選擇出戰怪獸</p><div class="miniRoster">${species.map((s,i)=>`<button data-pick="${i}" aria-pressed="${mine.id===i}">${sprite(i,form(levels[i]))}${s.name}</button>`).join('')}</div>`;
    modal(ui.protocol?'養育連線對戰':'快速連線對戰',`<div class="lobby">
      ${picker}
      <form id="enter">
        <label for="code">朋友的房間碼</label>
        <div><input id="code" type="text" inputmode="numeric" pattern="[0-9]{6}" placeholder="6 位數" autocomplete="off" maxlength="6" required value="${code}"><button id="join" class="gold cta">加入對戰</button></div>
      </form>
      <div class="or">或</div>
      <button class="cta purple" id="create">${icon('wifi')}建立房間</button>
      <p id="hint" role="status"></p>
    </div>`);
    $('hint').textContent=message||'兩人連線成功後，怪獸就會自動開打。';
    if (message) $('hint').classList.add('problem');
    drawAll($('content'));
    $('content').querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{
      ui.select(+b.dataset.pick);
      $('content').querySelector('[aria-pressed=true]').setAttribute('aria-pressed',false);
      b.setAttribute('aria-pressed',true);
    });
    $('code').oninput=e=>{e.target.value=e.target.value.replace(/\D/g,'').slice(0,6)};
    $('enter').onsubmit=e=>{
      e.preventDefault();
      code=$('code').value;
      if (/^\d{6}$/.test(code)) connect(false);
    };
    $('create').onclick=()=>connect(true);
  }
  function wait(number) {
    const url=new URL(location.href);
    url.hash=(ui.protocol?'care=':'room=')+number;
    const image=qr(0,'M');image.addData(url.href);image.make();
    modal('等待朋友加入',`<div class="waiting">
      <div class="roomCode">${number}</div>
      <div class="qr">${image.createSvgTag({cellSize:5,margin:15,scalable:true})}</div>
      <p id="connection" role="status">朋友掃碼或輸入房間碼，就會自動開打。</p>
      <div class="pair"><button class="mini" id="copy">${icon('copy')}複製連結</button>
      ${navigator.share?'<button class="mini" id="share">'+icon('share')+'分享邀請</button>':''}</div>
      <input id="fallback" readonly hidden aria-label="邀請網址">
    </div>`);
    $('copy').onclick=async()=>{
      try {
        await navigator.clipboard.writeText(url.href);
        if($('connection')) $('connection').textContent='邀請連結已複製，傳給朋友就能加入！';
      } catch {
        const box=$('fallback');
        if(!box)return;
        box.hidden=false;box.value=url.href;box.select();
      }
    };
    if ($('share')) $('share').onclick=async()=>{
      try {await navigator.share({title:'怪獸對打機',text:'來對打！房間碼 '+number,url:url.href})}
      catch(e){if(e.name!=='AbortError') $('copy')?.click()}
    };
  }
  function connect(isHost){
    hosting=isHost;
    modal(isHost?'建立房間':'加入對戰','<div class="waiting"><div class="loading"></div><p id="connection" role="status">正在連線…</p></div>');
    link=new Room({
      code:wait,
      status(s){if($('connection')) $('connection').textContent=s},
      match(players,seed,side){
        matched=true;
        ui.match(link,players,seed,side);
      },
      rival(){if(matched)ui.rival()},
      error(s){if(matched)ui.leave(s);else setup(s)}
    },ui.protocol);
    link.start(ui.myFighter(),hosting?'':code);
  }
  setup();
}
