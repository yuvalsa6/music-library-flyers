/* v283-284: "עוצמת השיר" sheet (song ⋯ menu): starts at 0, shows how the song compares to "אורן וטלי טמפ", +/- in 1 dB steps or a
   typed number; in an MP3 always multiples of 1.5 dB, written in the file without re-encoding (5.2 -> 4.5); a WAV moves 1 dB,
   preview on this phone (changed / original / reference), save into the file, a second change adds up, and
   "back to the original" restores the original MP3 byte for byte (and a re-encoded WAV from the recycle bin). */
const T=require('../lib');const SHOT=process.env.SHOT;
(async()=>{await T.launch();const A=await T.phone('א',SHOT?{colorScheme:SHOT}:{});
  const ids=await A.evaluate(async()=>{await loadLame();
    const sr=44100,sec=20,tone=(amp,f)=>{const n=sr*sec,a=new Float32Array(n);for(let i=0;i<n;i++)a[i]=amp*Math.sin(2*Math.PI*f*i/sr)*(0.7+0.3*Math.sin(i/sr*3));return a};
    const mp3=a=>{const e=new lamejs.Mp3Encoder(1,sr,128),I=new Int16Array(a.length);for(let i=0;i<a.length;i++)I[i]=Math.max(-32768,Math.min(32767,a[i]*32767));const p=[];for(let i=0;i<I.length;i+=1152*20){const m=e.encodeBuffer(I.subarray(i,i+1152*20));if(m.length)p.push(new Uint8Array(m))}const f=e.flush();if(f.length)p.push(new Uint8Array(f));return new Blob(p,{type:'audio/mpeg'})};
    const wav=a=>{const n=a.length,b=new ArrayBuffer(44+n*2),v=new DataView(b),w=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};w(0,'RIFF');v.setUint32(4,36+n*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*2,true);for(let i=0;i<n;i++)v.setInt16(44+i*2,Math.max(-32768,Math.min(32767,a[i]*32767)),true);return new Blob([b],{type:'audio/wav'})};
    const L=items.filter(i=>i.blob),set=(it,name,blob,ext)=>{it.name=name;it.blob=blob;it.ext=ext;it.mime=blob.type;it.dur=sec;delete it.lufs;delete it.peak;delete it.lvl;delete it.ac;try{URL.revokeObjectURL(urls[it.id])}catch(e){}delete urls[it.id];put(it);putBlob(it);return it.id};
    /* earlier scenarios in the same run may leave another song with the reference name: rename it so there is one reference */
    items.filter(i=>lvNorm(i.name).includes(lvNorm(LEVEL_REF))).forEach(i=>{i.name='אחר '+i.id});
    const r=set(L[0],'אורן וטלי טמפ',mp3(tone(0.4,440)),'mp3'),q=set(L[1],'שיר שקט',mp3(tone(0.1,330)),'mp3'),w=set(L[2],'שיר חזק',wav(tone(0.6,550)),'wav'),x=set(L[3],'שיר מדויק',mp3(tone(0.12,300)),'mp3');
    window.__o=new Uint8Array(await items.find(i=>i.id===q).blob.arrayBuffer());window.__x=new Uint8Array(await items.find(i=>i.id===x).blob.arrayBuffer());render();return {r,q,w,x}});
  const typeDb=async v=>{await A.fill('.lvin',v);await A.press('.lvin','Enter');await T.wait(A,150)};const val=()=>A.evaluate(()=>document.querySelector('.lvin').value);
  const sheet=id=>A.evaluate(id=>levelSheet(items.find(i=>i.id===id)),id);
  await sheet(ids.q);
  T.check('sheet opens at 0 dB, save disabled',await A.evaluate(()=>document.querySelector('.lvin').value==='0'&&document.querySelector('.lvsave').disabled));
  T.check('shows how much weaker than the reference',await T.until(A,()=>/חלש מ/.test(document.querySelector('.lvref').textContent)&&!!document.querySelector('.lvsug'),20000)>=0,await A.evaluate(()=>document.querySelector('.lvref').textContent));
  await A.evaluate(()=>{const p=document.querySelector('[data-d="1"]');p.click();p.click()});
  T.check('MP3: + twice = +3 dB (steps of 1.5), save enabled',await val()==='+3'&&await A.evaluate(()=>!document.querySelector('.lvsave').disabled),await val());
  await typeDb('3');T.check('typed 3 = +3 dB, no rounding note',await val()==='+3'&&await A.evaluate(()=>document.querySelector('.lvenc').hidden),await val());
  T.check('no horizontal overflow at phone width',await A.evaluate(()=>document.querySelector('.lvc').scrollWidth<=document.querySelector('.lvc').clientWidth+1));
  if(SHOT){await T.wait(A,600);}if(SHOT)await A.screenshot({path:'/tmp/claude-0/s/166784728330/scratchpad/mp/lv-'+SHOT+'.png'});
  const on=()=>A.evaluate(()=>[...document.querySelectorAll('.lvpl button.on')].map(b=>b.dataset.p).join(','));
  await A.evaluate(()=>document.querySelector('[data-p="new"]').click());
  T.check('listen: the changed version plays',await T.until(A,()=>!!document.querySelector('[data-p="new"].on')&&ACX&&ACX.state==='running',10000)>=0,await on());
  const t1=await A.evaluate(()=>document.querySelector('.lvt0').textContent);await T.wait(A,1300);
  await A.evaluate(()=>document.querySelector('[data-p="orig"]').click());await T.wait(A,400);
  T.check('switch to the original keeps the point',await on()==='orig'&&await A.evaluate(t=>document.querySelector('.lvt0').textContent!=='0:00',t1));
  await A.evaluate(()=>document.querySelector('[data-p="ref"]').click());
  T.check('listen to the reference',await T.until(A,()=>!!document.querySelector('[data-p="ref"].on'),30000)>=0);
  await A.evaluate(()=>document.querySelector('[data-p="ref"]').click());await T.wait(A,300);
  T.check('tap again stops',await on()==='');
  await A.evaluate(()=>document.querySelector('.lvsave').click());
  const n1=await T.until(A,q=>{const it=items.find(i=>i.lvl&&i.rep===q);return !!it&&!document.querySelector('.bpov')},30000,ids.q);
  const r1=await A.evaluate(async q=>{const it=items.find(i=>i.lvl&&i.rep===q);const m=await lvMeasure(it.blob),o=await lvMeasure(new Blob([__o]));return {id:it.id,db:it.lvl.db,d:m.lufs-o.lufs,ext:it.ext}},ids.q);
  T.check('saved: +3 dB in the file (MP3 stays MP3)',n1>=0&&r1.db===3&&Math.abs(r1.d-3)<0.4&&r1.ext==='mp3',r1);
  T.check('menu shows the change',await A.evaluate(id=>{itemMenu(items.find(i=>i.id===id),null,null,null);const t=[...document.querySelectorAll('.pkov .aso')].some(x=>/עוצמת השיר/.test(x.textContent)&&/שונתה ב-.?\+3 dB/.test(x.textContent));document.querySelectorAll('.pkov').forEach(x=>x.remove());return t},r1.id));
  await sheet(r1.id);
  T.check('reopened: starts at 0 again, says already changed, offers back to original',await A.evaluate(()=>document.querySelector('.lvin').value==='0'&&/כבר שונה ב-.?\+3 dB/.test(document.querySelector('.lvn').textContent)&&!!document.querySelector('.lvorig')));
  await typeDb('1.5');await A.evaluate(()=>document.querySelector('.lvsave').click());
  await T.until(A,q=>items.some(i=>i.lvl&&i.lvl.db===4.5&&i.rep===q)&&!document.querySelector('.bpov'),30000,ids.q);
  const r2=await A.evaluate(([q,p])=>{const it=items.find(i=>i.lvl&&i.rep===q);return it?{id:it.id,db:it.lvl.db,mp3:it.lvl.mp3,prev:it.prev,origKept:!!trashGet()[q],midKept:!!trashGet()[p]}:null},[ids.q,r1.id]);
  T.check('second change adds up (+4.5 dB), original stays the base',!!r2&&r2.db===4.5&&r2.mp3===true&&r2.prev===r1.id&&r2.origKept&&!r2.midKept,r2);
  await sheet(r2.id);await A.evaluate(()=>document.querySelector('.lvorig').click());
  await T.until(A,q=>items.some(i=>i.rep&&!i.lvl&&i.name==='שיר שקט')&&!document.querySelector('.bpov'),30000,ids.q);
  T.check('back to the original: same bytes as before',await A.evaluate(async()=>{const it=items.find(i=>i.name==='שיר שקט');if(!it||it.lvl)return false;const b=new Uint8Array(await it.blob.arrayBuffer());return b.length===__o.length&&b.every((x,i)=>x===__o[i])}));
  await sheet(ids.x);await typeDb('5,2');
  if(SHOT){await T.wait(A,800);await A.screenshot({path:'/tmp/claude-0/s/166784728330/scratchpad/mp/lv52-'+SHOT+'.png'})}
  T.check('typed 5,2 -> rounded to +4.5 dB (nearest multiple of 1.5), with a note',await val()==='+4.5'&&await A.evaluate(()=>!document.querySelector('.lvenc').hidden),await val());
  await A.evaluate(()=>document.querySelector('.lvsave').click());
  await T.until(A,x=>items.some(i=>i.lvl&&i.rep===x)&&!document.querySelector('.bpov'),60000,ids.x);
  const x1=await A.evaluate(async x=>{const it=items.find(i=>i.lvl&&i.rep===x);if(!it)return null;const m=await lvMeasure(it.blob),o=await lvMeasure(new Blob([__x]));return {id:it.id,db:it.lvl.db,mp3:it.lvl.mp3,d:+(m.lufs-o.lufs).toFixed(2)}},ids.x);
  T.check('saved +4.5 dB inside the MP3 (no re-encode)',!!x1&&x1.db===4.5&&x1.mp3===true&&Math.abs(x1.d-4.5)<0.4,x1);
  await sheet(x1.id);await A.evaluate(()=>document.querySelector('.lvorig').click());
  await T.until(A,()=>items.some(i=>i.name==='שיר מדויק'&&!i.lvl)&&!document.querySelector('.bpov'),30000);
  T.check('back to the original: same bytes as before',await A.evaluate(async()=>{const it=items.find(i=>i.name==='שיר מדויק');if(!it||it.lvl)return false;const b=new Uint8Array(await it.blob.arrayBuffer());return b.length===__x.length&&b.every((v,i)=>v===__x[i])}));
  await sheet(ids.w);await A.evaluate(()=>{const m=document.querySelector('[data-d="-1"]');m.click();m.click();document.querySelector('.lvsave').click()});
  await T.until(A,w=>items.some(i=>i.lvl&&i.rep===w)&&!document.querySelector('.bpov'),60000,ids.w);
  const w1=await A.evaluate(w=>{const it=items.find(i=>i.lvl&&i.rep===w);return it?{id:it.id,db:it.lvl.db,ext:it.ext}:null},ids.w);
  T.check('WAV: − twice = −2 dB (steps of 1, saved as MP3)',!!w1&&w1.db===-2&&w1.ext==='mp3',w1);
  await sheet(w1.id);await A.evaluate(()=>document.querySelector('.lvorig').click());
  T.check('WAV back to the original file from the recycle bin',await T.until(A,()=>items.some(i=>i.name==='שיר חזק'&&!i.lvl&&i.ext==='wav')&&!document.querySelector('.bpov'),30000)>=0);
  await T.finish([A])})().catch(e=>{console.error(e);process.exit(1)});
