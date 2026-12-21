import {isFighter} from './engine.js?v=2';
import './vendor/peer.min.js';

const quickProtocol = {prefix:'beast-blitz-fast2-',valid:isFighter,copy:({id,lv})=>({id,lv})};
export const randomInt = () => crypto.getRandomValues(new Uint32Array(1))[0];
const randomKey = () => Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');
async function commitment(protocol,n,fighter,key) {
  const msg = [protocol.prefix,n,JSON.stringify(protocol.copy(fighter)),key].join('/');
  const hash = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(msg));
  return Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('');
}

export class Room {
  constructor(events,protocol=quickProtocol) {
    this.protocol=protocol;
    this.events=events;
    this.closed=false;
    this.round=1;
    this.retries=0;
  }
  start(fighter,code='') {
    if (!window.RTCPeerConnection || !crypto.subtle) return this.fail('請用新版 Safari 或 Chrome 開啟遊戲網址。');
    if (!this.protocol.valid(fighter) || (code && !/^\d{6}$/.test(code))) return this.fail('請輸入 6 位數的房間碼。');
    const {prefix}=this.protocol;
    this.initial=fighter;
    this.host=!code;
    this.code=code || String(100000+randomInt()%900000);
    const peer=this.peer=new window.Peer(prefix+(code?'guest-'+randomKey():this.code),{secure:true,debug:0});
    this.timeout('連線逾時，請確認網路或換個網路重試。',18000);
    peer.on('open',()=>{
      if (this.closed || peer!==this.peer || this.conn) return;
      if (this.host) {
        clearTimeout(this.timer);
        this.events.code(this.code);
      } else {
        this.bind(peer.connect(prefix+code,{reliable:true,serialization:'json'}));
      }
    });
    peer.on('connection',conn=>{
      if (!this.host || this.conn || this.closed) {
        conn.on('open',()=>{conn.send({type:'full'});setTimeout(()=>conn.close(),300);});
      } else this.bind(conn);
    });
    peer.on('error',err=>{
      if (peer!==this.peer || this.closed || this.conn?.open) return;
      if (err.type==='unavailable-id' && this.host && this.retries++<3) {
        peer.destroy();
        this.start(fighter);
        return;
      }
      this.fail(err.type==='peer-unavailable'?'找不到房間，請確認雙方模式相同、房間碼正確且房主在線。':'暫時無法連線，請換個網路重試。');
    });
    peer.on('disconnected',()=>{
      if (peer!==this.peer || this.closed || this.conn?.open) return;
      this.timeout('配對服務已中斷，請重新建立或加入房間。',12000);
      if (!peer.destroyed && peer.disconnected) peer.reconnect();
    });
  }
  timeout(message,ms=15000) {
    clearTimeout(this.timer);
    this.timer=setTimeout(()=>this.fail(message),ms);
  }
  bind(conn) {
    this.conn=conn;
    this.timeout('連不上對方，請確認兩邊都在線，或切換 Wi-Fi 與行動網路。',22000);
    conn.on('open',()=>{
      if (this.closed) return;
      this.events.status('同步怪獸資料中…');
      this.lastSeen=Date.now();
      this.ping=setInterval(()=>{
        if (Date.now()-this.lastSeen>45000) this.fail('對方已離線。');
        else this.send({type:'ping'});
      },5000);
      this.ready(this.initial);
    });
    conn.on('data',m=>this.receive(m).catch(()=>this.fail('對戰資料不一致，請重新開房。')));
    conn.on('error',()=>this.fail('網路連線中斷，請重新開房。'));
    conn.on('close',()=>this.fail('對方已離開房間。'));
  }
  send(m) {
    if (!this.closed && this.conn?.open) this.conn.send({...m,n:this.round});
  }
  // Both phones lock in a fresh random contribution before either contribution is revealed.
  async ready(fighter) {
    if (this.closed || this.mine || !this.protocol.valid(fighter)) return;
    this.mine=this.protocol.copy(fighter);
    this.key=randomKey();
    const digest=await commitment(this.protocol,this.round,this.mine,this.key);
    this.send({type:'lock',fighter:this.mine,digest});
    this.locked=true;
    this.reveal();
  }
  reveal() {
    if (!this.locked || !this.other || this.sent) return;
    this.sent=true;
    this.timeout('同步逾時，請重新開房。');
    this.send({type:'key',key:this.key});
  }
  async receive(m) {
    if (this.closed || !m || typeof m!=='object') return;
    this.lastSeen=Date.now();
    if (m.type==='full') return this.fail('這間房已滿，請朋友另開一間。');
    if (m.n!==this.round || m.type==='ping') return;
    if (m.type==='lock' && !this.other && this.protocol.valid(m.fighter) && /^[a-f0-9]{64}$/.test(m.digest)) {
      this.other=this.protocol.copy(m.fighter);
      this.digest=m.digest;
      this.events.rival?.();
      this.reveal();
    } else if (m.type==='key' && this.sent && !this.checking && /^[a-f0-9]{32}$/.test(m.key)) {
      this.checking=true;
      if (this.digest!==await commitment(this.protocol,this.round,this.other,m.key)) return this.fail('對戰資料不一致，請重新開房。');
      this.seed=(parseInt(this.key.slice(0,8),16)^parseInt(m.key.slice(0,8),16))>>>0;
      this.send({type:'go'});
      this.launch();
    } else if (m.type==='go' && this.sent) {
      this.go=true;
      this.launch();
    }
  }
  launch() {
    if (this.closed || !this.go || this.seed===undefined) return;
    clearTimeout(this.timer);
    const fighters=this.host?[this.mine,this.other]:[this.other,this.mine];
    const seed=this.seed;
    this.round++;
    this.other=this.mine=this.seed=undefined;
    this.checking=this.go=this.locked=this.sent=false;
    this.events.match(fighters,seed,this.host?0:1);
  }
  fail(message) {
    if (this.closed) return;
    this.close();
    this.events.error(message);
  }
  close() {
    this.closed=true;
    clearInterval(this.ping);
    clearTimeout(this.timer);
    this.conn?.close();
    this.peer?.destroy();
  }
}
