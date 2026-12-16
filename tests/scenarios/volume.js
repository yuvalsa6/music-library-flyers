/* v279: no Web Audio "volume route". A controlled iPhone keeps playing normally at full volume (the controller shows a
   note instead of the slider); a controlled Android phone lowers its volume the regular way (10%-100%). */
const T=require('../lib');const {devices}=require('playwright');
async function pair(A,B,name){await A.evaluate(()=>devBeat());await B.evaluate(()=>devBeat());await T.wait(B,1500);
  await A.evaluate(()=>{unlockAcx();toggle(items.filter(i=>i.blob)[0])});await T.wait(A,1200);
  await B.evaluate(n=>{const id=[...devs.entries()].find(([k,d])=>d.name===n)[0];attach(id)},name);
  return await T.until(B,()=>remote&&target&&rPlaying,15000)>=0}
const setVol=(B,v)=>B.evaluate(v=>{const e=$('devvol');e.value=String(v);e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'))},v);
(async()=>{await T.launch();
  const A=await T.phone('אייפון רמקול');await T.longSongs(A);const B=await T.phone('שולט');
  T.check('controller attached to iPhone',await pair(A,B,'אייפון רמקול'));
  T.check('slider goes up to 100% only',await B.evaluate(()=>$('devvol').max==='100'&&$('lvol').max==='100'));
  await setVol(B,70);await T.wait(A,2500);
  T.check('iPhone: no volume route after a remote volume change',await A.evaluate(()=>!gainOn&&!GN&&VOL===1),await A.evaluate(()=>({g:gainOn,VOL})));
  T.check('iPhone keeps playing',await A.evaluate(async()=>{const t=au.currentTime;await new Promise(r=>setTimeout(r,1200));return !au.paused&&au.currentTime>t+0.5}));
  T.check('controller shows the iPhone note instead of the slider',await T.until(B,()=>$('devvolw').classList.contains('nv')&&getComputedStyle($('devvol')).display==='none',8000)>=0);
  await B.evaluate(()=>{$('pp').click()});await T.wait(A,1500);await B.evaluate(()=>{$('pp').click()});await T.wait(A,1500);
  T.check('iPhone: pause/play from the controller, still no route',await A.evaluate(()=>!au.paused&&!gainOn));
  const C=await T.phone('אנדרואיד רמקול',{...devices['Pixel 7'],deviceScaleFactor:1});await T.longSongs(C);
  await B.evaluate(()=>{try{detach()}catch(e){}});await T.wait(B,1000);
  T.check('controller attached to Android',await pair(C,B,'אנדרואיד רמקול'));
  await setVol(B,60);
  T.check('Android: volume lowered the regular way',await T.until(C,()=>Math.abs(NVD.get.call(au)-0.6)<0.02&&!gainOn,8000)>=0,await C.evaluate(()=>({v:NVD.get.call(au),g:gainOn,VOL})));
  T.check('controller shows the slider for Android',await T.until(B,()=>!$('devvolw').classList.contains('nv')&&getComputedStyle($('devvol')).display!=='none',8000)>=0);
  await setVol(B,100);await T.wait(C,1500);
  T.check('Android: back to 100%',await C.evaluate(()=>Math.abs(NVD.get.call(au)-1)<0.01&&!gainOn));
  await T.finish([A,B,C])})().catch(e=>{console.error(e);process.exit(1)});
