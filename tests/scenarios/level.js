/* Volume matching to the reference song "אורן וטלי טמפ": a quiet MP3 is raised (inside the MP3, no re-encode), a loud WAV is
   lowered (re-encoded), a peaky song is raised only up to the clipping limit; the new files measure close to the reference;
   marks and queue entries follow; the original waits in this phone's recycle bin; the other phone gets the new version
   without putting the original in its recycle bin. */
const T=require('../lib');
(async()=>{await T.launch();const A=await T.phone('א');const B=await T.phone('ב');
  const ids=await A.evaluate(async()=>{await loadLame();
    const sr=44100,sec=20,tone=(amp,f,peaks)=>{const n=sr*sec,a=new Float32Array(n);for(let i=0;i<n;i++)a[i]=amp*Math.sin(2*Math.PI*f*i/sr)*(0.7+0.3*Math.sin(i/sr*3));if(peaks)for(let i=0;i<n;i+=sr)a[i]=0.97;return a};
    const mp3=a=>{const e=new lamejs.Mp3Encoder(1,sr,128),toI=f=>{const o=new Int16Array(f.length);for(let i=0;i<f.length;i++)o[i]=Math.max(-32768,Math.min(32767,f[i]*32767));return o};const p=[];const B=1152*20;const I=toI(a);for(let i=0;i<I.length;i+=B){const m=e.encodeBuffer(I.subarray(i,i+B));if(m.length)p.push(new Uint8Array(m))}const f=e.flush();if(f.length)p.push(new Uint8Array(f));return new Blob(p,{type:'audio/mpeg'})};
    const wav=a=>{const n=a.length,b=new ArrayBuffer(44+n*2),v=new DataView(b),w=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};w(0,'RIFF');v.setUint32(4,36+n*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*2,true);for(let i=0;i<n;i++)v.setInt16(44+i*2,Math.max(-32768,Math.min(32767,a[i]*32767)),true);return new Blob([b],{type:'audio/wav'})};
    const L=items.filter(i=>i.blob),set=(it,name,blob,ext)=>{it.name=name;it.blob=blob;it.ext=ext;it.mime=blob.type;it.dur=sec;delete it.lufs;delete it.peak;delete it.ac;try{URL.revokeObjectURL(urls[it.id])}catch(e){}delete urls[it.id];put(it);putBlob(it);return it.id};
    const r=set(L[0],'🎵 אורן וטלי טמפ',mp3(tone(0.4,440)),'mp3'),q=set(L[1],'שקט',mp3(tone(0.1,330)),'mp3'),l=set(L[2],'חזק',wav(tone(0.95,550)),'wav'),pk=set(L[3],'שיאים',mp3(tone(0.1,330,true)),'mp3');
    const Q=items.find(i=>i.id===q);Q.marks=[{t:5,name:'כניסה'}];put(Q);plist=[q+'~x1'];saveLS();render();return {r,q,l,pk}});
  T.check('menu offers the song volume sheet',await A.evaluate(q=>{itemMenu(items.find(i=>i.id===q),null,null,null);const t=[...document.querySelectorAll('.pkov .aso')].some(x=>/עוצמת השיר/.test(x.textContent));document.querySelectorAll('.pkov').forEach(x=>x.remove());return t},ids.q));
  T.check('the old matching option is gone from the menu',await A.evaluate(r=>{itemMenu(items.find(i=>i.id===r),null,null,null);const t=[...document.querySelectorAll('.pkov .aso')].some(x=>/השוואת ווליום/.test(x.textContent));document.querySelectorAll('.pkov').forEach(x=>x.remove());return !t},ids.r));
  const run=id=>A.evaluate(async id=>{const t0=performance.now();const nu=await levelRun(items.find(i=>i.id===id));if(!nu)return null;const m=await lvMeasure(nu.blob);return {id:nu.id,lvl:nu.lvl,ms:Math.round(performance.now()-t0),lufs:m.lufs,peak:m.peak,dur:nu.dur,ext:nu.ext,marks:nu.marks,rep:nu.rep}},id);
  const ref=await A.evaluate(async r=>(await lvMeasure(items.find(i=>i.id===r).blob)).lufs,ids.r);
  await A.evaluate(ids=>{window.__orig={};[ids.q,ids.l].forEach(async id=>{__orig[id]=new Uint8Array(await items.find(i=>i.id===id).blob.arrayBuffer())})},ids);await T.wait(A,500);
  const q=await run(ids.q);console.log('NUM ref',ref,'quiet',JSON.stringify(q&&{lufs:q.lufs,db:q.lvl.db,ms:q.ms}));T.check('quiet MP3 raised to the reference (±1 dB)',q&&Math.abs(q.lufs-ref)<=1&&q.lvl.db>0,{ref,q});
  T.check('quiet MP3 kept as MP3 without re-encoding (fast)',q&&q.ext==='mp3'&&q.ms<4000,{ms:q&&q.ms});
  T.check('marks kept',q&&q.marks&&q.marks[0]&&q.marks[0].t===5);
  T.check('queue entry follows the new version',await A.evaluate(n=>plist.some(e=>qid(e)===n),q&&q.id));
  T.check('original in this phone recycle bin',await A.evaluate(o=>!!trashGet()[o],ids.q));
  const l=await run(ids.l);console.log('NUM loud',JSON.stringify(l&&{lufs:l.lufs,db:l.lvl.db,ms:l.ms}));T.check('loud WAV lowered to the reference (±1 dB)',l&&Math.abs(l.lufs-ref)<=1&&l.lvl.db<0,{ref,l});
  const pk=await run(ids.pk);const msg=await A.evaluate(()=>($('okbar')||{}).textContent||'');
  T.check('peaky MP3 left as is with a clear message (no re-encode for a tiny change)',pk===null&&/יישבר|כמעט/.test(msg)&&await A.evaluate(id=>items.some(i=>i.id===id),ids.pk),{pk,msg});
  /* undo */
  const same=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
  T.check('menu shows the change on a matched song',await A.evaluate(n=>{itemMenu(items.find(i=>i.id===n),null,null,null);const t=[...document.querySelectorAll('.pkov .aso')].some(x=>/עוצמת השיר/.test(x.textContent)&&/שונתה ב/.test(x.textContent));document.querySelectorAll('.pkov').forEach(x=>x.remove());return t},q&&q.id));
  const uq=await A.evaluate(async([n,o])=>{const nu=await levelUndo(items.find(i=>i.id===n));if(!nu)return null;const b=new Uint8Array(await nu.blob.arrayBuffer()),O=__orig[o];return {id:nu.id,binGone:!trashGet()[o],lvl:!!nu.lvl,same:b.length===O.length&&b.every((x,i)=>x===O[i]),marks:nu.marks,inQ:plist.some(e=>qid(e)===nu.id)}},[q&&q.id,ids.q]);
  T.check('MP3 undo gives back the exact original file (and clears its recycle-bin copy)',uq&&uq.same&&!uq.lvl&&uq.binGone,uq);
  T.check('undo keeps marks and queue place',uq&&uq.marks&&uq.marks[0]&&uq.marks[0].t===5&&uq.inQ,uq);
  const ul=await A.evaluate(async([n,o])=>{const nu=await levelUndo(items.find(i=>i.id===n));if(!nu)return null;const b=new Uint8Array(await nu.blob.arrayBuffer()),O=__orig[o];return {ext:nu.ext,same:b.length===O.length&&b.every((x,i)=>x===O[i]),binGone:!trashGet()[o]}},[l&&l.id,ids.l]);
  T.check('re-encoded song undo restores the original file from the recycle bin',ul&&ul.same&&ul.ext==='wav'&&ul.binGone,ul);
  T.check('other phone gets the restored version',await T.until(B,n=>items.some(i=>i.id===n&&i.blob),30000,uq&&uq.id)>=0);
  T.check('other phone does not trash the replaced original',await B.evaluate(o=>!trashGet()[o],ids.q));
  T.check('restored version plays',await B.evaluate(async n=>{const it=items.find(i=>i.id===n);toggle(it);await new Promise(r=>setTimeout(r,1500));return !au.paused&&au.currentTime>0.3},uq&&uq.id));
  T.check('other phone does not trash the matched version',await B.evaluate(n=>!trashGet()[n],q&&q.id));
  await T.finish([A,B])})().catch(e=>{console.error(e);process.exit(1)});
