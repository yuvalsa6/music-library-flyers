/* v281: the bar never jumps on a tap; only dragging the progress line moves it (mini player and open player). */
const T=require('../lib');
(async()=>{await T.launch();const A=await T.phone('פס');await T.longSongs(A);
  await A.evaluate(()=>{loadItem(items.filter(i=>i.blob)[0]);au.play()});await T.wait(A,1500);
  await A.evaluate(()=>{au.currentTime=60});await T.wait(A,800);
  for(const mode of ['mini','open']){
    await A.evaluate(m=>setMin(m==='mini'),mode);await T.wait(A,1200);
    const g=await A.evaluate(()=>{const s=$('sk');const b=s.getBoundingClientRect(),c=$('player').querySelector('.wcur').getBoundingClientRect();return {l:b.left,w:b.width,y:b.top+b.height/2,cx:c.left+c.width/2}});
    const t0=await A.evaluate(()=>au.currentTime);
    const far=g.cx>g.l+g.w/2?g.l+30:g.l+g.w-30;
    await A.mouse.click(far,g.y);await T.wait(A,900);
    const t1=await A.evaluate(()=>au.currentTime);
    T.check(mode+': a tap away from the line does not jump',Math.abs(t1-t0)<3&&t1>=t0,{t0,t1});
    T.check(mode+': still playing, player not moved',await A.evaluate(m=>!au.paused&&$('player').classList.contains('min')===(m==='mini'),mode));
    await A.mouse.click(g.cx+2,g.y);await T.wait(A,900);
    const t2=await A.evaluate(()=>au.currentTime);
    T.check(mode+': a tap on the line alone does not jump',Math.abs(t2-t1)<3&&t2>=t1,{t1,t2});
    const c2=await A.evaluate(()=>{const c=$('player').querySelector('.wcur').getBoundingClientRect();return c.left+c.width/2});
    await A.mouse.move(c2,g.y);await A.mouse.down();for(let i=1;i<=10;i++){await A.mouse.move(c2+i*12*(c2>g.l+g.w/2?-1:1),g.y);await T.wait(A,30)}await A.mouse.up();await T.wait(A,1200);
    const t3=await A.evaluate(()=>au.currentTime);
    T.check(mode+': dragging the line moves it',Math.abs(t3-t2)>8,{t2,t3});
    await A.evaluate(()=>{au.currentTime=60});await T.wait(A,800)}
  await T.finish([A])})().catch(e=>{console.error(e);process.exit(1)});
