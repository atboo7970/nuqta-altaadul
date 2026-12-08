// طبقة ٩: كود المتجر والمزامنة. الكود اللي بيفصل متجر عن متجر.
// ================= كود المتجر والمزامنة =================
// مفيش حساب ولا كلمة سر: أول ما الصفحة تفتح، المتصفح بيولّد كود متجر عشوائي
// (٢٠ حرف) وبيتشال في الرابط وفي الجهاز. الكود ده هو اللي بيفصل متجر عن متجر،
// وهو نفسه اللي بيخلي الكتالوج يتبع صاحبه على أي جهاز يفتح منه نفس الرابط.
const SHOP_LS = 'nuqta.shop.key';
let SHOP = '';
let syncState = 'idle';
let pushTimer = null;

function shopKeyGen() {
  const A = 'abcdefghijkmnopqrstuvwxyz23456789';
  let out = '';
  try {
    const buf = new Uint8Array(20);
    crypto.getRandomValues(buf);
    for (let i = 0; i < buf.length; i++) out += A[buf[i] % A.length];
  } catch (e) {
    for (let i = 0; i < 20; i++) out += A[Math.floor(Math.random() * A.length)];
  }
  return out;
}
function shopCode(k) { return (String(k).match(/.{1,4}/g) || []).join('-').toUpperCase(); }

function shopInit() {
  const m = location.hash.match(/[#&]k=([A-Za-z0-9_-]{12,64})/);
  let saved = '';
  try { saved = localStorage.getItem(SHOP_LS) || ''; } catch (e) { saved = ''; }
  if (m) SHOP = m[1];
  else if (saved) SHOP = saved;
  else SHOP = shopKeyGen();
  try { localStorage.setItem(SHOP_LS, SHOP); } catch (e) { /* مش مشكلة */ }
}

function shopPush() {
  if (!SHOP) return;
  clearTimeout(pushTimer);
  syncState = 'saving';
  paintSync();
  pushTimer = setTimeout(() => {
    const doc = JSON.stringify({items: BK.items, dishes: BK.dishes, chg: BK.chg, ts: BK.ts || Date.now()});
    fetch('/api/shop', {
      method: 'POST', headers: {'content-type': 'application/json'},
      body: JSON.stringify({k: SHOP, doc: doc})
    }).then(r => r.json())
      .then(d => { syncState = d && d.ok ? 'saved' : 'offline'; paintSync(); })
      .catch(() => { syncState = 'offline'; paintSync(); });
  }, 800);
}

// السحب: لو اللي على السيرفر أحدث من اللي على الجهاز، السيرفر بيكسب
function shopPull() {
  if (!SHOP) return Promise.resolve(false);
  return fetch('/api/shop?k=' + encodeURIComponent(SHOP))
    .then(r => r.ok ? r.json() : null)
    .then(d => {
      if (!d || !d.found || !d.doc) return false;
      let remote = null;
      try { remote = JSON.parse(d.doc); } catch (e) { return false; }
      if (!remote || !Array.isArray(remote.items) || !remote.items.length) return false;
      const rts = Number(remote.ts) || 0;
      const lts = Number(BK.ts) || 0;
      // كتالوج لسه زي ما اتولد (مفيش فيه شغل من المستخدم) بياخد اللي على السيرفر
      // مهما كان تاريخه؛ وغير كده الأحدث بيكسب.
      if (BK.touched && rts <= lts) return false;
      BK.items = remote.items;
      BK.dishes = Array.isArray(remote.dishes) ? remote.dishes : [];
      BK.chg = Array.isArray(remote.chg) ? remote.chg : [];
      BK.ts = rts;
      BK.touched = true;
      BK.prev = {};
      BK.dishes.forEach(x => { BK.prev[x.id] = costOf(x).total; });
      bookSaveLocal();
      return true;
    })
    .catch(() => false);
}

function shopBoot() {
  shopPull().then(changed => {
    if (changed) {
      syncState = 'saved';
      if (st.dish) syncDish();
      syncCostHint();
      if (sheetKind === 'book') paintBook();
      if (last) render(last);
    } else {
      shopPush();
    }
    paintSync();
  });
}

function paintSync() {
  const t = $('syncTxt'), d = $('sdot');
  if (!t || !d) return;
  d.className = 'sdot ' + (syncState === 'offline' ? 'off' : (syncState === 'saving' ? 'busy' : 'on'));
  t.textContent = syncState === 'offline'
    ? 'مش متصل دلوقتي، والكتالوج محفوظ على الجهاز'
    : (syncState === 'saving' ? 'بيتحفظ على السحابة…' : 'الكتالوج على السحابة');
}

function copyShopLink(btn) {
  const url = location.href;
  const done = () => { if (btn) { btn.textContent = 'اتنسخ'; setTimeout(() => { btn.textContent = 'انسخ رابط المتجر'; }, 1600); } };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(done).catch(() => fallbackCopy(url, done));
  } else {
    fallbackCopy(url, done);
  }
}
function fallbackCopy(text, done) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); done(); } catch (e) { /* مش مشكلة */ }
  document.body.removeChild(ta);
}
