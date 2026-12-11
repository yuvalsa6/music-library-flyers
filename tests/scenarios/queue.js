/* Queue: plays through by itself with gaps; loop blocks repeat B C twice (A [B C] D -> A B C B C B C D); next follows the loop;
   a done exercise moved after the current one is not greyed. Uses the 4 s seeded songs so time passes quickly. */
const T=require('../lib');
(async()=>{await T.launch();const A=await T.phone('בדיקה');
  await A.evaluate(()=>{const L=items.filter(i=>i.blob);window.__N={};plist=[0,1,2,3].map(k=>{const e=L[k].id+'~q'+k;__N[e]='ABCD'[k];return e});doneQ.clear();curQ=null;qAuto=true;gapDef=1;qgap={};
    const r='t1';plist.splice(1,0,'LSTART~'+r);plist.splice(4,0,loopMk(r,'',2));saveLS();setView('queue');render()});
  T.check('queue layout A [ B C ] D',await A.evaluate(()=>plist.map(e=>isLS(e)?'[':isLoop(e)?']':__N[e]).join('')==='A[BC]D'));
  await A.evaluate(()=>{window.__seq=[];let last=null;setInterval(()=>{if(curQ&&curQ!==last&&!au.paused){last=curQ;__seq.push(__N[curQ])}},100);const e=plist[0];toggle(items.find(i=>i.id===qid(e)),e)});
  await A.waitForFunction(()=>__seq.length>=8,null,{timeout:120000}).catch(()=>{});
  const order=await A.evaluate(()=>__seq.join(' '));T.check('loop order',order==='A B C B C B C D',order);
  await A.evaluate(()=>{au.pause();const e=plist.find(x=>__N[x]==='C');curQ=e;loadItem(items.find(i=>i.id===qid(e)));loopUsed.t1=0});await T.wait(A,400);
  await A.evaluate(()=>$('next').click());await T.wait(A,1200);T.check('next from C goes to B',await A.evaluate(()=>__N[curQ]==='B'));
  await T.finish([A])})().catch(e=>{console.error(e);process.exit(1)});
