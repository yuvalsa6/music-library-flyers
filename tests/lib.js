/* Shared helpers for the scenarios. The app runs against the emulator with the demo library (DEMO-DEMO-DEMO). */
const {chromium,devices}=require('playwright');
const CFG="window.FIREBASE_CONFIG={apiKey:'demo',projectId:'demo-lib',authDomain:'x',appId:'1:1:web:1'};window.FIREBASE_EMULATOR={host:'localhost'};";
const URL0='http://localhost:8765/#code=DEMO-DEMO-DEMO';
let browser=null;
async function launch(){browser=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});return browser}
/* a "phone" with its own storage; name = device name shown in remote control */
async function phone(name,opt={}){const c=await browser.newContext({...devices['iPhone 13'],deviceScaleFactor:1,...opt});
  await c.route('**/config.js',x=>x.fulfill({contentType:'application/javascript',body:CFG+(opt.extraCfg||'')}));
  await c.addInitScript(n=>{try{localStorage.setItem('devname',n);localStorage.setItem('devnamed','1');localStorage.setItem('seenVer','999')}catch(e){}},name);
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));p.ctx=c;await p.goto(URL0);await ready(p);
  await p.addStyleTag({content:'.firebase-emulator-warning{display:none!important}'});return p}
const ready=p=>p.waitForFunction(()=>typeof items!=='undefined'&&items.length>=24&&items.filter(i=>i.blob).length>=20&&typeof D!=='undefined'&&D,null,{timeout:90000});
const wait=(p,ms)=>p.waitForTimeout(ms);
async function until(p,fn,ms=15000,arg){const t0=Date.now();while(Date.now()-t0<ms){if(await p.evaluate(fn,arg).catch(()=>false))return Date.now()-t0;await wait(p,200)}return -1}
/* long synthetic songs (the seeded ones are 4 s) for tests that need time to pass */
async function longSongs(p,idx=[0,1,2,3,4,5],sec=300){await p.evaluate(([idx,sec])=>{const sr=8000,n=sr*sec,buf=new ArrayBuffer(44+n),v=new DataView(buf);const w=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};w(0,'RIFF');v.setUint32(4,36+n,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sr,true);v.setUint32(28,sr,true);v.setUint16(32,1,true);v.setUint16(34,8,true);w(36,'data');v.setUint32(40,n,true);for(let i=0;i<n;i++)v.setUint8(44+i,128+Math.round(30*Math.sin(i/9)));
  const L=items.filter(i=>i.blob);idx.forEach(k=>{const it=L[k];it.blob=new Blob([buf],{type:'audio/wav'});it.dur=sec;try{URL.revokeObjectURL(urls[it.id])}catch(e){}delete urls[it.id]})},[idx,sec])}
/* assertions: collect, print, exit non-zero on failure */
const results=[];function check(name,ok,info){results.push({name,ok:!!ok,info});console.log((ok?'PASS ':'FAIL ')+name+(ok?'':' '+String(JSON.stringify(info===undefined?null:info)).slice(0,400)))}
async function finish(pages=[]){const errs=pages.flatMap(p=>p.errs||[]);check('no page errors',errs.length===0,errs);await browser.close();const bad=results.filter(r=>!r.ok);console.log(`== ${results.length-bad.length}/${results.length} passed`);process.exit(bad.length?1:0)}
module.exports={launch,phone,ready,wait,until,longSongs,check,finish};
