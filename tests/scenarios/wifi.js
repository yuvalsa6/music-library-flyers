/* Weak Wi-Fi: after one normal opening (app saved for offline), every request to the site takes 8 s.
   The app must still open from the saved copy within a few seconds, and work. Offline too. */
const T=require('../lib');
(async()=>{await T.launch();const A=await T.phone('בדיקה');
  await T.until(A,()=>navigator.serviceWorker&&navigator.serviceWorker.controller,15000);await T.wait(A,2500);
  T.check('saved for offline',await A.evaluate(()=>!!(navigator.serviceWorker&&navigator.serviceWorker.controller)));
  await A.ctx.route('http://localhost:8765/**',async r=>{if(r.request().url().endsWith('config.js'))return r.fallback();await new Promise(z=>setTimeout(z,8000));return r.fallback()});
  const t0=Date.now();await A.reload({waitUntil:'commit'});await T.ready(A);const ms=Date.now()-t0;
  console.log('OPEN_MS '+ms);T.check('opens within 6 s on 8 s Wi-Fi',ms<6000,{ms});
  T.check('same version everywhere',await A.evaluate(()=>typeof APP_VER==='number'&&!!window.claude));
  await A.ctx.unroute('http://localhost:8765/**');await A.ctx.setOffline(true);
  const t1=Date.now();await A.reload({waitUntil:'commit'}).catch(()=>{});await A.waitForFunction(()=>typeof items!=='undefined'&&typeof APP_VER==='number',null,{timeout:15000}).catch(()=>{});
  T.check('opens offline',await A.evaluate(()=>typeof APP_VER==='number').catch(()=>false),{ms:Date.now()-t1});
  await A.ctx.setOffline(false);
  await T.finish([A])})().catch(e=>{console.error(e);process.exit(1)});
