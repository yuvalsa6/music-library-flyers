/* Every main screen opens without errors: library, player (all tabs), queue, add-to-queue sheet, loop blocks, remote screen,
   settings, song menu, search, multi-select, landscape (rotation lock) and dark mode. */
const T=require('../lib');
(async()=>{await T.launch();const A=await T.phone('בדיקה');
  const act=async(label,fn)=>{try{await A.evaluate(fn);await T.wait(A,600);T.check('screen: '+label,true)}catch(e){T.check('screen: '+label,false,e.message)}};
  await act('play',()=>toggle(items.filter(i=>i.blob)[0]));await act('open player',()=>setMin(false));
  await act('player tabs',()=>document.querySelectorAll('.u4tabs button').forEach(b=>b.click()));await act('mini player',()=>setMin(true));
  await act('queue',()=>{items.filter(i=>i.blob).slice(0,3).forEach(i=>addQ(i,null));setView('queue')});
  await act('add sheet',()=>openPicker());await act('close sheet',()=>{const d=document.querySelector('.u4pk .hd button');d&&d.click()});
  await act('loop blocks',()=>{const r='s1';plist.unshift('LSTART~'+r);plist.push(loopMk(r,'',2));saveLS();render()});
  T.check('loop rows shown',await A.evaluate(()=>document.querySelectorAll('.item.qloop').length===2));
  await act('remote screen',()=>{const n=[...document.querySelectorAll('#bnav button')].find(x=>/שליטה/.test(x.textContent));n.click()});
  await act('settings',()=>{setView('music');$('setbtn').click()});
  T.check('settings has rotation switch',await A.evaluate(()=>!!document.getElementById('oltg')));
  await act('close settings',()=>document.querySelector('.shov .sh button').click());await T.wait(A,600);
  await act('song menu',()=>itemMenu(items[1],null,null,null));await act('close menu',()=>document.querySelectorAll('.pkov').forEach(x=>x.remove()));
  await act('search',()=>{const i=$('u4si');i.value='יעל';i.dispatchEvent(new Event('input'))});
  T.check('search finds songs',await A.evaluate(()=>document.querySelectorAll('#list .item').length>0));
  await act('multi-select',()=>{selStart(items[2].id)});await act('end select',()=>selEnd());
  T.check('no sideways scroll (portrait)',await A.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  T.check('beep encoder loads',await A.evaluate(async()=>{await loadLame();return typeof lamejs!=='undefined'&&!!lamejs.Mp3Encoder}));
  await A.evaluate(()=>ahLog('smoke-test'));await T.wait(A,1500);
  T.check('problem log saved under this phone id',await A.evaluate(async()=>{const u=firebase.auth().currentUser.uid;const d=await D.doc('diag/a_'+u).get();return d.exists&&JSON.stringify(d.data().log).includes('smoke-test')}));
  await A.evaluate(()=>{au.muted=false;ahLog('stall',{t:1})});await T.wait(A,21500);
  await A.evaluate(()=>$('setbtn').click());await T.wait(A,1200);await A.evaluate(()=>document.querySelector('#ahsec .ahgo').click());await T.wait(A,1500);
  T.check('settings sound check lists a fixed case',/נתקע/.test(await A.evaluate(()=>(document.querySelector('#ahsec')||{}).innerText||'')));
  await A.evaluate(()=>document.querySelector('.shov .sh button').click());await T.wait(A,600);
  const D=await T.phone('כהה',{colorScheme:'dark'});T.check('dark mode loads',await D.evaluate(()=>items.length>=24));
  await T.finish([A,D])})().catch(e=>{console.error(e);process.exit(1)});
