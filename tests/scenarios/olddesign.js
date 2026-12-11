/* A phone still on the old design sees the notice and can switch to the new design with one tap; the new design shows no notice. */
const T=require('../lib');
(async()=>{await T.launch();const N=await T.phone('חדש');T.check('no notice in the new design',await N.evaluate(()=>!document.getElementById('oldui')));
  const O=await T.phone('ישן');await O.evaluate(()=>localStorage.setItem('ui4','0'));
  await O.reload();await T.ready(O);
  T.check('old design is on',await O.evaluate(()=>!document.body.classList.contains('ui4')));
  T.check('notice shown',await O.evaluate(()=>!!document.getElementById('oldui')));
  await O.click('#oldui button');await T.ready(O);
  T.check('switched to the new design',await O.evaluate(()=>document.body.classList.contains('ui4')&&!document.getElementById('oldui')));
  await T.finish([N,O])})().catch(e=>{console.error(e);process.exit(1)});
