import {CARE_KEY,newNest,parseNest} from './care-engine.js';

// The storage key is stable across app releases. Never replace an unknown save on load.
export function openSave(storage) {
  const backup=CARE_KEY+'-backup';
  let value=newNest(),last=null,problem='',blocked=false,volatile=false;
  try {last=storage.getItem(CARE_KEY)} catch {volatile=true}
  if(last!==null) {
    try {value=parseNest(last)}
    catch {
      blocked=true;
      problem='原存檔格式無法讀取，已保留原檔。請從存檔管理匯入備份。';
      try {value=parseNest(storage.getItem(backup))} catch {}
    }
  }
  function commit(next,manual=false){
    if(blocked&&!manual) throw new Error(problem);
    const clean=parseNest(next);
    const text=JSON.stringify(clean);
    if(!volatile) {
      try {
        const raw=storage.getItem(CARE_KEY);
        if(!manual&&last!==raw){
          problem='另一個分頁已更新進度，請重新整理後繼續。';
          blocked=true;
          throw new Error(problem);
        }
        if(raw && manual)storage.setItem(backup,raw);
        storage.setItem(CARE_KEY,text);
        last=text;
      }catch(err){
        if(blocked&&!manual)throw err;
        if(manual)throw new Error('無法寫入存檔，原進度已保留。');
        volatile=true;
      }
    }
    blocked=false;problem='';value=clean;
  }
  return {
    get data(){return value},
    get status(){return problem||(volatile?'瀏覽器未開放儲存，請匯出存檔。':'')},
    change(fn){
      const copy=parseNest(value);
      const result=fn(copy);
      commit(copy);
      return result;
    },
    restore(input){commit(parseNest(input),true)},
    backup(){try{return storage.getItem(backup)}catch{return null}},
    export(){return blocked&&last?last:JSON.stringify(value,null,2)}
  };
}
