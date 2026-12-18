/* Mini player: "back 3 s" and "next" sit far enough from play/pause (v278); three rows: song name, buttons, bar,
   with room between the buttons and the bar (v280). */
const T=require('../lib');
(async()=>{await T.launch();const A=await T.phone('מיני');await T.longSongs(A);
  await A.evaluate(()=>{loadItem(items.filter(i=>i.blob)[0]);au.play()});await T.wait(A,1500);
  await A.evaluate(()=>setMin(true));await T.wait(A,900);
  const r=await A.evaluate(()=>['u4b3','pp','next'].map(id=>{const q=$(id).getBoundingClientRect();return {id,l:q.left,r:q.right,w:q.width,h:q.height,vis:!!$(id).offsetParent}}));
  T.check('three buttons shown',r.every(b=>b.vis),r);
  T.check('buttons at least 44px',r.every(b=>b.w>=44&&b.h>=44),r);
  T.check('gap of 14px+ on both sides of play/pause',r[1].l-r[0].r>=14&&r[2].l-r[1].r>=14,r);
  const L=await A.evaluate(()=>{const g=e=>e.getBoundingClientRect(),P=document.querySelector('#player.min');return {h:g(P.querySelector('.phead')),pp:g($('pp')),s:g(P.querySelector('.seek'))}});
  T.check('song name above the buttons',L.h.bottom<=L.pp.top+1,L);
  T.check('bar below the buttons with room between',L.s.top-L.pp.bottom>=12,L);
  T.check('buttons centered',Math.abs((L.pp.left+L.pp.right)/2-(L.s.left+L.s.right)/2)<12,L);
  await A.setViewportSize({width:375,height:667});await T.wait(A,600);
  const tw=await A.evaluate(()=>{const P=$('player');const c=[...P.querySelectorAll('*')].filter(e=>e.offsetParent&&e.children.length===0&&(e.textContent||'').includes(cur().name));return c.map(e=>Math.round(e.getBoundingClientRect().width))});await A.screenshot({path:'/tmp/claude-0/s/166784728330/scratchpad/mp/small.png'});
  T.check('song name still visible on a small phone',tw.some(w=>w>100),tw);
  await T.finish([A])})().catch(e=>{console.error(e);process.exit(1)});
