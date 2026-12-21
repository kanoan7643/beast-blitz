import {chromium} from 'playwright';
import {existsSync} from 'node:fs';
import {server} from '../serve.js';
export async function launch() {
  const options={headless:true};
  const exe = [process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p=>p && existsSync(p));
  if (exe) options.executablePath=exe;
  const browser=await chromium.launch(options);
  const app=server();
  await new Promise(r=>app.listen(0,'127.0.0.1',r));
  const url=process.env.GAME_URL||'http://127.0.0.1:'+app.address().port+'/';
  const errors=[];
  async function page(width=390,height=844) {
    const tab=await browser.newPage({viewport:{width,height},hasTouch:width<800,isMobile:width<800,locale:'zh-TW',deviceScaleFactor:1});
    tab.setDefaultTimeout(28000);
    tab.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
    tab.on('console',m=>{if(m.type()==='error') console.warn(m.text().slice(0,200))});
    await tab.goto(url,{waitUntil:'load'});
    return tab;
  }
  return {browser,app,page,url,errors,async close(){await browser.close();app.close()}};
}
