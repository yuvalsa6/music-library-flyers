/* Cloud writes per hour (the free plan allows 20,000 a day). Two phones open, one plays, nobody controls: few writes.
   Then a controller attaches: the playing phone must keep the controller up to date. Counts writes made through the SDK
   (set/update/delete/add) plus REST chunk writes, over a measured window, scaled to one hour. */
const T=require('../lib');
const COUNT=()=>{window.__w={};const P=firebase.firestore.DocumentReference.prototype,C=firebase.firestore.CollectionReference.prototype;
  const tag=(path)=>String(path).split('/').slice(2,3)[0]||'?';
  ['set','update','delete'].forEach(m=>{const o=P[m];P[m]=function(){__w[tag(this.path)]=(__w[tag(this.path)]||0)+1;return o.apply(this,arguments)}});
  const oa=C.add;C.add=function(){__w[tag(this.path)]=(__w[tag(this.path)]||0)+1;return oa.apply(this,arguments)}};
(async()=>{await T.launch();const A=await T.phone('רמקול');await T.longSongs(A);const B=await T.phone('טלפון');
  await A.evaluate(COUNT);await B.evaluate(COUNT);
  await A.evaluate(()=>toggle(items.filter(i=>i.blob)[0]));
  /* a few everyday actions: queue edits and a drag-like save */
  await T.wait(A,3000);const WIN=60000;await A.evaluate(()=>{window.__w={}});await B.evaluate(()=>{window.__w={}});
  await A.evaluate(()=>{const L=items.filter(i=>i.blob);[1,2,3].forEach(k=>addQ(L[k],null));plist.reverse();saveLS();saveLS()});
  await T.wait(A,WIN);
  const idle={A:await A.evaluate(()=>__w),B:await B.evaluate(()=>__w)};
  const per=o=>Math.round(Object.values(o).reduce((a,b)=>a+b,0)*3600000/WIN);
  console.log('WRITES_IDLE '+JSON.stringify(idle)+' perHour A='+per(idle.A)+' B='+per(idle.B));
  T.check('playing, nobody controls: under 300 writes/hour on the playing phone',per(idle.A)<300,{perHour:per(idle.A),idle});
  T.check('queue edits do not rewrite library settings',!(idle.A.state>0),idle.A);
  /* now a controller attaches: the playing phone keeps it up to date */
  await B.evaluate(()=>{const id=[...devs.entries()].find(([k,d])=>d.name==='רמקול')[0];attach(id)});
  T.check('controller attached and live',await T.until(B,()=>remote&&rPlaying&&Date.now()-lastRecv<4000,15000)>=0);
  const press=async(want)=>{for(let k=0;k<2;k++){await B.evaluate(()=>{minAt=0;$('pp').click()});if(await T.until(A,w=>au.paused===w,10000,want)>=0)return k===0?'first':'second';await T.until(B,w=>rPlaying!==w,4000,want)}return 'no'};
  const p1=await press(true);T.check('pause from controller',p1!=='no',{p1,host:await A.evaluate(()=>({paused:au.paused,ctl:[...ctlFrom.keys()].length}))});
  const p2=await press(false);T.check('play from controller',p2!=='no',{p2});
  await T.wait(B,8000);T.check('controller still live after 8 s',await B.evaluate(()=>Date.now()-lastRecv<6000));
  await T.finish([A,B])})().catch(e=>{console.error(e);process.exit(1)});
