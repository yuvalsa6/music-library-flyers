/* Remote control between two phones: attach, pause/play from the controller, the controller follows song changes,
   and the controller reconnects by itself after reopening. */
const T=require('../lib');
(async()=>{await T.launch();const A=await T.phone('רמקול');await T.longSongs(A);const B=await T.phone('טלפון');
  await A.evaluate(()=>devBeat());await B.evaluate(()=>devBeat());await T.wait(B,1500);
  await A.evaluate(()=>toggle(items.filter(i=>i.blob)[0]));await T.wait(A,1200);
  await B.evaluate(()=>{const id=[...devs.entries()].find(([k,d])=>d.name==='רמקול')[0];attach(id)});
  T.check('controller attached',await T.until(B,()=>remote&&target&&rPlaying,15000)>=0);
  await B.evaluate(()=>{minAt=0;$('pp').click()});T.check('pause from controller',await T.until(A,()=>au.paused,8000)>=0);
  await B.evaluate(()=>{minAt=0;$('pp').click()});T.check('play from controller',await T.until(A,()=>!au.paused,8000)>=0);
  await A.evaluate(()=>toggle(items.filter(i=>i.blob)[1]));
  T.check('controller follows song change',await T.until(B,n=>(items.find(i=>i.id===curId)||{}).id===n,10000,await A.evaluate(()=>curId))>=0);
  await B.evaluate(()=>sessionStorage.clear());await B.reload();await T.ready(B);
  T.check('controller back in control after reopening',await T.until(B,()=>remote&&target,10000)>=0);
  await T.finish([A,B])})().catch(e=>{console.error(e);process.exit(1)});
