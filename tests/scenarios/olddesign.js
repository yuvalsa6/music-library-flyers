/* The old design is gone (v277): a phone that had chosen it opens in the new design, with no notice and no design switch. */
const T=require('../lib');
(async()=>{await T.launch();const O=await T.phone('ישן');await O.evaluate(()=>localStorage.setItem('ui4','0'));
  await O.reload();await T.ready(O);
  T.check('opens in the new design',await O.evaluate(()=>document.body.classList.contains('ui4')&&!!document.getElementById('bnav')));
  T.check('no old-design notice',await O.evaluate(()=>!document.getElementById('oldui')));
  T.check('old choice forgotten',await O.evaluate(()=>localStorage.getItem('ui4')===null));
  await O.evaluate(()=>$('setbtn').click());await T.wait(O,1200);
  T.check('no design switch in settings',await O.evaluate(()=>!document.getElementById('u4tg')&&!!document.querySelector('.shov .sheet')));
  await T.finish([O])})().catch(e=>{console.error(e);process.exit(1)});
