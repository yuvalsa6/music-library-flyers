/* v287: raising above the clipping limit without breaking the sound and without re-encoding: only the small pieces of the
   MP3 with a strong moment get less gain. The sheet says it is protected, or warns (⚠) when the protection could be heard
   (it never blocks). The result never clips, reaches the reference level, and "back to the original" gives the exact file,
   also from another phone (the list of pieces travels with the song). */
const T=require('../lib');const SHOT=process.env.SHOT;
(async()=>{await T.launch();const A=await T.phone('א',SHOT?{colorScheme:SHOT}:{});
  const ids=await A.evaluate(async()=>{await loadLame();const sr=44100,sec=12;
    const mk=f=>{const n=sr*sec,a=new Float32Array(n);for(let i=0;i<n;i++)a[i]=f(i);return a};
    const mp3=a=>{const e=new lamejs.Mp3Encoder(1,sr,128),I=new Int16Array(a.length);for(let i=0;i<a.length;i++)I[i]=Math.max(-32768,Math.min(32767,a[i]*32767));const p=[];for(let i=0;i<I.length;i+=1152*20){const m=e.encodeBuffer(I.subarray(i,i+1152*20));if(m.length)p.push(new Uint8Array(m))}const f=e.flush();if(f.length)p.push(new Uint8Array(f));return new Blob(p,{type:'audio/mpeg'})};
    const burst=every=>mk(i=>{const t=i/sr;return t%every<0.015?0.4*Math.sin(2*Math.PI*1200*t):0.1*Math.sin(2*Math.PI*330*t)});
    items.filter(i=>lvNorm(i.name).includes(lvNorm(LEVEL_REF))).forEach(i=>{i.name='אחר '+i.id});
    const L=items.filter(i=>i.blob),set=(it,name,blob)=>{it.name=name;it.blob=blob;it.ext='mp3';it.mime=blob.type;it.dur=sec;delete it.lufs;delete it.peak;delete it.lvl;delete it.ac;try{URL.revokeObjectURL(urls[it.id])}catch(e){}delete urls[it.id];put(it);putBlob(it);return it.id};
    const o={ref:set(L[0],'אורן וטלי טמפ',mp3(mk(i=>0.4*Math.sin(2*Math.PI*440*i/sr)))),few:set(L[1],'מעט מכות',mp3(burst(3))),many:set(L[2],'הרבה מכות',mp3(burst(0.25)))};
    window.__f=new Uint8Array(await items.find(i=>i.id===o.few).blob.arrayBuffer());render();return o});
  const typeDb=async v=>{await A.fill('.lvin',v);await A.press('.lvin','Enter');await T.wait(A,150)};
  const maxOf=u=>A.evaluate(async u=>{const X=await lvDec(new Uint8Array(await (await fetch(u)).arrayBuffer()));let m=0;for(const d of X)for(const v of d)m=Math.max(m,Math.abs(v));return +m.toFixed(3)},u);
  await A.evaluate(id=>levelSheet(items.find(i=>i.id===id)),ids.few);
  await T.until(A,()=>/חלש מ/.test(document.querySelector('.lvref').textContent),20000);
  T.check('suggestion goes all the way to the reference (above the limit, protected)',await A.evaluate(()=>/\(\u2066\+12 dB\u2069\)/.test((document.querySelector('.lvsug')||{}).textContent||'')),await A.evaluate(()=>(document.querySelector('.lvsug')||{}).textContent));
  await typeDb('12');
  T.check('above the limit: the sheet says the strong moments are protected (no warning)',await T.until(A,()=>/מוגנים, בלי שבירה/.test(document.querySelector('.lvw').textContent)&&!document.querySelector('.lvc .lvwarn'),20000)>=0,await A.evaluate(()=>document.querySelector('.lvw').textContent));
  if(SHOT){await T.wait(A,600);await A.screenshot({path:'/tmp/claude-0/s/166784728330/scratchpad/mp/pr-ok-'+SHOT+'.png'})}
  await A.evaluate(()=>document.querySelector('[data-p="new"]').click());
  await T.until(A,()=>{const e=levelSheet.P.el.song;return !e.paused&&e.currentTime>0.3},15000);
  const pu=await A.evaluate(()=>levelSheet.P.el.song.getAttribute('src'));
  T.check('listening plays the protected file: no clipping',(await maxOf(pu))<=0.99);
  await A.evaluate(()=>document.querySelector('.lvsave').click());
  await T.until(A,f=>items.some(i=>i.lvl&&i.rep===f)&&!document.querySelector('.bpov'),60000,ids.few);
  const s1=await A.evaluate(async f=>{const it=items.find(i=>i.lvl&&i.rep===f);const X=await lvDec(new Uint8Array(await it.blob.arrayBuffer()));let m=0;for(const d of X)for(const v of d)m=Math.max(m,Math.abs(v));
    const ml=await lvMeasure(it.blob),R=await lvMeasure(items.find(i=>i.name==='אורן וטלי טמפ').blob);return {id:it.id,db:it.lvl.db,mp3:it.lvl.mp3,red:(it.lvl.red||'').split(',').filter(Boolean).length,ext:it.ext,max:+m.toFixed(3),d:+(ml.lufs-R.lufs).toFixed(2)}},ids.few);
  T.check('saved +12 dB inside the MP3 (no re-encode), protected pieces kept',s1.db===12&&s1.mp3===true&&s1.ext==='mp3'&&s1.red>0&&s1.red<80,s1);
  T.check('saved file never clips',s1.max<=0.99,s1);
  T.check('saved file reaches the reference level (±1 dB)',Math.abs(s1.d)<=1,s1);
  /* another phone: back to the original with only the list of pieces (its recycle bin has nothing) */
  const B=await T.phone('ב');await T.until(B,id=>items.some(i=>i.id===id&&i.blob),60000,s1.id);
  await B.evaluate(id=>levelSheet(items.find(i=>i.id===id)),s1.id);await B.evaluate(()=>document.querySelector('.lvorig').click());
  await T.until(B,()=>items.some(i=>i.name==='מעט מכות'&&!i.lvl)&&!document.querySelector('.bpov'),60000);
  T.check('back to the original from another phone: the exact file',await B.evaluate(async f=>{const it=items.find(i=>i.name==='מעט מכות'&&!i.lvl);const b=new Uint8Array(await it.blob.arrayBuffer()),o=new Uint8Array(f);return b.length===o.length&&b.every((x,i)=>x===o[i])},[...await A.evaluate(()=>Array.from(__f))]));
  await B.close();
  await A.evaluate(id=>levelSheet(items.find(i=>i.id===id)),ids.many);
  await T.until(A,()=>/חלש מ/.test(document.querySelector('.lvref').textContent),20000);
  await typeDb('12');
  T.check('a song with many strong moments: warning ⚠ (not blocked)',await T.until(A,()=>{const w=document.querySelector('.lvc .lvwarn');return !!w&&/נשימות/.test(w.textContent)&&!document.querySelector('.lvsave').disabled},20000)>=0,await A.evaluate(()=>document.querySelector('.lvw,.lvc .lvwarn').textContent));
  if(SHOT){await T.wait(A,600);await A.screenshot({path:'/tmp/claude-0/s/166784728330/scratchpad/mp/pr-warn-'+SHOT+'.png'})}
  await A.evaluate(()=>document.querySelector('.lvx').click());
  /* v288: music with drums (strong moments everywhere, no steady stretch): the protection works and nothing clips */
  const dr=await A.evaluate(async()=>{const sr=44100,sec=15;let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647*2-1};
    const a=new Float32Array(sr*sec);for(let i=0;i<a.length;i++){const t=i/sr,b=t%0.5,b2=(t+0.25)%0.5;let v=0.6*Math.exp(-b*18)*Math.sin(2*Math.PI*(55+90*Math.exp(-b*30))*b)+0.12*Math.exp(-b2*25)*rnd()+0.03*Math.exp(-((t*4)%1)*40)*rnd();
      v+=0.06*(0.5+0.5*Math.sin(2*Math.PI*0.3*t))*(Math.sin(2*Math.PI*220*t)+Math.sin(2*Math.PI*277*t)+Math.sin(2*Math.PI*330*t));a[i]=v}
    const e=new lamejs.Mp3Encoder(1,sr,160),I=new Int16Array(a.length);for(let i=0;i<a.length;i++)I[i]=Math.max(-32768,Math.min(32767,a[i]*32767));const p=[];for(let i=0;i<I.length;i+=1152*20){const m=e.encodeBuffer(I.subarray(i,i+1152*20));if(m.length)p.push(new Uint8Array(m))}const f=e.flush();if(f.length)p.push(new Uint8Array(f));
    const u=new Uint8Array(await new Blob(p).arrayBuffer()),D=await lvDec(u);let pk=0;for(const x of D[0])pk=Math.max(pk,Math.abs(x));const M=Math.floor((20*Math.log10(0.98/pk)+0.05)/1.5);
    const pt=await lvProtect(u,M+3);let mx=null;if(pt&&pt.ok){const X=await lvDec(pt.out);mx=0;for(const x of X[0])mx=Math.max(mx,Math.abs(x))}
    return {M,ok:!!(pt&&pt.ok),why:pt&&pt.why,aud:pt&&pt.audible,stats:pt&&pt.stats,mx:mx&&+mx.toFixed(3)}});
  T.check('drums: protected 4.5 dB above the limit, nothing clips, no warning',dr.ok&&dr.mx<=0.99&&dr.aud===false,dr);
  await T.finish([A])})().catch(e=>{console.error(e);process.exit(1)});
