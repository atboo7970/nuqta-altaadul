// طبقة ٤: الاتصال بالباك. مفيش حساب هنا: بنبعت الأرقام لـ /api/calc ونعرض اللي رجع.
let timer = null;
let seq = 0;
let tries = 0;

function schedule() {
  clearTimeout(timer);
  document.body.classList.add('busy');
  timer = setTimeout(run, 110);
}

async function run() {
  const nums = readInputs();
  const mine = ++seq;
  writeHash(nums);
  try {
    const res = await fetch('/api/calc', {
      method: 'POST',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify(nums)
    });
    const data = await res.json();
    if (mine !== seq) return;
    tries = 0;
    render(data);
  } catch (e) {
    if (mine !== seq) return;
    // أول تحميل ممكن يسبق تشغيل السيرفر (أو نت قطع)، فبنحاول مرة كمان
    if (tries < 2) {
      tries = tries + 1;
      setTimeout(run, 800);
      return;
    }
    $('heroLine').textContent = 'مش قادر أوصل للحساب. جرّب تاني.';
  } finally {
    if (mine === seq) document.body.classList.remove('busy');
  }
}

function writeHash(n) {
  let h = '#m=' + MODE + '&f=' + n.fixed + '&p=' + n.price + '&v=' + n.vcost;
  if (n.target > 0) h += '&t=' + n.target;
  if (n.current > 0) h += '&c=' + n.current;
  if (n.vat > 0) h += '&vat=' + n.vat;
  if (n.discount > 0) h += '&d=' + n.discount;
  if (n.inclusive == 1) h += '&inc=1';
  if (chanOn()) h += '&ch=' + chParam() + '&fe=' + n.fees;
  if (st.cbase == 1) h += '&cb=1';
  if (st.perch == 1) h += '&pc=1';
  if (st.dish) h += '&dh=' + encodeURIComponent(st.dish);
  if (SHOP) h += '&k=' + SHOP;
  if (location.hash !== h) history.replaceState(null, '', h);
}

function readHash() {
  const m = {};
  location.hash.replace(/^#/, '').split('&').forEach(kv => {
    const [k, v] = kv.split('=');
    if (k) m[k] = v;
  });
  if (m.m === 'avg') MODE = 'avg';
  if (m.t != null) st.target = Math.max(0, parseNum(m.t));
  if (m.c != null) st.current = Math.max(0, parseNum(m.c));
  if (m.vat != null) st.vat = Math.max(0, parseNum(m.vat));
  if (m.d != null) st.discount = Math.max(0, parseNum(m.d));
  if (m.inc != null) st.inclusive = parseNum(m.inc) == 1 ? 1 : 0;
  if (m.ch) {
    m.ch.split(',').forEach(part => {
      const f = part.split(':');
      const k = f[0];
      if (st.ch[k]) {
        st.ch[k].s = Math.min(1, Math.max(0, parseNum(f[1]) / 100));
        st.ch[k].c = Math.min(0.9, Math.max(0, parseNum(f[2]) / 100));
      }
    });
  }
  // روابط قديمة: نصيب واحد وعمولة واحدة = قناة التطبيق، والباقي في المحل
  if (m.s != null && !m.ch) {
    const sh = Math.min(1, Math.max(0, parseNum(m.s)));
    st.ch.app.s = sh;
    st.ch.shop.s = 1 - sh;
  }
  if (m.cm != null && !m.ch) st.ch.app.c = Math.min(0.9, Math.max(0, parseNum(m.cm)));
  if (m.fe != null) st.fees = Math.min(0.9, Math.max(0, parseNum(m.fe)));
  if (m.cb != null) st.cbase = parseNum(m.cb) == 1 ? 1 : 0;
  if (m.pc != null) st.perch = parseNum(m.pc) == 1 ? 1 : 0;
  st.apps = appShare() > 0 ? 1 : 0;
  if (m.dh) st.dish = m.dh;
  if (m.f == null && m.p == null && m.v == null) return false;
  box.fixed.value = toAr(parseNum(m.f));
  box.price.value = toAr(parseNum(m.p));
  box.vcost.value = toAr(parseNum(m.v));
  return true;
}

// بيغيّر الكلمات بس (عناوين الحقول، وحدة الحساب) من غير ما يلمس الأرقام.