/* v285: batch volume matching (settings → "עוצמת מוזיקות"): chosen categories only; only songs quieter than the reference are
   raised, in 1.5 dB steps rounded up (a bit louder rather than quieter); above the clipping limit the strong moments are protected
   (v287, with a warning when the protection could be heard) and nothing clips; louder / equal songs and
   other categories stay as they are; "back to the original" undoes the whole batch (MP3 byte for byte, WAV from the bin). */
const T=require('../lib');const SHOT=process.env.SHOT;
(async()=>{await T.launch();const A=await T.phone('א',SHOT?{colorScheme:SHOT}:{});
  const ids=await A.evaluate(async()=>{await loadLame();
    const sr=44100,sec=12,tone=(amp,f,pk)=>{const n=sr*sec,a=new Float32Array(n);for(let i=0;i<n;i++)a[i]=amp*Math.sin(2*Math.PI*f*i/sr);if(pk)for(let i=0;i<n;i+=sr)a[i]=0.97;return a};
    const mp3=a=>{const e=new lamejs.Mp3Encoder(1,sr,128),I=new Int16Array(a.length);for(let i=0;i<a.length;i++)I[i]=Math.max(-32768,Math.min(32767,a[i]*32767));const p=[];for(let i=0;i<I.length;i+=1152*20){const m=e.encodeBuffer(I.subarray(i,i+1152*20));if(m.length)p.push(new Uint8Array(m))}const f=e.flush();if(f.length)p.push(new Uint8Array(f));return new Blob(p,{type:'audio/mpeg'})};
    const wav=a=>{const n=a.length,b=new ArrayBuffer(44+n*2),v=new DataView(b),w=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};w(0,'RIFF');v.setUint32(4,36+n*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*2,true);for(let i=0;i<n;i++)v.setInt16(44+i*2,Math.max(-32768,Math.min(32767,a[i]*32767)),true);return new Blob([b],{type:'audio/wav'})};
    items.filter(i=>lvNorm(i.name).includes(lvNorm(LEVEL_REF))).forEach(i=>{i.name='אחר '+i.id});
    /* only the songs of this test in the two categories */
    items.forEach(i=>{if(i.cat==='בוגרת'||i.cat==='11-16')i.cat='לאומית'});
    const L=items.filter(i=>i.blob),set=(it,name,cat,blob,ext)=>{it.name=name;it.cat=cat;it.sub='';it.blob=blob;it.ext=ext;it.mime=blob.type;it.dur=sec;delete it.lufs;delete it.peak;delete it.lvl;delete it.ac;try{URL.revokeObjectURL(urls[it.id])}catch(e){}delete urls[it.id];put(it);putBlob(it);return it.id};
    const o={};
    o.ref=set(L[0],'אורן וטלי טמפ','לאומית',mp3(tone(0.4,440)),'mp3');
    o.q15=set(L[1],'חלש 8.5','בוגרת',mp3(tone(0.15,330)),'mp3');
    o.q20=set(L[2],'חלש 6','11-16',mp3(tone(0.2,300)),'mp3');
    o.wq=set(L[3],'חלש WAV','בוגרת',wav(tone(0.2,500)),'wav');
    o.loud=set(L[4],'חזק','11-16',mp3(tone(0.6,350)),'mp3');
    o.eq=set(L[5],'כמעט שווה','בוגרת',mp3(tone(0.38,420)),'mp3');
    o.pk=set(L[6],'עם שיאים','11-16',mp3(tone(0.1,320,true)),'mp3');
    o.other=set(L[7],'חלש בלאומית','לאומית',mp3(tone(0.15,310)),'mp3');
    window.__b={};for(const k of ['q15','q20','loud','eq','pk','other'])window.__b[k]=new Uint8Array(await items.find(i=>i.id===o[k]).blob.arrayBuffer());
    try{localStorage.removeItem('lvBulkCats');localStorage.removeItem('lvBatch')}catch(e){}render();return o});
  const openBulk=async()=>{await A.evaluate(()=>$('setbtn').click());await T.until(A,()=>!!document.querySelector('#lvbsec button'),8000);await A.evaluate(()=>document.querySelector('#lvbsec button').click());await T.until(A,()=>!!document.querySelector('.lvbulk'),5000)};
  await openBulk();
  T.check('settings opens the batch sheet',await A.evaluate(()=>!!document.querySelector('.lvbulk')&&!document.querySelector('.shov')));
  T.check('בוגרת and 11-16 chosen at first, לאומית not',await A.evaluate(()=>{const v=[...document.querySelectorAll('.lvcat input')].filter(x=>x.checked).map(x=>x.value).sort().join(',');return v==='11-16,בוגרת'}),await A.evaluate(()=>[...document.querySelectorAll('.lvcat input')].map(x=>x.value+':'+x.checked)));
  await A.evaluate(()=>document.querySelector('.lvchk').click());
  T.check('check lists every song of the two categories',await T.until(A,()=>document.querySelectorAll('.lvrow').length===6,60000)>=0,await A.evaluate(()=>document.querySelector('.lvlist').textContent.slice(0,200)));
  const rows=await A.evaluate(()=>Object.fromEntries([...document.querySelectorAll('.lvrow')].map(r=>[r.querySelector('.lvrn').textContent,r.querySelector('b').textContent.replace(/[\u2066\u2069]/g,'')])));
  T.check('8.5 dB quieter -> +9 dB (rounded up to 1.5)',rows['חלש 8.5']==='+9 dB',rows);
  T.check('6 dB quieter -> +6 dB',rows['חלש 6']==='+6 dB'&&rows['חלש WAV']==='+6 dB',rows);
  T.check('louder song stays',/חזקה יותר/.test(rows['חזק']||''),rows);
  T.check('almost equal stays',/כבר בערך/.test(rows['כמעט שווה']||''),rows);
  T.check('peaky song: raised with protection and a warning',/^\+\d+(\.5)? dB · ⚠ ייתכנו נשימות/.test(rows['עם שיאים']||''),rows);
  T.check('a warning explains the marked songs',await A.evaluate(()=>/נשימות/.test((document.querySelector('.lvlist .lvwarn')||{}).textContent||'')));
  T.check('button counts 4 songs (warned one stays chosen)',await A.evaluate(()=>document.querySelector('.lvgo').textContent==='להשוות 4 מוזיקות'&&!document.querySelector('.lvgo').hidden));
  if(SHOT){await T.wait(A,600);await A.screenshot({path:'/tmp/claude-0/s/166784728330/scratchpad/mp/bulk-'+SHOT+'.png'})}
  await A.evaluate(()=>document.querySelector('.lvgo').click());
  await T.until(A,()=>!document.querySelector('.bpov')&&!!lvBatchGet()&&lvBatchGet().list.length===4,120000);
  const r=await A.evaluate(async o=>{const by=n=>items.find(i=>i.name===n);const R=await lvMeasure(by('אורן וטלי טמפ').blob);const out={};
    for(const n of ['חלש 8.5','חלש 6','חלש WAV']){const it=by(n);const m=await lvMeasure(it.blob);out[n]={db:it.lvl&&it.lvl.db,ext:it.ext,d:+(m.lufs-R.lufs).toFixed(2)}}
    out.same=['loud','eq','other'].every(k=>{const it=items.find(i=>i.id===o[k]);return !!it&&!it.lvl});
    {const it=by('עם שיאים');const X=await lvDec(new Uint8Array(await it.blob.arrayBuffer()));let mx=0;for(const d of X)for(const v of d)mx=Math.max(mx,Math.abs(v));out.pk={db:it.lvl&&it.lvl.db,red:!!(it.lvl&&it.lvl.red),mx:+mx.toFixed(3)}}return out},ids);
  T.check('raised: +9 / +6 / +6',r['חלש 8.5'].db===9&&r['חלש 6'].db===6&&r['חלש WAV'].db===6,r);
  T.check('now at the reference or a bit louder (not quieter)',['חלש 8.5','חלש 6','חלש WAV'].every(n=>r[n].d>-0.35&&r[n].d<1.6),r);
  T.check('louder, equal and other-category songs untouched',r.same,r);
  T.check('peaky song: raised, protected pieces kept in the song, no clipping',r.pk.db>0&&r.pk.red&&r.pk.mx<=0.99,r.pk);
  await openBulk();
  T.check('sheet offers back to the original for the last batch (4)',await A.evaluate(()=>{const b=document.querySelector('.lvbu');return !!b&&/\(4 מוזיקות\)/.test(b.textContent)}));
  await A.evaluate(()=>document.querySelector('.lvbu').click());
  await T.until(A,()=>!document.querySelector('.bpov')&&!lvBatchGet(),120000);
  T.check('all back to the original (MP3 same bytes, WAV again WAV)',await A.evaluate(async()=>{const by=n=>items.find(i=>i.name===n);const eq=async(n,k)=>{const it=by(n);if(!it||it.lvl)return false;const b=new Uint8Array(await it.blob.arrayBuffer()),o=__b[k];return b.length===o.length&&b.every((x,i)=>x===o[i])};
    return (await eq('חלש 8.5','q15'))&&(await eq('חלש 6','q20'))&&(await eq('עם שיאים','pk'))&&by('חלש WAV').ext==='wav'&&!by('חלש WAV').lvl}));
  await T.finish([A])})().catch(e=>{console.error(e);process.exit(1)});
