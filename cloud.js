/*
 * Cloud adapter.
 * The app was first built as a Claude artifact and talks to the cloud through
 * window.claude.use('db' | 'assets' | 'mcp' | 'user' | 'room').
 * This file provides the same interface on top of Firebase, so the app code
 * stays almost unchanged:
 *   db     -> Cloud Firestore (same doc/collection/get/set/onSnapshot API)
 *   assets -> Firebase Storage (optional, CLOUD_USE_STORAGE in config.js)
 *   mcp / user / room -> not available (the app falls back on its own)
 * Without a Firebase config the app runs in local mode (files stay on the device).
 *
 * Access code: every library lives under libs/<CODE>/..., and the Firestore rules
 * refuse listing the libs collection. So only someone who knows the code can
 * reach the data. The code is typed once per device (or opened from a link
 * ending in #code=XXXX) and kept in localStorage. It is never stored in the repo.
 */
(function () {
  const cfg = window.FIREBASE_CONFIG;
  const enabled = !!(cfg && cfg.apiKey && cfg.projectId && window.firebase);
  window.HAS_DRIVE = false;

  /* ===== access code ===== */
  const norm = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/(.{4})(?=.)/g, '$1-');
  const MIN = 12; // characters, without dashes
  const valid = (c) => c.replace(/-/g, '').length >= MIN;
  let code = '';
  try {
    const m = location.hash.match(/code=([A-Za-z0-9-]+)/);
    if (m && valid(norm(m[1]))) {
      localStorage.setItem('libcode', norm(m[1]));
      history.replaceState(null, '', location.pathname + location.search);
    }
    code = localStorage.getItem('libcode') || '';
    const j = location.hash.match(/join=([A-Za-z0-9]+)/);
    if (j) { localStorage.setItem('joinH', j[1].toUpperCase()); history.replaceState(null, '', location.pathname + location.search); }
  } catch (e) {}
  const prefix = () => 'libs/' + code + '/';
  window.libCode = () => code;

  let readyPr = null;
  function ready() {
    if (!enabled) return Promise.resolve(false);
    if (readyPr) return readyPr;
    readyPr = (async () => {
      if (!firebase.apps.length) firebase.initializeApp(cfg);
      const auth = firebase.auth();
      const emu = window.FIREBASE_EMULATOR; // local testing only, e.g. { host: 'localhost' }
      if (emu) {
        auth.useEmulator('http://' + emu.host + ':9099');
        firebase.firestore().useEmulator(emu.host, 8080);
      }
      if (!auth.currentUser) {
        await new Promise((res) => {
          const off = auth.onAuthStateChanged((u) => { if (u) { off(); res(); } });
          auth.signInAnonymously().catch((e) => { console.error('Firebase sign-in failed', e); off(); res(); });
        });
      }
      return !!auth.currentUser;
    })();
    return readyPr;
  }

  function assets() {
    const st = firebase.storage();
    return {
      async upload(blob) {
        const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
        const ref = st.ref('audio/' + id);
        await ref.put(blob, { contentType: blob.type || 'audio/mpeg' });
        return { id: await ref.getDownloadURL() };
      },
      async delete(url) {
        if (/^https?:/.test(url)) await st.refFromURL(url).delete();
      },
    };
  }

  /* שרת אחסון שירים (Backblaze דרך Cloudflare Worker), רק כש-AUDIO_HOST מוגדר ב-config.js.
     כל שיר נשמר שם עם מזהה, ובספרייה נשמר "b2:<מזהה>". הקוד נשלח לשרת, והשרת עונה רק לקוד מורשה. */
  const HOST = String(window.AUDIO_HOST || '').trim().replace(/\/+$/, '');
  const hostUrl = (id) => HOST + '/a/' + id + '?k=' + encodeURIComponent(code);
  function hostAssets() {
    return {
      async upload(blob, itemId) {
        /* the song's own id: an accidental second upload overwrites the same file instead of leaving a copy */
        const id = /^[A-Za-z0-9]{6,40}$/.test(itemId || '') ? itemId : Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
        const r = await fetch(hostUrl(id), { method: 'PUT', headers: { 'Content-Type': blob.type || 'audio/mpeg' }, body: blob });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.ok) throw new Error('שרת האחסון: ' + (j.error || r.status));
        if (j.size !== blob.size) throw new Error('שרת האחסון: הקובץ לא נשמר במלואו');
        return { id: 'b2:' + id };
      },
      async delete(a) {
        if (String(a).indexOf('b2:') === 0) await fetch(hostUrl(String(a).slice(3)), { method: 'DELETE' });
      },
    };
  }
  window.AUDIO_HOST_ON = !!HOST;
  window.audioHostPing = async () => {
    if (!HOST) return { ok: false, error: 'AUDIO_HOST ריק' };
    try { const r = await fetch(HOST + '/ping?k=' + encodeURIComponent(code)); return await r.json(); }
    catch (e) { return { ok: false, error: String((e && e.message) || e) }; }
  };

  window.assetUrl = (a) => (String(a).indexOf('b2:') === 0 && HOST ? hostUrl(String(a).slice(3)) : a);

  /* data: base64 string of the chunk.
     Fast parallel write of one audio chunk through the Firestore REST API.
     The SDK sends writes one after another on a single stream; parallel HTTP
     requests upload a song about 3.5x faster. Result is the same document. */
  window.fastSet = async (path, data) => {
    if (!(await ready())) throw new Error('offline');
    const emu = window.FIREBASE_EMULATOR;
    const root = emu ? 'http://' + emu.host + ':8080' : 'https://firestore.googleapis.com';
    const url = root + '/v1/projects/' + cfg.projectId + '/databases/(default)/documents/' + prefix() + path;
    const tok = emu ? 'owner' : await firebase.auth().currentUser.getIdToken();
    const r = await fetch(url, {
      method: 'PATCH',
      headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields: { d: { bytesValue: data } } }), // stored as raw bytes (no base64 overhead)
    });
    if (!r.ok) throw new Error('upload ' + r.status);
  };

  function codeDialog(canCancel) {
    if (document.getElementById('lcx')) return;
    const css = document.createElement('style');
    css.textContent = '#lcx{position:fixed;inset:0;z-index:200;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:16px}' +
      '#lcx .c{background:var(--surface,#fff);color:var(--ink,#000);border-radius:22px;padding:20px;width:100%;max-width:380px;box-shadow:0 8px 30px rgba(0,0,0,.25);direction:rtl}' +
      '#lcx h2{margin:0 0 6px;font-size:20px}#lcx p{margin:0 0 12px;color:var(--muted,#888);font-size:14px}' +
      '#lcx input{width:100%;box-sizing:border-box;font:inherit;font-size:20px;letter-spacing:2px;text-align:center;direction:ltr;border:1px solid var(--line,#ddd);background:var(--bg,#fff);color:inherit;border-radius:12px;padding:12px;margin-bottom:10px}' +
      '#lcx .e{color:var(--danger,#d33);font-size:14px;min-height:20px;margin-bottom:6px}' +
      '#lcx button{display:block;width:100%;margin-top:8px;border:0;border-radius:12px;min-height:46px;font:inherit;font-weight:600;cursor:pointer}' +
      '#lcx .ok{background:var(--accent,#fa243c);color:#fff}#lcx .no{background:var(--soft,#eee);color:var(--ink,#000)}' +
      '#lcx .rq{background:transparent;color:var(--accent,#fa243c);box-shadow:inset 0 0 0 2px var(--accent,#fa243c)}#lcx label{display:block;font-size:13.5px;color:var(--muted,#888);margin:2px 2px 4px}#lcx input.tx{letter-spacing:0;text-align:start;direction:rtl;font-size:17px}';
    const w = document.createElement('div');
    w.id = 'lcx';
    w.innerHTML = '<div class="c"><h2>קוד ספרייה</h2><p>כדי לראות את השירים ולסנכרן בין מכשירים, הקלד את קוד הספרייה. מקבלים אותו ממי שמנהל את הספרייה.</p>' +
      '<input aria-label="קוד ספרייה" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX"><div class="e"></div>' +
      '<button class="ok">המשך</button>' + (canCancel ? '' : '<button class="rq">אין לי קוד: בקשת גישה מהמנהל</button>') + '<button class="no">' + (canCancel ? 'ביטול' : 'המשך בלי ענן (רק במכשיר הזה)') + '</button></div>';
    document.body.appendChild(css);
    document.body.appendChild(w);
    const inp = w.querySelector('input'), err = w.querySelector('.e'), ok = w.querySelector('.ok');
    const rqb = w.querySelector('.rq'); if (rqb) rqb.onclick = () => { w.remove(); css.remove(); joinDialog(); };
    let confirmNew = '';
    inp.value = canCancel ? code : '';
    inp.oninput = () => { const v = norm(inp.value); if (v !== inp.value) inp.value = v; err.textContent = ''; confirmNew = ''; ok.textContent = 'המשך'; };
    w.querySelector('.no').onclick = () => { w.remove(); css.remove(); };
    const go = async () => {
      const c = norm(inp.value);
      if (!valid(c)) { err.textContent = 'הקוד קצר מדי'; return; }
      ok.disabled = true; ok.textContent = 'בודק…';
      try {
        if (!(await ready())) throw new Error('אין חיבור לענן');
        const st = await firebase.firestore().doc('libs/' + c + '/state/main').get();
        if (!st.exists && confirmNew !== c) {
          confirmNew = c;
          err.textContent = 'לא נמצאה ספרייה עם הקוד הזה. בדוק שהקלדת נכון. כדי ליצור ספרייה חדשה עם הקוד הזה, לחץ שוב.';
          ok.disabled = false; ok.textContent = 'צור ספרייה חדשה';
          return;
        }
        if (!st.exists) await firebase.firestore().doc('libs/' + c + '/state/main').set({ created: Date.now() }, { merge: true });
        localStorage.setItem('libcode', c);
        location.reload();
      } catch (e) {
        err.textContent = 'הבדיקה נכשלה: ' + ((e && e.message) || e);
        ok.disabled = false; ok.textContent = 'המשך';
      }
    };
    ok.onclick = go;
    inp.onkeydown = (e) => { if (e.key === 'Enter') go(); };
    setTimeout(() => inp.focus(), 50);
  }
  window.libCodeDialog = () => enabled && codeDialog(!!code);

  /* הקוד נשלח למכשיר המבקש מוצפן: המכשיר יוצר זוג מפתחות ושולח רק את המפתח הציבורי. המנהל מצפין איתו את הקוד,
     ורק המכשיר המבקש (שמחזיק את המפתח הפרטי) יכול לפתוח. מי שרואה את הבקשה לא רואה את הקוד */
  const b64e = (u) => btoa(String.fromCharCode.apply(null, new Uint8Array(u)));
  const b64d = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const EC = { name: 'ECDH', namedCurve: 'P-256' };
  window.joinSeal = async (pkJwk, text) => {
    const pub = await crypto.subtle.importKey('jwk', pkJwk, EC, false, []);
    const eph = await crypto.subtle.generateKey(EC, true, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({ name: 'ECDH', public: pub }, eph.privateKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(text));
    return { epk: await crypto.subtle.exportKey('jwk', eph.publicKey), iv: b64e(iv), ct: b64e(ct) };
  };
  async function joinOpen(box) {
    const pr = JSON.parse(localStorage.getItem('joinKey') || 'null'); if (!pr || !box) return '';
    const priv = await crypto.subtle.importKey('jwk', pr, EC, false, ['deriveKey']);
    const epk = await crypto.subtle.importKey('jwk', box.epk, EC, false, []);
    const key = await crypto.subtle.deriveKey({ name: 'ECDH', public: epk }, priv, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(box.iv) }, key, b64d(box.ct));
    return new TextDecoder().decode(pt);
  }
  /* the requests live in a small public area named after the library's join name (no code needed to reach it) */
  const joinBase = (h) => 'libs/JOINREQ-' + h;
  window.joinBase = joinBase;

  /* ===== בקשת גישה בלי קוד: שולחים בקשה למנהל (לפי שם הספרייה שהוא שיתף), והקוד מגיע לבד כשהוא מאשר ===== */
  const uaShort = () => { const u = navigator.userAgent; if (/iPad/.test(u) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'אייפד'; if (/iPhone|iPod/.test(u)) return 'אייפון'; if (/Android/.test(u)) return 'אנדרואיד'; return 'מחשב'; };
  function joinBox(html) {
    let w = document.getElementById('lcx'); if (w) w.remove();
    let css = document.getElementById('lcxcss');
    if (!css) { css = document.createElement('style'); css.id = 'lcxcss'; css.textContent = '#lcx{position:fixed;inset:0;z-index:200;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:16px}#lcx .c{background:var(--surface,#fff);color:var(--ink,#000);border-radius:22px;padding:20px;width:100%;max-width:380px;box-shadow:0 8px 30px rgba(0,0,0,.25);direction:rtl}#lcx h2{margin:0 0 6px;font-size:20px}#lcx p{margin:0 0 12px;color:var(--muted,#888);font-size:14px;line-height:1.6}#lcx input{width:100%;box-sizing:border-box;font:inherit;font-size:17px;border:1px solid var(--line,#ddd);background:var(--bg,#fff);color:inherit;border-radius:12px;padding:12px;margin-bottom:10px}#lcx label{display:block;font-size:13.5px;color:var(--muted,#888);margin:2px 2px 4px}#lcx .e{color:var(--danger,#d33);font-size:14px;min-height:20px;margin-bottom:6px}#lcx button{display:block;width:100%;margin-top:8px;border:0;border-radius:12px;min-height:46px;font:inherit;font-weight:600;cursor:pointer}#lcx .ok{background:var(--accent,#fa243c);color:#fff}#lcx .no{background:var(--soft,#eee);color:var(--ink,#000)}#lcx .spin{width:28px;height:28px;border-radius:50%;border:3px solid var(--line,#ddd);border-top-color:var(--accent,#fa243c);animation:lcxs .9s linear infinite;margin:6px auto 12px}@keyframes lcxs{to{transform:rotate(360deg)}}'; document.head.appendChild(css); }
    w = document.createElement('div'); w.id = 'lcx'; w.innerHTML = '<div class="c">' + html + '</div>'; document.body.appendChild(w); return w;
  }
  function joinDialog() {
    let H = ''; try { H = localStorage.getItem('joinH') || ''; } catch (e) {}
    let nm = ''; try { nm = localStorage.getItem('devname') || ''; if (/^מכשיר [a-z0-9]{3}$/.test(nm)) nm = ''; } catch (e) {}
    const w = joinBox('<h2>בקשת גישה לספרייה</h2><p>המנהל יקבל את הבקשה ויאשר אותה. אחרי האישור הספרייה נפתחת כאן לבד.</p>' +
      '<label>שם הספרייה (מקבלים מהמנהל)</label><input class="h" dir="ltr" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="למשל K7Q2PX">' +
      '<label>השם שלך</label><input class="n" autocomplete="name" placeholder="למשל: דנה, מאמנת נוער"><div class="e"></div>' +
      '<button class="ok">שליחת בקשה</button><button class="no">חזרה</button>');
    const hi = w.querySelector('.h'), ni = w.querySelector('.n'), err = w.querySelector('.e'), ok = w.querySelector('.ok');
    hi.value = H; ni.value = nm;
    w.querySelector('.no').onclick = () => { w.remove(); codeDialog(false); };
    ok.onclick = async () => {
      const h = hi.value.trim().toUpperCase().replace(/[^A-Z0-9]/g, ''), n = ni.value.trim().slice(0, 40);
      if (h.length < 4) { err.textContent = 'חסר שם הספרייה'; return; }
      if (!n) { err.textContent = 'כתוב את השם שלך, כדי שהמנהל ידע מי מבקש'; return; }
      ok.disabled = true; ok.textContent = 'שולח…';
      try {
        if (!(await ready())) throw new Error('אין חיבור לענן');
        const fs = firebase.firestore(), uid = firebase.auth().currentUser.uid;
        const hd = await fs.doc(joinBase(h) + '/meta/info').get();
        if (!hd.exists) { err.textContent = 'לא נמצאה ספרייה בשם הזה. בדוק עם המנהל'; ok.disabled = false; ok.textContent = 'שליחת בקשה'; return; }
        const kp = await crypto.subtle.generateKey(EC, true, ['deriveKey']);
        localStorage.setItem('joinKey', JSON.stringify(await crypto.subtle.exportKey('jwk', kp.privateKey)));
        await fs.doc(joinBase(h) + '/q/' + uid).set({ name: n, ua: uaShort(), t: Date.now(), pk: await crypto.subtle.exportKey('jwk', kp.publicKey) });
        localStorage.setItem('joinPend', h); localStorage.setItem('devname', n); localStorage.setItem('devnamed', '1');
        joinWait();
      } catch (e) { err.textContent = 'השליחה נכשלה: ' + ((e && e.message) || e); ok.disabled = false; ok.textContent = 'שליחת בקשה'; }
    };
    setTimeout(() => (H ? ni : hi).focus(), 60);
  }
  function joinWait() {
    let h = ''; try { h = localStorage.getItem('joinPend') || ''; } catch (e) {}
    if (!h) return codeDialog(false);
    const w = joinBox('<div class="spin" aria-hidden="true"></div><h2 style="text-align:center">הבקשה נשלחה</h2><p style="text-align:center">מחכים שהמנהל יאשר. אפשר לסגור את האפליקציה, והספרייה תיפתח בפעם הבאה אחרי האישור.</p><button class="no">ביטול הבקשה</button>');
    let off = null;
    w.querySelector('.no').onclick = async () => { try { off && off(); await firebase.firestore().doc(joinBase(h) + '/q/' + firebase.auth().currentUser.uid).delete(); } catch (e) {} try { localStorage.removeItem('joinPend'); localStorage.removeItem('joinKey'); } catch (e) {} w.remove(); codeDialog(false); };
    ready().then((okk) => {
      if (!okk) return;
      off = firebase.firestore().doc(joinBase(h) + '/q/' + firebase.auth().currentUser.uid).onSnapshot(async (sn) => {
        const d = sn.exists ? sn.data() : null;
        if (d && d.box) {
          let c = ''; try { c = norm(await joinOpen(d.box)); } catch (e) {}
          if (valid(c)) { try { localStorage.setItem('libcode', c); localStorage.removeItem('joinPend'); localStorage.removeItem('joinKey'); } catch (e) {} off && off(); try { sn.ref.delete(); } catch (e) {} location.reload(); return; }
        }
        if (!d || d.denied) {
          off && off(); try { localStorage.removeItem('joinPend'); } catch (e) {}
          const x = joinBox('<h2>הבקשה לא אושרה</h2><p>המנהל לא אישר את הבקשה. אפשר לפנות אליו ישירות, או לשלוח בקשה חדשה.</p><button class="ok">בקשה חדשה</button><button class="no">חזרה</button>');
          x.querySelector('.ok').onclick = () => joinDialog(); x.querySelector('.no').onclick = () => { x.remove(); codeDialog(false); };
        }
      }, () => {});
    });
  }

  /* start signing in right away, while the app is still opening, so the cloud is ready sooner */
  if (enabled && valid(code)) { try { ready(); } catch (e) {} }

  window.claude = {
    async use(name) {
      if (!enabled) return null;
      if (!valid(code)) {
        if (name === 'db') {
          let pend = '', jh = ''; try { pend = localStorage.getItem('joinPend') || ''; jh = localStorage.getItem('joinH') || ''; } catch (e) {}
          const show = () => (pend ? joinWait() : jh ? joinDialog() : codeDialog(false));
          if (document.readyState === 'loading') addEventListener('DOMContentLoaded', show);
          else show();
        }
        return null;
      }
      if (!(await ready())) return null;
      if (name === 'db') {
        const fs = firebase.firestore();
        return { doc: (p) => fs.doc(prefix() + p), collection: (p) => fs.collection(prefix() + p) };
      }
      if (name === 'assets') return HOST ? hostAssets() : window.CLOUD_USE_STORAGE ? assets() : null;
      return null;
    },
  };
})();
