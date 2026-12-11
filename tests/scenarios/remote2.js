/* Remote control when the playing phone goes away: the controller shows "no answer", tapping a song there plays locally
   (with sound: not muted, not the silent placeholder), and a returning playing phone is picked up again. */
const T=require('../lib');
(async()=>{await T.launch();let A=await T.phone('רמקול');await T.longSongs(A);const B=await T.phone('טלפון');await T.longSongs(B);
  await A.evaluate(()=>devBeat());await B.evaluate(()=>devBeat());await T.wait(B,1500);
  await A.evaluate(()=>toggle(items.filter(i=>i.blob)[0]));await T.wait(A,1200);
  await B.evaluate(()=>{const id=[...devs.entries()].find(([k,d])=>d.name==='רמקול')[0];attach(id)});
  T.check('attached',await T.until(B,()=>remote&&rPlaying,15000)>=0);
  await A.ctx.close();
  T.check('controller shows no answer',await T.until(B,()=>/אין תגובה/.test(($('u4st')||{}).textContent||''),20000)>=0);
  await T.wait(B,3000);await B.evaluate(()=>toggle(items.filter(i=>i.blob)[2]));await T.wait(B,1500);
  const st=await B.evaluate(()=>({remote:!!remote,playing:!au.paused,muted:au.muted,silent:isSilentSrc()}));
  T.check('plays locally with sound',!st.remote&&st.playing&&!st.muted&&!st.silent,st);
  await B.evaluate(()=>au.pause());
  A=await T.phone('רמקול');await T.longSongs(A);await A.evaluate(()=>{devBeat();toggle(items.filter(i=>i.blob)[1])});
  await B.evaluate(()=>{const id=[...devs.entries()].filter(([k,d])=>d.name==='רמקול').sort((a,b)=>(b[1].t||0)-(a[1].t||0))[0][0];attach(id)});
  T.check('control works with the new playing phone',await T.until(B,()=>remote&&rPlaying&&Date.now()-lastRecv<5000,20000)>=0);
  await T.finish([A,B])})().catch(e=>{console.error(e);process.exit(1)});
