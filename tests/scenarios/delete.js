/* Safe delete: undo within 8 s; completed delete reaches the other phone; the deleted song waits in the other phone's
   recycle bin (settings) and "restore" brings it back to both phones; multi-delete undo; a delete left by a closed app completes. */
const T=require('../lib');
const cloudHas=(p,id)=>p.evaluate(async id=>(await D.doc('items/'+id).get()).exists,id);
(async()=>{await T.launch();const A=await T.phone('א');const B=await T.phone('ב');
  const X=await A.evaluate(()=>items.filter(i=>i.blob)[3]);const xid=X.id;
  await A.evaluate(id=>delItem(items.find(i=>i.id===id)),xid);await T.wait(A,600);
  T.check('undo bar shown',await A.evaluate(()=>!!document.querySelector('#undobar')));
  T.check('hidden at once',await A.evaluate(id=>!items.some(i=>i.id===id),xid));
  await A.click('#undobar button');await T.wait(A,600);
  T.check('undo brings it back',await A.evaluate(id=>items.some(i=>i.id===id),xid));
  await T.wait(A,9000);T.check('still in the cloud after undo',await cloudHas(A,xid));T.check('other phone still has it',await B.evaluate(id=>items.some(i=>i.id===id),xid));
  await A.evaluate(id=>delItem(items.find(i=>i.id===id)),xid);await T.wait(A,9500);
  T.check('deleted from the cloud after 8 s',!(await cloudHas(A,xid)));
  T.check('other phone drops it',await T.until(B,id=>!items.some(i=>i.id===id),10000,xid)>=0);
  T.check('in the other phone recycle bin',await B.evaluate(id=>!!trashGet()[id],xid));
  await B.evaluate(()=>$('setbtn').click());await T.wait(B,1200);
  const binTxt=await B.evaluate(()=>(document.querySelector('#trsec')||{}).innerText||'');T.check('settings show the recycle bin',/סל מחזור/.test(binTxt)&&binTxt.includes(X.name),binTxt.slice(0,200));
  await B.evaluate(()=>document.querySelector('#trsec .tr-r').click());await T.wait(B,1500);
  const nid=await B.evaluate(n=>(items.find(i=>i.name===n)||{}).id,X.name);T.check('restored on this phone',!!nid&&nid!==xid,{nid});
  T.check('restored song uploaded',await T.until(B,id=>{const it=items.find(i=>i.id===id);return !!(it&&(it.ac||it.asset))},30000,nid)>=0);
  T.check('other phone gets the restored song',await T.until(A,id=>{const it=items.find(i=>i.id===id);return !!(it&&it.blob)},30000,nid)>=0);
  await B.evaluate(()=>document.querySelectorAll('.shov').forEach(x=>x.remove()));
  /* multi delete + undo */
  const three=await A.evaluate(()=>items.filter(i=>i.blob).slice(5,8).map(i=>i.id));
  await A.evaluate(ids=>{selStart(ids[0]);ids.slice(1).forEach(i=>selIds.add(i));selAct('del')},three);await T.wait(A,600);
  await A.evaluate(()=>{const o=[...document.querySelectorAll('.pkov .aso')].find(x=>/מחיקת/.test(x.textContent));o.click()});await T.wait(A,600);
  T.check('multi delete undo bar',/3/.test(await A.evaluate(()=>(document.querySelector('#undobar span')||{}).textContent||'')));
  await A.click('#undobar button');await T.wait(A,9000);
  T.check('multi undo keeps all 3',(await Promise.all(three.map(id=>cloudHas(A,id)))).every(Boolean));
  /* closed app during the 8 s: completes next time */
  const yid=three[0];await A.evaluate(id=>delItem(items.find(i=>i.id===id)),yid);await T.wait(A,800);await A.reload();await A.waitForFunction(()=>typeof items!=='undefined'&&items.length>=20&&typeof D!=='undefined'&&D&&logReady,null,{timeout:60000});await T.wait(A,2500);
  T.check('delete from a closed app completes',!(await cloudHas(A,yid)));
  await T.finish([A,B])})().catch(e=>{console.error(e);process.exit(1)});
