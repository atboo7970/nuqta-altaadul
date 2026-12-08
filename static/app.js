// نقطة التعادل — الواجهة بس. الحساب كله بيحصل في مداد على السيرفر.
const nf0 = new Intl.NumberFormat('ar-EG', {maximumFractionDigits: 0});
const nf1 = new Intl.NumberFormat('ar-EG', {maximumFractionDigits: 1});
const fmt0 = n => nf0.format(Math.round(Number(n) || 0));
const fmt1 = n => nf1.format(Number(n) || 0);
const money = n => fmt0(n) + ' ج.م';
// خانة الإدخال بتتكتب بأرقام لاتيني وبترتاح عربي، زي أي أبليكيشن مصري
const toAr = s => String(s).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);
const toEn = s => String(s).replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));

const $ = id => document.getElementById(id);
const box = {fixed: $('fixed'), price: $('price'), vcost: $('vcost')};
const hero = $('hero');

const PRESETS = {
  cafe:  {fixed: 18000, price: 60,  vcost: 25},
  shop:  {fixed: 45000, price: 700, vcost: 400},
  resto: {fixed: 60000, price: 120, vcost: 55},
  loss:  {fixed: 30000, price: 90,  vcost: 120}
};

// الوضعين: منتج واحد، ومتوسط. الحساب واحد في الاتنين (المصروف الثابت ÷ هامش الوحدة)،
// اللي بيتغير هو الوحدة اللي بتتحسب بيها: صنف واحد، ولا فاتورة عميل بمتوسطها.
const TXT = {
  one: {
    unit: 'وحدة',
    priceLabel: 'سعر الوحدة',
    priceHint: 'اللي العميل بيدفعه',
    costLabel: 'تكلفة الوحدة',
    costHint: 'اللي دفعته انت فيها',
    marginLabel: 'هامش الوحدة',
    heroLabel: 'عشان تغطي مصاريفك لازم تبيع',
    sub: 'كام وحدة تبيعها في الشهر وتغطي مصاريفك؟',
    perDay: 'كل يوم',
    scenPrice: 'سعر الوحدة',
    scenCost: 'تكلفة الوحدة',
    noPriceLabel: 'اكتب سعر الوحدة الأول',
    noPriceLine: 'من غير سعر مفيش دخل، ومفيش نقطة تعادل.',
    noPriceScen: 'محتاج سعر للوحدة عشان نحسب.',
    lossLabel: 'كل وحدة بتخسرك',
    lossLine: 'سعر البيع مش أعلى من تكلفة الوحدة، فمفيش رقم تبيعّه وتوصل بيه للتعادل: كل وحدة تزيد الخسارة.',
    minLine: 'أقل سعر يخليك تبدأ تكسب: ',
    chartLossHint: 'الخسارة بتزيد مع كل وحدة',
    zeroLabel: 'مصاريفك الثابتة صفر، فأي وحدة مكسب',
    zeroLine: 'مفيش مصاريف لازم تغطيها، فأول وحدة تبيعها بتدخل مكسب على طول.',
    zeroFoot: 'هامش الوحدة ',
    zeroHint: 'من أول وحدة وانت فوق الصفر'
  },
  avg: {
    unit: 'فاتورة',
    priceLabel: 'متوسط سعر البيع',
    priceHint: 'متوسط اللي العميل بيدفعه في الفاتورة',
    costLabel: 'متوسط تكلفة الفاتورة',
    costHint: 'متوسط اللي بتدفعه انت فيها',
    marginLabel: 'هامش الفاتورة',
    heroLabel: 'عشان تغطي مصاريفك محتاج',
    sub: 'كام فاتورة في الشهر تغطي مصاريفك؟',
    perDay: 'كل يوم',
    scenPrice: 'سعر الفاتورة',
    scenCost: 'تكلفة الفاتورة',
    noPriceLabel: 'اكتب متوسط سعر البيع الأول',
    noPriceLine: 'من غير متوسط سعر مفيش دخل، ومفيش نقطة تعادل.',
    noPriceScen: 'محتاج متوسط سعر للفاتورة عشان نحسب.',
    lossLabel: 'كل فاتورة بتخسرك',
    lossLine: 'متوسط سعر الفاتورة مش أعلى من متوسط تكلفتها، فمفيش رقم تبيعّه وتوصل بيه للتعادل: كل فاتورة تزيد الخسارة.',
    minLine: 'أقل متوسط سعر يخليك تبدأ تكسب: ',
    chartLossHint: 'الخسارة بتزيد مع كل فاتورة',
    zeroLabel: 'مصاريفك الثابتة صفر، فأي فاتورة مكسب',
    zeroLine: 'مفيش مصاريف لازم تغطيها، فأول فاتورة تبيعها بتدخل مكسب على طول.',
    zeroFoot: 'هامش الفاتورة ',
    zeroHint: 'من أول فاتورة وانت فوق الصفر'
  }
};

let MODE = 'one';
let last = null;
// حالة الشاشة اللي مش بتتحسب على السيرفر: الهدف، الوحدات الحالية، والضريبة والخصم.
const st = {target: 0, current: 0, vat: 0, inclusive: 0, discount: 0,
            fees: 0, apps: 0, cbase: 0, perch: 0, dish: null, bd: {fixed: {}, vcost: {}},
            ch: {shop: {s: 0, c: 0}, app: {s: 0, c: 0}, corp: {s: 0, c: 0}}};
// قنوات البيع: المحل، تطبيق التوصيل، تطبيق الشركة. كل واحدة بنصيب وعمولة.
const CHKEYS = ['shop', 'app', 'corp'];
const CHN = {
  shop: {name: 'المحل', hint: 'اللي بيتباع على الترابيزة'},
  app: {name: 'تطبيق التوصيل', hint: 'طلبات من برّه'},
  corp: {name: 'تطبيق الشركة', hint: 'تطبيقك انت لو عندك'}
};
const isAppChan = k => k !== 'shop';
const T = () => TXT[MODE] || TXT.one;

// أرقام عربية أو إنجليزية، بفواصل أو من غيرها
function parseNum(v) {
  const s = String(v == null ? '' : v)
    .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    // الفاصلة العشرية العربية «٫» كانت بتتشال مع الرموز، فـ ٦٠٫٨ كانت بتتقرا ٦٠٨
    .replace(/٫/g, '.')
    .replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٬،,\s]/g, '')
    .replace(/[^\d.\-]/g, '');
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : 0;
}

// نصيب التطبيقات (توصيل + شركة)، ومجموع النصيب كله
function appShare() { return st.ch.app.s + st.ch.corp.s; }
function chanOn() {
  const c = st.ch.shop.c + st.ch.app.c + st.ch.corp.c + st.fees;
  return (appShare() > 0 || st.ch.shop.c > 0) && c > 0;
}
function pctVal(x) { return x ? toAr(nf1.format(x * 100)) : ''; }
function chParam() {
  return CHKEYS.map(k => k + ':' + (Math.round(st.ch[k].s * 1000) / 10) + ':' +
    (Math.round(st.ch[k].c * 1000) / 10)).join(',');
}

function readInputs() {
  return {
    fixed: Math.max(0, parseNum(box.fixed.value)),
    price: Math.max(0, parseNum(box.price.value)),
    vcost: Math.max(0, parseNum(box.vcost.value)),
    vat: st.vat, inclusive: st.inclusive, discount: st.discount,
    target: st.target, current: st.current,
    s_shop: st.ch.shop.s, c_shop: st.ch.shop.c,
    s_app: st.ch.app.s, c_app: st.ch.app.c,
    s_corp: st.ch.corp.s, c_corp: st.ch.corp.c,
    fees: st.fees, cbase: st.cbase, pc: st.perch
  };
}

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
function applyMode() {
  const t = T();
  // النص لوحده، عشان زرار «تفصيل» اللي جوه نفس السطر ميتشالش مع كل تبديل وضع
  $('lblPriceTxt').textContent = t.priceLabel;
  $('hintPrice').textContent = t.priceHint;
  $('lblCostTxt').textContent = t.costLabel;
  $('hintCost').textContent = t.costHint;
  if (st.dish) syncCostHint();
  $('lblMargin').textContent = t.marginLabel;
  $('mixBtn').hidden = false;
  $('sub').textContent = t.sub;
  box.price.setAttribute('aria-label', t.priceLabel);
  box.vcost.setAttribute('aria-label', t.costLabel);
  document.querySelectorAll('#modes button').forEach(b => {
    const on = b.dataset.mode === MODE;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  if (last) render(last);
}

function setHero(state, label, big, unit, line, foot) {
  if (hero) hero.classList.toggle('loss', state === 'loss');
  $('heroLabel').textContent = label;
  $('units').textContent = big;
  $('heroUnit').textContent = unit;
  $('heroLine').textContent = line;
  const hf = $('heroFoot');
  if (hf) hf.textContent = foot || '';
}

function renderBase(d) {
  last = d;
  const t = T();
  const unit = t.unit;
  const status = d.status;
  const units = Number(d.units);
  const margin = Number(d.margin);
  const pct = Number(d.margin_pct);

  if (status === 'no_price') {
    setHero('loss', t.noPriceLabel, '—', '', t.noPriceLine, '');
    $('revenue').textContent = '—';
    $('margin').textContent = money(margin);
    $('marginPct').textContent = '—';
    $('chart').innerHTML = '';
    $('chartHint').textContent = '';
    $('scen').innerHTML = '<li><span class="sl">' + t.noPriceScen + '</span></li>';
    $('scenCard').hidden = true;
    return;
  }

  if (status === 'no_margin') {
    const loss = Number(d.loss_per_unit);
    setHero(
      'loss',
      t.lossLabel,
      fmt0(loss),
      'ج.م',
      t.lossLine,
      t.minLine + money(d.min_price)
    );
    $('revenue').textContent = 'مفيش';
    $('margin').textContent = '−' + money(Math.abs(margin));
    $('marginPct').textContent = '—';
    $('chartHint').textContent = t.chartLossHint;
    $('chart').innerHTML = chart(d, unit);
    $('scen').innerHTML = scenHTML(d, -1);
    $('scenCard').hidden = true;
    return;
  }

  if (status === 'zero_fixed') {
    setHero(
      'ok',
      t.zeroLabel,
      '٠',
      unit,
      t.zeroLine,
      t.zeroFoot + money(margin) + ' من أول ' + unit
    );
    $('revenue').textContent = money(0);
    $('margin').textContent = money(margin);
    $('marginPct').textContent = fmt1(pct) + '٪';
    $('chartHint').textContent = t.zeroHint;
    $('chart').innerHTML = chart(d, unit);
    $('scen').innerHTML = scenHTML(d, 0);
    $('scenCard').hidden = false;
    return;
  }

  // ok
  setHero(
    'ok',
    t.heroLabel,
    fmt0(units),
    unit,
    'تبيع ' + fmt0(units) + ' ' + unit + ' في الشهر (حوالي ' + fmt0(d.per_day) + ' ' + t.perDay + ') بإيراد ' +
      money(d.revenue) + '، وتغطي مصاريفك وتوصل للصفر.',
    ''
  );
  $('revenue').textContent = money(d.revenue);
  $('margin').textContent = money(margin);
  $('marginPct').textContent = fmt1(pct) + '٪';
  $('chartHint').textContent = 'عند ' + fmt0(units) + ' ' + unit;
  $('chart').innerHTML = chart(d, unit);
  $('scen').innerHTML = scenHTML(d, units);
  $('scenCard').hidden = false;
  markPreset();
}

function markPreset() {
  const nums = readInputs();
  document.querySelectorAll('#presets button').forEach(b => {
    const p = PRESETS[b.dataset.preset];
    const on = !!p && p.fixed === nums.fixed && p.price === nums.price && p.vcost === nums.vcost;
    b.classList.toggle('on', on);
  });
}

function scenHTML(d, base) {
  const t = T();
  const SCEN = [
    ['price_up',   t.scenPrice + ' +١٠٪'],
    ['price_down', t.scenPrice + ' −١٠٪'],
    ['vcost_up',   t.scenCost + ' +١٠٪'],
    ['vcost_down', t.scenCost + ' −١٠٪']
  ];
  const rows = (d.scenarios || []).filter(r => SCEN.some(s => s[0] === r.key));
  let html = '';
  rows.forEach(r => {
    const label = (SCEN.find(s => s[0] === r.key) || [r.key, r.key])[1];
    const u = Number(r.units);
    if (u < 0) {
      html += '<li><span class="sl">' + label + '</span><span class="sv none">مفيش تعادل</span></li>';
      return;
    }
    let chip = '<span class="chip flat">زي ما هو</span>';
    if (base >= 0) {
      const delta = u - base;
      if (delta > 0) chip = '<span class="chip bad">أكتر ' + fmt0(delta) + '</span>';
      else if (delta < 0) chip = '<span class="chip good">أقل ' + fmt0(Math.abs(delta)) + '</span>';
    } else {
      chip = '';
    }
    html += '<li><span class="sl">' + label + '</span><span class="sv">' + fmt0(u) + ' ' + t.unit + '</span>' + chip + '</li>';
  });
  return html;
}

function chart(d, unitWord) {
  const unit = unitWord || T().unit;
  const W = 320, H = 58, pl = 12, pr = 14, pt = 10, pb = 14;
  const units = Number(d.units);
  const margin = Number(d.margin);
  const fixed = Number(d.fixed);
  const ok = units > 0;

  let xmax;
  if (ok) {
    xmax = Math.max(Math.ceil(units * 1.35), units + 2, 5);
  } else {
    const drop = Math.abs(margin) > 0 ? fixed / Math.abs(margin) : 6;
    xmax = Math.min(Math.max(6, Math.ceil(drop)), 100000);
  }
  const p0 = -fixed;
  const p1 = xmax * margin - fixed;
  const ymax = Math.max(p0, p1, 0);
  const ymin = Math.min(p0, p1, 0);
  const span = Math.max(ymax - ymin, 1);
  const X = u => pl + (u / xmax) * (W - pl - pr);
  const Y = p => pt + ((ymax - p) / span) * (H - pt - pb);
  const zero = Y(0);

  const linePath = `M ${X(0).toFixed(1)} ${Y(p0).toFixed(1)} L ${X(xmax).toFixed(1)} ${Y(p1).toFixed(1)}`;

  let lossArea = '';
  if (ok) {
    lossArea = `M ${X(0).toFixed(1)} ${Y(p0).toFixed(1)} L ${X(units).toFixed(1)} ${zero.toFixed(1)} L ${X(0).toFixed(1)} ${zero.toFixed(1)} Z`;
  } else {
    lossArea = `M ${X(0).toFixed(1)} ${Y(p0).toFixed(1)} L ${X(xmax).toFixed(1)} ${Y(p1).toFixed(1)} L ${X(xmax).toFixed(1)} ${zero.toFixed(1)} L ${X(0).toFixed(1)} ${zero.toFixed(1)} Z`;
  }
  const gainArea = ok
    ? `M ${X(units).toFixed(1)} ${zero.toFixed(1)} L ${X(xmax).toFixed(1)} ${Y(p1).toFixed(1)} L ${X(xmax).toFixed(1)} ${zero.toFixed(1)} Z`
    : '';

  const dot = ok
    ? `<circle cx="${X(units).toFixed(1)}" cy="${zero.toFixed(1)}" r="8" fill="#0b6b4a" opacity=".12"/>
       <circle cx="${X(units).toFixed(1)}" cy="${zero.toFixed(1)}" r="3.6" fill="#0b6b4a" stroke="#fffdf7" stroke-width="1.6"/>
       <text x="${X(units).toFixed(1)}" y="${(zero - 11).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="600" fill="#0b6b4a">${fmt0(units)}</text>`
    : '';

  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="خط المكسب والخسارة مع عدد ${unit}">
    <line x1="${pl}" y1="${zero.toFixed(1)}" x2="${W - pr}" y2="${zero.toFixed(1)}" stroke="#e0d5c1" stroke-width="1" stroke-dasharray="3 3"/>
    ${gainArea ? `<path d="${gainArea}" fill="#cdeadb" opacity=".75"/>` : ''}
    <path d="${lossArea}" fill="#f4d7ce" opacity=".55"/>
    <path d="${linePath}" fill="none" stroke="#171310" stroke-width="2.2" stroke-linecap="round"/>
    ${dot}
    <text x="${pl}" y="${H - 6}" font-size="9.5" fill="#8b7e6e" direction="ltr">صفر</text>
    <text x="${W - pr}" y="${H - 6}" text-anchor="end" font-size="9.5" fill="#8b7e6e" direction="ltr">${fmt0(xmax)} ${unit}</text>
  </svg>`;
}


// الغلاف: بيرسم الحساب، وبعده جملة الهدف وشريط الحالة والضريبة.
function render(d) {
  renderBase(d);
  renderGoal(d);
  renderNow(d);
  renderTax();
  renderAppLine(d);
}

// سطر الصافي: الفاتورة ناقص عمولة القنوات، لوحده مش مدفون في الهامش
function renderAppLine(d) {
  const hf = $('heroFoot');
  if (!hf) return;
  if (d.status !== 'ok' && d.status !== 'zero_fixed') { hf.textContent = ''; return; }
  const comm = Number(d.comm_money) || 0;
  if (!(comm > 0)) { hf.textContent = ''; return; }
  hf.textContent = 'صافي الفاتورة ' + money(d.net_after_comm) + ' · عمولة ' + money(comm) + ' ↗';
}

function renderGoal(d) {
  const t = T();
  const b = $('goalBtn');
  const ok = d.status === 'ok' || d.status === 'zero_fixed';
  if (!ok) { b.hidden = true; return; }
  b.hidden = false;
  const target = Number(d.target) || 0;
  const ut = Number(d.units_for_target);
  if (target > 0 && ut >= 0) {
    const extra = Number(d.extra_units) || 0;
    b.innerHTML = 'عايز تكسب <b>' + money(target) + '</b> صافي؟ تبيع <b>' + fmt0(ut) + ' ' + t.unit + '</b>' +
      (extra > 0 ? ' (زيادة ' + fmt0(extra) + ' على التعادل)' : '');
  } else {
    b.innerHTML = 'وعايز مكسب صافي فوق كده؟ <b>حدد الهدف</b>';
  }
}

function renderNow(d) {
  const t = T();
  const b = $('nowBtn');
  b.classList.remove('up', 'down');
  if (d.status === 'no_price') { b.hidden = true; return; }
  b.hidden = false;
  const cur = Number(d.current) || 0;
  if (cur <= 0) {
    b.innerHTML = '<span>بتبيع كام ' + t.unit + ' في الشهر دلوقتي؟</span><span class="v">حدد</span>';
    return;
  }
  if (d.status === 'no_margin') {
    b.classList.add('down');
    b.innerHTML = '<span>بتبيع ' + fmt0(cur) + ' ' + t.unit + ' في الشهر</span><span class="v">تحت التعادل</span>';
    return;
  }
  const profit = Number(d.current_profit) || 0;
  if (profit >= 0) {
    b.classList.add('up');
    b.innerHTML = '<span>بتبيع ' + fmt0(cur) + ' ' + t.unit + ' · فوق التعادل ' +
      fmt1(Math.abs(Number(d.safety_pct) || 0)) + '٪</span><span class="v">+' + money(profit) + '</span>';
  } else {
    b.classList.add('down');
    b.innerHTML = '<span>بتبيع ' + fmt0(cur) + ' ' + t.unit + ' · ناقص ' +
      fmt0(Math.abs(Number(d.gap_units) || 0)) + ' للتعادل</span><span class="v">−' + money(Math.abs(profit)) + '</span>';
  }
}

function renderTax() {
  const on = st.vat > 0 || st.discount > 0;
  $('taxBtn').classList.toggle('on', on);
  const bits = [];
  if (st.vat > 0) bits.push((st.inclusive == 1 ? 'شامل ' : 'غير شامل ') + fmt1(st.vat * 100) + '٪');
  if (st.discount > 0) bits.push('خصم ' + fmt1(st.discount * 100) + '٪');
  $('taxChip').textContent = bits.length ? bits.join(' · ') : 'نفس المصاريف';
  const mixOn = chanOn();
  $('mixBtn').classList.toggle('on', mixOn);
  $('mixBtn').textContent = mixOn ? 'قنوات ' + fmt0(appShare() * 100) + '٪' : 'قنوات';
}

// ---- الشيت ----
const BD = {
  fixed: {title: 'تفصيل التكاليف الثابتة', sub: 'اكتب كل بند، والمجموع بيتحط في خانة التكاليف الثابتة.',
    rows: [['rent', 'إيجار'], ['sal', 'مرتبات'], ['util', 'كهربا ونت'], ['mkt', 'تسويق']]},
  vcost: {title: 'تفصيل تكلفة الوحدة', sub: 'كل اللي بتدفعه في الوحدة الواحدة، والمجموع بيتحط في الخانة.',
    rows: [['mat', 'مواد خام'], ['pack', 'تغليف'], ['ship', 'شحن'], ['comm', 'عمولة بيع']]}
};

let sheetKind = null;

function bdSum(kind) {
  const cfg = BD[kind];
  const vals = st.bd[kind] || {};
  let sum = 0;
  cfg.rows.forEach(([k]) => { sum += Math.max(0, Number(vals[k]) || 0); });
  return sum;
}

function paintSum(kind) {
  const el = $('bdSum');
  if (el) el.textContent = money(bdSum(kind));
}

function openSheet(kind) {
  sheetKind = kind;
  const title = $('sheetTitle'), sub = $('sheetSub'), body = $('sheetBody'), ok = $('sheetOk');
  ok.classList.remove('ghost');
  if (kind === 'fixed' || kind === 'vcost') {
    const cfg = BD[kind];
    title.textContent = cfg.title;
    sub.textContent = cfg.sub;
    const cur = readInputs()[kind];
    const vals = st.bd[kind];
    if (!Object.keys(vals).length && cur > 0) vals[cfg.rows[0][0]] = cur;
    body.innerHTML = (kind === 'vcost' ? doorHTML() : '') + cfg.rows.map(([k, label]) =>
      '<div class="sheet-row"><label for="bd-' + k + '">' + label + '</label>' +
      '<input id="bd-' + k + '" data-bd="' + k + '" inputmode="decimal" value="' +
      (vals[k] ? toAr(nf0.format(vals[k])) : '') + '"></div>'
    ).join('') + '<div class="sheet-sum"><span>المجموع</span><span id="bdSum">—</span></div>';
    ok.textContent = 'حط المجموع في الخانة';
    paintSum(kind);
  } else if (kind === 'target') {
    title.textContent = 'عايز تكسب صافي كام في الشهر؟';
    sub.textContent = 'بعد ما تغطي مصاريفك، ده اللي بيتبقى في جيبك.';
    body.innerHTML = '<div class="sheet-chips" id="goalChips">' +
      [5000, 10000, 20000, 50000].map(v => '<button type="button" data-goal="' + v + '"' +
        (st.target === v ? ' class="on"' : '') + '>' + fmt0(v) + '</button>').join('') + '</div>' +
      '<div class="sheet-row"><label for="goalIn">المكسب الصافي في الشهر</label>' +
      '<input id="goalIn" inputmode="decimal" value="' + (st.target ? toAr(nf0.format(st.target)) : '') + '"></div>';
    ok.textContent = 'احسب';
  } else if (kind === 'current') {
    title.textContent = 'بتبيع كام دلوقتي؟';
    sub.textContent = 'عدد اللي بتبيعه فعلاً في الشهر، عشان تعرف انت فين من التعادل.';
    body.innerHTML = '<div class="sheet-row"><label for="curIn">اللي بتبيعه في الشهر</label>' +
      '<input id="curIn" inputmode="decimal" value="' + (st.current ? toAr(nf0.format(st.current)) : '') + '"></div>';
    ok.textContent = 'شوف أنا فين';
  } else if (kind === 'mix') {
    title.textContent = 'قنوات البيع وعمولة كل قناة';
    sub.textContent = 'كل قناة ليها نصيب من فواتيرك وعمولتها. العمولة بتتحسب على إجمالي الفاتورة، وبتظهر في الحساب كبند لوحده.';
    body.innerHTML = '<div class="mixsum" id="mixNote"></div>' + CHKEYS.map(k =>
      '<div class="chan">' +
        '<div class="chan-t"><b>' + CHN[k].name + '</b><i>' + CHN[k].hint + '</i></div>' +
        '<div class="chan-in">' +
          '<div class="ci"><span>نصيب من الفواتير ٪</span>' +
            '<input id="s_' + k + '" inputmode="decimal" autocomplete="off" aria-label="نصيب ' + CHN[k].name + ' من الفواتير ٪" value="' + pctVal(st.ch[k].s) + '"></div>' +
          '<div class="ci"><span>عمولة القناة ٪ <i class="ext">↗</i></span>' +
            '<input id="c_' + k + '" inputmode="decimal" autocomplete="off" aria-label="عمولة ' + CHN[k].name + ' ٪" value="' + pctVal(st.ch[k].c) + '"></div>' +
        '</div>' +
        '<div class="chan-sum" id="sum_' + k + '"></div>' +
      '</div>').join('') +
      '<div class="sheet-row"><label for="feesIn">مصاريف تانية على التطبيقات ٪ <i class="ext">↗</i></label>' +
      '<input id="feesIn" inputmode="decimal" value="' + (st.fees ? toAr(nf1.format(st.fees * 100)) : '') + '"></div>' +
      '<div class="basebox"><span>العمولة على</span>' +
      '<div class="sheet-chips" id="cbChips">' +
      '<button type="button" data-cb="0"' + (st.cbase == 0 ? ' class="on"' : '') + '>الصافي قبل الضريبة</button>' +
      '<button type="button" data-cb="1"' + (st.cbase == 1 ? ' class="on"' : '') + '>الإجمالي المدفوع</button>' +
      '</div></div>' +
      '<div class="switchrow"><span>تعادل لكل قناة لوحده</span>' +
      '<span class="swend"><span class="swstate' + (st.perch ? ' on' : '') + '" id="pcState">' +
      (st.perch ? 'شغال' : 'مقفول') + '</span>' +
      '<button class="sw' + (st.perch ? ' on' : '') + '" id="pcSw" type="button" role="switch" aria-checked="' +
      (st.perch ? 'true' : 'false') + '"></button></span></div>';
    ok.textContent = 'طبّق';
    ok.classList.add('ghost');
    paintMix();
  } else if (kind === 'tax') {
    title.textContent = 'الضريبة والخصم';
    sub.textContent = 'لو السعر شامل الضريبة، الصافي = السعر ÷ (١ + النسبة). الخصم بينزل من السعر اللي العميل بيدفعه.';
    body.innerHTML =
      '<div class="sheet-row"><label for="vatIn">نسبة الضريبة ٪</label>' +
      '<input id="vatIn" inputmode="decimal" value="' + (st.vat ? toAr(nf1.format(st.vat * 100)) : '') + '"></div>' +
      '<div class="sheet-chips" id="incChips">' +
      '<button type="button" data-inc="1"' + (st.inclusive == 1 ? ' class="on"' : '') + '>السعر شامل الضريبة</button>' +
      '<button type="button" data-inc="0"' + (st.inclusive == 0 ? ' class="on"' : '') + '>غير شامل</button></div>' +
      '<div class="sheet-row"><label for="discIn">الخصم ٪</label>' +
      '<input id="discIn" inputmode="decimal" value="' + (st.discount ? toAr(nf1.format(st.discount * 100)) : '') + '"></div>';
    ok.textContent = 'طبّق';
    ok.classList.add('ghost');
  }
  $('sheetWrap').hidden = false;
  document.body.style.overflow = 'hidden';
}

function closeSheet() {
  $('sheetWrap').hidden = true;
  document.body.style.overflow = '';
  sheetKind = null;
}

function applySheet() {
  const kind = sheetKind;
  if (!kind) return;
  if (kind === 'fixed' || kind === 'vcost') {
    const sum = bdSum(kind);
    box[kind].value = toAr(nf0.format(sum));
    closeSheet();
    schedule();
    return;
  }
  if (kind === 'target') {
    st.target = Math.max(0, parseNum($('goalIn').value));
    closeSheet(); run(); return;
  }
  if (kind === 'current') {
    st.current = Math.max(0, parseNum($('curIn').value));
    closeSheet(); run(); return;
  }
  if (kind === 'mix') {
    CHKEYS.forEach(k => {
      const si = $('s_' + k), ci = $('c_' + k);
      if (si) st.ch[k].s = Math.min(1, Math.max(0, parseNum(si.value) / 100));
      if (ci) st.ch[k].c = Math.min(0.9, Math.max(0, parseNum(ci.value) / 100));
    });
    st.fees = Math.min(0.9, Math.max(0, parseNum(($('feesIn') || {}).value || '') / 100));
    st.apps = appShare() > 0 ? 1 : 0;
    const cbOn = document.querySelector('#cbChips button.on');
    st.cbase = cbOn && cbOn.dataset.cb == '1' ? 1 : 0;
    closeSheet(); run(); return;
  }
  if (kind === 'dish') {
    if (wiz && wiz.step === 3) { applyDish(); } else { wizNext(); }
    return;
  }
  if (kind === 'book') { closeSheet(); return; }
  if (kind === 'tax') {
    st.vat = Math.max(0, parseNum($('vatIn').value)) / 100;
    st.discount = Math.max(0, parseNum($('discIn').value)) / 100;
    closeSheet(); run(); return;
  }
}

document.addEventListener('click', e => {
  const door = e.target.closest('#openDish');
  if (door) { openDish(); return; }
  const cp = e.target.closest('#copyLink');
  if (cp) { copyShopLink(cp); return; }
  const ob = e.target.closest('#openBook');
  if (ob) { openBook(sheetKind === 'dish' ? 'dish' : 'vcost'); return; }
  const pickDish = e.target.closest('[data-pick-dish]');
  if (pickDish) {
    const d = dishById(pickDish.dataset.pickDish);
    if (d) {
      wiz = {step: 3, id: d.id, name: d.name, lines: (d.lines || []).map(l => ({id: l.id, qty: l.qty})),
             extras: (d.extras || []).map(x => ({name: x.name, cost: x.cost}))};
      srvDish = null;
      paintWiz();
      askDishCost();
    }
    return;
  }
  const nameChip = e.target.closest('[data-name]');
  if (nameChip) {
    const inp = $('dishName');
    if (inp) inp.value = nameChip.dataset.name;
    document.querySelectorAll('#nameChips button').forEach(b => b.classList.toggle('on', b === nameChip));
    return;
  }
  const pick = e.target.closest('[data-pick]');
  if (pick) { addLine(pick.dataset.pick); paintWiz(); return; }
  const del = e.target.closest('[data-del]');
  if (del && wiz) {
    wiz.lines = wiz.lines.filter(l => l.id !== del.dataset.del);
    paintWiz();
    return;
  }
  const quick = e.target.closest('#quickAdd');
  if (quick) {
    const inp = $('quickIn');
    const okAdd = inp && quickAdd(inp.value);
    if (okAdd) { paintWiz(); const q = $('quickIn'); if (q) q.value = ''; }
    else if (inp) { inp.value = ''; inp.placeholder = 'اكتب الاسم والسعر: فراخ ١٢٠'; inp.focus(); }
    return;
  }
  const ex = e.target.closest('[data-ex]');
  if (ex && wiz) {
    const nm = ex.dataset.ex;
    const has = wiz.extras.some(x => x.name === nm);
    if (has) wiz.extras = wiz.extras.filter(x => x.name !== nm);
    else wiz.extras.push({name: nm, cost: Number(ex.dataset.exc) || 0});
    paintWiz();
    return;
  }
  const exdel = e.target.closest('[data-exdel]');
  if (exdel && wiz) {
    wiz.extras = wiz.extras.filter(x => x.name !== exdel.dataset.exdel);
    paintWiz();
    return;
  }
  const bkAdd = e.target.closest('#bkAdd');
  if (bkAdd) {
    const inp = $('bkIn');
    const made = inp && quickAdd(inp.value, true);
    if (made) { inp.value = ''; paintBook(); }
    else if (inp) { inp.value = ''; inp.placeholder = 'اكتب الاسم والسعر: فراخ ١٢٠'; inp.focus(); }
    return;
  }
  const delItem = e.target.closest('[data-delitem]');
  if (delItem) {
    const id = delItem.dataset.delitem;
    BK.items = BK.items.filter(x => x.id !== id);
    BK.dishes.forEach(d => { d.lines = (d.lines || []).filter(l => l.id !== id); });
    bookSave();
    afterPriceEdit();
    paintBook();
    return;
  }
  if (e.target.closest('#sheetBack')) { wizBack(); return; }
  const det = e.target.closest('[data-det]');
  if (det) { openSheet(det.dataset.det); return; }
  if (e.target.closest('#taxBtn')) { openSheet('tax'); return; }
  const cb = e.target.closest('[data-cb]');
  if (cb) {
    document.querySelectorAll('#cbChips button').forEach(b => b.classList.toggle('on', b === cb));
    st.cbase = cb.dataset.cb == '1' ? 1 : 0;
    paintMix();
    return;
  }
  if (e.target.closest('#pcSw')) {
    st.perch = st.perch ? 0 : 1;
    const sw = $('pcSw');
    if (sw) {
      sw.classList.toggle('on', !!st.perch);
      sw.setAttribute('aria-checked', st.perch ? 'true' : 'false');
    }
    const lb = $('pcState');
    if (lb) {
      lb.textContent = st.perch ? 'شغال' : 'مقفول';
      lb.classList.toggle('on', !!st.perch);
    }
    paintMix();
    return;
  }
  if (e.target.closest('#mixBtn')) { openSheet('mix'); return; }
  if (e.target.closest('#goalBtn')) { openSheet('target'); return; }
  if (e.target.closest('#nowBtn')) { openSheet('current'); return; }
  if (e.target.closest('[data-close]')) { closeSheet(); return; }
  if (e.target.closest('#sheetOk')) { applySheet(); return; }
  const goalChip = e.target.closest('[data-goal]');
  if (goalChip) {
    $('goalIn').value = toAr(nf0.format(Number(goalChip.dataset.goal)));
    document.querySelectorAll('#goalChips button').forEach(b => b.classList.toggle('on', b === goalChip));
    return;
  }
  const incChip = e.target.closest('[data-inc]');
  if (incChip) {
    document.querySelectorAll('#incChips button').forEach(b => b.classList.toggle('on', b === incChip));
    st.inclusive = incChip.dataset.inc == '1' ? 1 : 0;
    return;
  }
});

// معاينة القنوات جوه الشيت قبل ما تتطبق: العمولة والصافي والمنيو لكل قناة
function paintMix() {
  const el = $('mixNote');
  if (!el) return;
  const nums = readInputs();
  const ch = {};
  CHKEYS.forEach(k => {
    const si = $('s_' + k), ci = $('c_' + k);
    ch[k] = {
      s: si ? Math.min(1, Math.max(0, parseNum(si.value) / 100)) : 0,
      c: ci ? Math.min(0.9, Math.max(0, parseNum(ci.value) / 100)) : 0
    };
  });
  const fees = Math.min(0.9, Math.max(0, parseNum(($('feesIn') || {}).value || '') / 100));
  const totalS = ch.shop.s + ch.app.s + ch.corp.s;
  const norm = totalS > 1 ? totalS : 1;
  const paid = nums.price * (1 - st.discount);
  const net = st.inclusive == 1 ? paid / (1 + st.vat) : paid;
  const rate = {shop: ch.shop.c, app: ch.app.c + fees, corp: ch.corp.c + fees};
  let blend = 0;
  CHKEYS.forEach(k => { blend += ch[k].s * rate[k]; });
  blend = blend / norm;
  // أساس العمولة: الصافي قبل الضريبة، أو الإجمالي اللي دفعه العميل
  const baseAmt = st.cbase == 1 ? paid : net;
  const comm = blend * baseAmt;
  const netAfter = net - comm;
  const margin = netAfter - nums.vcost;
  CHKEYS.forEach(k => {
    const e = $('sum_' + k);
    if (!e) return;
    const sh = ch[k].s / norm;
    if (sh <= 0) { e.textContent = 'مش شغالة'; return; }
    const cm = sh * rate[k] * baseAmt;
    let txt = fmt0(sh * 100) + '٪';
    if (rate[k] > 0) {
      txt += ' · عمولة ' + money(cm) + ' · منيو ' + money(net / (1 - rate[k]));
    } else {
      txt += ' · مفيش عمولة';
    }
    if (st.perch) {
      const soloMargin = net - rate[k] * baseAmt - nums.vcost;
      txt += soloMargin > 0
        ? ' · لوحده ' + fmt0(Math.ceil(nums.fixed / soloMargin - 1e-9)) + ' فاتورة'
        : ' · لوحده مفيش تعادل';
    }
    e.textContent = txt;
  });
  let txt = 'صافي الفاتورة ' + money(netAfter) + ' بعد عمولة ' + money(comm) + ' ↗' +
    (st.cbase == 1 ? ' على الإجمالي المدفوع' : ' على الصافي قبل الضريبة');
  if (margin > 0) {
    txt += ' · الهامش ' + money(margin) + ' · التعادل ' +
      fmt0(Math.ceil(nums.fixed / margin - 1e-9)) + ' فاتورة';
  } else {
    txt += ' · بالعمولة دي الهامش بيوصل صفر أو أقل، فمفيش تعادل.';
  }
  if (totalS > 1) txt += ' مجموع النصيب ' + fmt0(totalS * 100) + '٪، فبيتقسم على مجموعه.';
  el.textContent = txt;
}

document.addEventListener('input', e => {
  if (/^[sc]_(shop|app|corp)$/.test(e.target.id || '') || e.target.id === 'feesIn') { paintMix(); }
  const q = e.target.closest('[data-qty]');
  if (q && wiz && wiz.step === 1) {
    const id = q.dataset.qty;
    const l = wiz.lines.find(x => x.id === id);
    const it = itemById(id);
    if (l && it) {
      const raw = Math.max(0, parseNum(q.value));
      l.qty = it.unit === 'pc' ? raw : raw / 1000;
      paintLineCosts();
    }
  }
  const exq = e.target.closest('[data-excost]');
  if (exq && wiz && wiz.step === 2) {
    const ex = wiz.extras.find(x => x.name === exq.dataset.excost);
    if (ex) {
      ex.cost = r2(Math.max(0, parseNum(exq.value)));
      const li = exq.closest('[data-exline]');
      if (li) { const lc = li.querySelector('.lc'); if (lc) lc.textContent = money2(ex.cost); }
      const sum = $('wizSum');
      if (sum) sum.textContent = money2(wizSubtotal().total);
    }
  }
  const pr = e.target.closest('[data-price]');
  if (pr) {
    const it = itemById(pr.dataset.price);
    if (it) { it.price = Math.max(0, parseNum(pr.value)); it.at = today(); delete it.ex; afterPriceEdit(); }
  }
  const ws = e.target.closest('[data-waste]');
  if (ws) {
    const it = itemById(ws.dataset.waste);
    if (it) { it.waste = Math.min(0.9, Math.max(0, parseNum(ws.value) / 100)); it.at = today(); delete it.ex; afterPriceEdit(); }
  }
  const bd = e.target.closest('[data-bd]');
  if (bd && sheetKind) {
    st.bd[sheetKind][bd.dataset.bd] = Math.max(0, parseNum(bd.value));
    paintSum(sheetKind);
  }
});

// ---- events ----
['fixed', 'price', 'vcost'].forEach(k => {
  box[k].addEventListener('input', () => {
    if (k === 'vcost' && st.dish) { st.dish = null; syncCostHint(); }
    schedule();
  });
  box[k].addEventListener('focus', () => { box[k].value = toEn(box[k].value); });
  box[k].addEventListener('blur', () => {
    const n = Math.max(0, parseNum(box[k].value));
    // تكلفة الوحدة جاية من وصفة ممكن تكون بكسور، فبتتقفل على قرشين مش على جنيه
    box[k].value = n ? (k === 'vcost' ? nf2.format(n) : nf0.format(n)) : '٠';
    schedule();
  });
});

$('presets').addEventListener('click', e => {
  const b = e.target.closest('button[data-preset]');
  if (!b) return;
  const p = PRESETS[b.dataset.preset];
  if (!p) return;
  box.fixed.value = toAr(p.fixed);
  box.price.value = toAr(p.price);
  box.vcost.value = toAr(p.vcost);
  document.querySelectorAll('#presets button').forEach(x => x.classList.toggle('on', x === b));
  document.body.classList.add('busy');
  run();
});

$('modes').addEventListener('click', e => {
  const b = e.target.closest('button[data-mode]');
  if (!b || b.dataset.mode === MODE) return;
  MODE = b.dataset.mode;
  applyMode();
  writeHash(readInputs());
});

if (!readHash()) {
  box.fixed.value = toAr(30000);
  box.price.value = toAr(250);
  box.vcost.value = toAr(150);
}
// التشغيل في آخر الملف، بعد ما كل حاجة تتعرف

// ================= من الخامات للطبق =================
// كتالوج أسعار الخامات، والوصفة، وتكلفة الطبق اللي بتدخل في خانة تكلفة الوحدة.
// الحساب النهائي بيتعمل على السيرفر في /api/dish؛ اللي هنا نسخة مطابقة للعرض
// السريع (قوائم الأطباق والشارات) — نفس الصيغة: كل سطر يتقفل على قرشين قبل الجمع.
const BK_KEY = 'nuqta.book.v1';
const UNITS = {kg: 'كيلو', l: 'لتر', pc: 'قطعة'};
const DEFQTY = {kg: 0.25, l: 0.05, pc: 1};
const EXTRAS = [['تغليف', 2.5], ['غاز', 1], ['زيت تحمير', 3], ['بهارات', 1], ['صوص', 2]];
const SEED = [
  ['فراخ', 'kg', 120, 0.30], ['لحمة مفرومة', 'kg', 420, 0.20], ['أرز', 'kg', 38, 0.02],
  ['مكرونة', 'kg', 32, 0.02], ['زيت', 'l', 95, 0.0], ['طماطم', 'kg', 25, 0.15],
  ['بصل', 'kg', 18, 0.12], ['بطاطس', 'kg', 20, 0.18], ['جبنة', 'kg', 180, 0.03],
  ['خبز', 'pc', 5, 0.02]
];
const NAME_IDEAS = ['كشري', 'فراخ مشوية', 'برجر', 'طبق سلطة', 'مشروب'];

const nf2 = new Intl.NumberFormat('ar-EG', {maximumFractionDigits: 2});
const money2 = n => nf2.format(Number(n) || 0) + ' ج.م';
const r2 = x => Math.round((Number(x) || 0) * 100) / 100;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g,
  c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const today = () => new Date().toISOString().slice(0, 10);
function dayName(iso) {
  const d = iso ? new Date(iso + 'T00:00:00') : new Date();
  if (isNaN(d)) return '';
  return d.toLocaleDateString('ar-EG', {day: 'numeric', month: 'long'});
}

let BK = {items: [], dishes: [], chg: [], prev: {}, ts: 0};

function bookInit() {
  let raw = null;
  try { raw = localStorage.getItem(BK_KEY); } catch (e) { raw = null; }
  if (raw) {
    try {
      const o = JSON.parse(raw);
      if (o && Array.isArray(o.items)) {
        BK.items = o.items.filter(x => x && x.id && x.name);
        BK.dishes = Array.isArray(o.dishes) ? o.dishes : [];
        BK.chg = Array.isArray(o.chg) ? o.chg : [];
        BK.ts = Number(o.ts) || 0;
        BK.touched = true;
      }
    } catch (e) { BK.items = []; }
  }
  if (!BK.items.length) {
    BK.items = SEED.map(([name, unit, price, waste]) =>
      ({id: uid('i'), name: name, unit: unit, price: price, waste: waste, at: today(), ex: 1}));
    BK.touched = false;
    BK.ts = Date.now();
    bookSaveLocal();
  }
  BK.prev = {};
  BK.dishes.forEach(d => { BK.prev[d.id] = costOf(d).total; });
}
function bookSave() {
  // أي حفظ جاي من تعديل المستخدم: الكتاب بقى «مالكش» ومينفعش يتمسح بكتالوج قديم
  BK.touched = true;
  BK.ts = Date.now();
  bookSaveLocal();
  shopPush();
}
// نفس الكتابة من غير رفع، عشان السحب من السحابة ميعملش صدى
function bookSaveLocal() {
  try { localStorage.setItem(BK_KEY, JSON.stringify({items: BK.items, dishes: BK.dishes, chg: BK.chg, ts: BK.ts || 0})); }
  catch (e) { /* التخزين مقفول: الصفحة بتشتغل، بس مفيش حفظ */ }
}
const itemById = id => BK.items.find(x => x.id === id);

// الفاقد الافتراضي: الفراخ بتفقد كتير في التنضيف، والخضار أقل، والزيت مابيفقدش
function wasteFor(name) {
  const n = String(name);
  if (/فراخ|دجاج|بطة|حمام/.test(n)) return 0.30;
  if (/سمك|جمبري|بلطي|بوري|سالمون/.test(n)) return 0.25;
  if (/لحم|لحمة|بتلو|كندوز|ضاني|مفروم|كفتة/.test(n)) return 0.20;
  if (/زيت|سمن|زبد|سكر|ملح/.test(n)) return 0.0;
  if (/طماطم|بصل|بطاط|جزر|خيار|فلفل|بقدونس|كزبرة|باذنجان|كوسة|ملوخية|سبانخ|ليمون|ثوم|جرجير|خس|بامية/.test(n)) return 0.15;
  if (/علبة|كيس|فويل|تغليف|منديل|شوكة/.test(n)) return 0.0;
  if (/أرز|رز|مكرونة|دقيق|عدس|فول|شاي|قهوة|لبن|جبنة/.test(n)) return 0.02;
  return 0.05;
}

// «فراخ ١٢٠» ← اسم وسعر، والوحدة من الكلمة اللي في النص. آخر رقم هو السعر.
function parseItem(text) {
  let s = toEn(String(text == null ? '' : text)).replace(/٫/g, '.').replace(/[٬،]/g, ' ').trim();
  if (!s) return null;
  let unit = 'kg';
  if (/(لتر|لترات)/.test(s)) unit = 'l';
  else if (/(قطعة|قطع|حبة|حبات|عدد)/.test(s)) unit = 'pc';
  const nums = s.match(/\d+(?:\.\d+)?/g);
  if (!nums) return null;
  const price = parseFloat(nums[nums.length - 1]);
  if (!(price > 0)) return null;
  const name = s.replace(/\d+(?:\.\d+)?/g, ' ')
    .replace(/(لتر|لترات|كيلو|كيلوجرام|كجم|كج|جرام|جم|قطعة|قطع|حبة|حبات|عدد|جنيه|ج\.م)/g, ' ')
    .replace(/\s+/g, ' ').trim();
  if (!name) return null;
  return {name: name, unit: unit, price: price};
}

// سعر الخامة لكل وحدة شراء. الكمية في الوصفة بالوحدة اللي بتتشرى بيها.
function lineCost(it, qty) {
  const w = Math.min(0.9, Math.max(0, Number(it.waste) || 0));
  return r2(Math.max(0, Number(qty) || 0) / (1 - w) * (Number(it.price) || 0));
}
function costOf(d) {
  let items = 0, raw = 0;
  (d.lines || []).forEach(l => {
    const it = itemById(l.id);
    if (!it) return;
    items += lineCost(it, l.qty);
    raw += r2(Math.max(0, Number(l.qty) || 0) * (Number(it.price) || 0));
  });
  const ex = (d.extras || []).reduce((s, e) => s + r2(Number(e.cost) || 0), 0);
  return {items: r2(items), extras: r2(ex), total: r2(items + ex), noWaste: r2(raw + ex), waste: r2(items - raw)};
}
function qtyText(it, qty) {
  const q = Number(qty) || 0;
  if (!it) return '';
  if (it.unit === 'pc') return fmt1(q) + ' قطعة';
  if (q < 1) return fmt0(q * 1000) + (it.unit === 'l' ? ' مل' : ' جم');
  return fmt1(q) + ' ' + UNITS[it.unit];
}
// الكمية اللي بتتشرى فعلاً بعد الفاقد — الرقم اللي بيفسّر ليه الكيلو مش كيلو
function boughtText(it, qty) {
  const w = Math.min(0.9, Math.max(0, Number(it.waste) || 0));
  if (w <= 0) return '';
  // «بيتشرى» أول الكلام عشان السطر ما يتقريش ككمية تانية جنب كمية الطبق
  return 'بيتشرى ' + qtyText(it, (Number(qty) || 0) / (1 - w));
}
function dishById(id) { return BK.dishes.find(d => d.id === id); }

// ---- الوصفة خطوة بخطوة ----
let wiz = null;
let bookBack = 'vcost';
let srvDish = null;

function openDish() {
  bookInit();
  wiz = BK.dishes.length
    ? {step: -1, id: null, name: '', lines: [], extras: []}
    : {step: 0, id: null, name: '', lines: [], extras: []};
  srvDish = null;
  sheetKind = 'dish';
  $('sheetWrap').hidden = false;
  document.body.style.overflow = 'hidden';
  paintWiz();
}

function wizSubtotal() {
  const d = {lines: wiz.lines, extras: wiz.extras};
  return costOf(d);
}

function paintWiz() {
  const title = $('sheetTitle'), sub = $('sheetSub'), body = $('sheetBody'), ok = $('sheetOk');
  ok.classList.remove('ghost');
  const back = $('sheetBack');
  const s = wiz.step;
  back.hidden = s <= 0;

  if (s === -1) {
    title.textContent = 'وصفاتك';
    sub.textContent = 'دوس على الطبق تحطه في تكلفة الوحدة، أو ابدأ طبق جديد.';
    body.innerHTML = '<ul class="dishlist">' + BK.dishes.map(d => {
      const c = costOf(d);
      const ch = BK.chg.find(x => x.id === d.id);
      return '<li><button type="button" data-pick-dish="' + d.id + '">' +
        '<b>' + esc(d.name) + '</b><span class="dc">' + money2(c.total) + '</span>' +
        '<i>' + (d.lines || []).length + ' خامة · آخر تحديث ' + dayName(d.at) + '</i>' +
        (ch ? '<span class="chg">' + (ch.d > 0 ? '+' : '−') + money2(Math.abs(ch.d)) + '</span>' : '') +
        '</button></li>';
    }).join('') + '</ul>';
    ok.textContent = '+ طبق جديد';
    ok.classList.add('ghost');
    return;
  }

  if (s === 0) {
    title.textContent = 'إيه اسم الطبق؟';
    sub.textContent = 'اكتبه أو دوس على واحد من اللي تحت.';
    body.innerHTML = '<div class="sheet-chips" id="nameChips">' +
      NAME_IDEAS.map(n => '<button type="button" data-name="' + esc(n) + '">' + esc(n) + '</button>').join('') +
      '</div><div class="sheet-row"><label for="dishName">اسم الطبق</label>' +
      '<input id="dishName" value="' + esc(wiz.name) + '" autocomplete="off"></div>';
    ok.textContent = 'التالي';
    return;
  }

  if (s === 1) {
    title.textContent = 'إيه اللي بيتحط في الطبق؟';
    sub.textContent = 'دوس على الخامة، والكمية اللي جنبها بتتعدل.';
    const have = wiz.lines.map(l => l.id);
    const pick = BK.items.filter(it => have.indexOf(it.id) < 0);
    body.innerHTML =
      '<div class="addbox"><input id="quickIn" placeholder="اكتب: فراخ ١٢٠" autocomplete="off" inputmode="text">' +
      '<button type="button" id="quickAdd">ضيف</button></div>' +
      (wiz.lines.length
        ? '<ul class="lines" id="lines">' + wiz.lines.map(l => lineHTML(l)).join('') + '</ul>'
        : '<p class="empty">لسه مفيش حاجة. دوس على «فراخ» تحت، وبعدها «أرز»، والطبق بياخد شكل.') +
      '<p class="pickrow"><span>من كتالوج الأسعار</span>' +
      '<button type="button" class="linkbtn" id="openBook">الأسعار والفاقد</button></p>' +
      (pick.length
        ? '<div class="sheet-chips" id="pick">' + pick.map(it =>
            '<button type="button" data-pick="' + it.id + '">' + esc(it.name) +
            ' <em>' + fmt0(it.price) + '</em></button>').join('') + '</div>'
        : '<p class="empty">كل الخامات بقت في الطبق. ضيف خامة جديدة من الكاتب فوق.</p>') +
      '<div class="sheet-sum"><span>الخامات لحد دلوقتي</span><span id="wizSum">' + money2(wizSubtotal().items) + '</span></div>';
    ok.textContent = 'التالي';
    return;
  }

  if (s === 2) {
    title.textContent = 'حاجات بتتنسى';
    sub.textContent = 'تغليف وغاز وزيت التحمير. دوس على اللي بيتحط فعلاً، وعدّل الرقم لو مختلف.';
    const on = wiz.extras.map(e => e.name);
    body.innerHTML = '<div class="sheet-chips" id="exChips">' +
      EXTRAS.map(([n, c]) => '<button type="button" data-ex="' + esc(n) + '" data-exc="' + c + '"' +
        (on.indexOf(n) >= 0 ? ' class="on"' : '') + '>' + esc(n) + ' <em>' + fmt0(c) + '</em></button>').join('') +
      '</div>' +
      (wiz.extras.length
        ? '<ul class="lines ex" id="exLines">' + wiz.extras.map(e =>
            '<li data-exline="' + esc(e.name) + '"><b>' + esc(e.name) + '</b>' +
            '<div class="qwrap"><input data-excost="' + esc(e.name) + '" inputmode="decimal" value="' +
            toAr(nf2.format(e.cost)) + '"><span>ج.م</span></div>' +
            '<button class="x" type="button" data-exdel="' + esc(e.name) + '" aria-label="شيل">✕</button></li>').join('') + '</ul>'
        : '<p class="empty">مفيش حاجات زيادة. الخامات لوحدها كفاية.</p>') +
      '<div class="sheet-sum"><span>الخامات والحاجات دي</span><span id="wizSum">' + money2(wizSubtotal().total) + '</span></div>';
    ok.textContent = 'شوف التكلفة';
    return;
  }

  // s === 3: النتيجة
  const c = wizSubtotal();
  const srv = srvDish && typeof srvDish.total === 'number' ? srvDish : null;
  const total = srv ? srv.total : c.total;
  title.textContent = 'تكلفة ' + (wiz.name || 'الطبق');
  sub.textContent = 'دي اللي بتتحط في خانة تكلفة الوحدة.';
  const rows = wiz.lines.map(l => {
    const it = itemById(l.id);
    if (!it) return '';
    return '<li><span class="ln">' + esc(it.name) + '</span><span class="lq">' +
      qtyText(it, l.qty) + '</span><span class="lc">' + money2(lineCost(it, l.qty)) + '</span></li>';
  }).join('') + wiz.extras.map(e =>
    '<li><span class="ln">' + esc(e.name) + '</span><span class="lq">—</span><span class="lc">' + money2(e.cost) + '</span></li>').join('');
  body.innerHTML =
    '<div class="dcbox"><b id="dcTotal">' + money2(total) + '</b><span>ج.م للطبق</span></div>' +
    '<ul class="bklines">' + rows + '</ul>' +
    (c.waste > 0
      ? '<p class="sheet-note">الفاقد لوحده ' + money2(c.waste) + ': من غير ما تحسبه كان الطبق بـ ' +
        money2(c.noWaste) + '. الفاقد مش مصروف زيادة، هو كمية بتشتريها ومش بتقدمها.</p>'
      : '<p class="sheet-note">مفيش فاقد على الخامات دي.</p>') +
    '<p class="sheet-note" id="dcUpd">الأسعار من كتالوج الأسعار، وتتعدل في أي وقت.</p>';
  ok.textContent = 'حطها في تكلفة الوحدة';
}

function lineHTML(l) {
  const it = itemById(l.id);
  if (!it) return '';
  const shown = it.unit === 'pc' ? l.qty : l.qty * 1000;
  const unit = it.unit === 'pc' ? 'قطعة' : (it.unit === 'l' ? 'مل' : 'جم');
  return '<li data-line="' + it.id + '"><b>' + esc(it.name) + '</b>' +
    '<i>' + boughtText(it, l.qty) + '</i>' +
    '<div class="qwrap"><input data-qty="' + it.id + '" inputmode="decimal" value="' +
    toAr(nf2.format(r2(shown))) + '"><span>' + unit + '</span></div>' +
    '<span class="lc">' + money2(lineCost(it, l.qty)) + '</span>' +
    '<button class="x" type="button" data-del="' + it.id + '" aria-label="شيل">✕</button></li>';
}

function paintLineCosts() {
  if (!wiz || wiz.step !== 1) return;
  document.querySelectorAll('[data-line]').forEach(li => {
    const id = li.dataset.line;
    const l = wiz.lines.find(x => x.id === id);
    const it = itemById(id);
    if (!l || !it) return;
    const lc = li.querySelector('.lc');
    if (lc) lc.textContent = money2(lineCost(it, l.qty));
    const bi = li.querySelector('i');
    if (bi) bi.textContent = boughtText(it, l.qty);
  });
  const sum = $('wizSum');
  if (sum) sum.textContent = money2(wizSubtotal().items);
}

function addLine(id) {
  if (wiz.lines.some(l => l.id === id)) return;
  const it = itemById(id);
  if (!it) return;
  wiz.lines.push({id: id, qty: DEFQTY[it.unit] || 1});
}

function askDishCost() {
  const lines = wiz.lines.map(l => {
    const it = itemById(l.id) || {};
    return {name: it.name || '', price: Number(it.price) || 0, qty: Number(l.qty) || 0,
            waste: Math.min(0.9, Math.max(0, Number(it.waste) || 0))};
  });
  const extras = wiz.extras.map(e => ({name: e.name, cost: Number(e.cost) || 0}));
  srvDish = null;
  fetch('/api/dish', {
    method: 'POST', headers: {'content-type': 'application/json'},
    body: JSON.stringify({lines: lines, extras: extras})
  }).then(r => r.json()).then(d => {
    if (!d || typeof d.total !== 'number') return;
    srvDish = d;
    const el = $('dcTotal');
    if (el) el.textContent = money2(d.total);
  }).catch(() => { /* العرض المحلي بيفضل شغال */ });
}

function wizNext() {
  const s = wiz.step;
  if (s === -1) { wiz.step = 0; wiz.id = null; wiz.name = ''; wiz.lines = []; wiz.extras = []; srvDish = null; paintWiz(); return; }
  if (s === 0) {
    const nm = ($('dishName') ? $('dishName').value : wiz.name).trim();
    wiz.name = nm || 'طبق';
    wiz.step = 1;
    paintWiz();
    return;
  }
  if (s === 1) {
    if (!wiz.lines.length) {
      const e = document.querySelector('.empty');
      if (e) e.textContent = 'ضيف خامة واحدة على الأقل: اكتب «فراخ ١٢٠» أو دوس على خامة تحت.';
      return;
    }
    wiz.step = 2;
    paintWiz();
    return;
  }
  if (s === 2) {
    wiz.step = 3;
    paintWiz();
    askDishCost();
    return;
  }
  applyDish();
}

function wizBack() {
  if (!wiz || wiz.step <= 0) return;
  wiz.step = wiz.step - 1;
  paintWiz();
}

// تطبيق الطبق: الرقم النهائي من السيرفر لو وصل، وإلا نفس الصيغة محليًا
function applyDish() {
  const local = wizSubtotal();
  const total = srvDish && typeof srvDish.total === 'number' ? srvDish.total : local.total;
  let d = wiz.id ? dishById(wiz.id) : null;
  if (!d) {
    d = {id: uid('d'), name: wiz.name || 'طبق', lines: [], extras: [], at: today()};
    BK.dishes.push(d);
  }
  d.name = wiz.name || d.name;
  d.lines = wiz.lines.map(l => ({id: l.id, qty: l.qty}));
  d.extras = wiz.extras.map(e => ({name: e.name, cost: e.cost}));
  d.at = today();
  d.cost = total;
  st.dish = d.id;
  BK.chg = BK.chg.filter(x => x.id !== d.id);
  BK.prev[d.id] = total;
  bookSave();
  box.vcost.value = toAr(nf2.format(total));
  closeSheet();
  syncCostHint();
  schedule();
}

// خانة تكلفة الوحدة مربوطة بالوصفة لحد ما المستخدم يكتب فيها بنفسه
function syncDish() {
  if (!st.dish) return;
  const d = dishById(st.dish);
  if (!d) { st.dish = null; syncCostHint(); return; }
  const c = costOf(d).total;
  box.vcost.value = toAr(nf2.format(c));
  BK.chg = BK.chg.filter(x => x.id !== st.dish);
  syncCostHint();
}

function syncCostHint() {
  const d = st.dish ? dishById(st.dish) : null;
  const ch = d ? BK.chg.find(x => x.id === d.id) : null;
  const el = $('hintCost');
  if (!el) return;
  if (d) {
    el.textContent = 'من وصفة ' + d.name + (ch ? ' · الأسعار اتغيرت' : '');
    box.vcost.setAttribute('aria-label', 'تكلفة الوحدة من وصفة ' + d.name);
  } else {
    el.textContent = T().costHint;
    box.vcost.setAttribute('aria-label', T().costLabel);
  }
}

// ---- كتالوج الأسعار ----
function openBook(back) {
  bookBack = back || 'vcost';
  bookInit();
  sheetKind = 'book';
  $('sheetWrap').hidden = false;
  document.body.style.overflow = 'hidden';
  paintBook();
}

function paintBook() {
  const title = $('sheetTitle'), sub = $('sheetSub'), body = $('sheetBody'), ok = $('sheetOk');
  $('sheetBack').hidden = true;
  ok.classList.remove('ghost');
  title.textContent = 'كتالوج الأسعار';
  sub.textContent = 'سعر كل خامة وآخر مرة عدّلته. غيّر سعر خامة، وكل طبق فيها بيتغير معاه. اللي مكتوب جنبه «مثال» سعر مبدئي، وأول ما تعدّله العلامة بتشيل.';
  body.innerHTML =
    '<div class="addbox"><input id="bkIn" placeholder="اكتب: فراخ ١٢٠" autocomplete="off" inputmode="text">' +
    '<button type="button" id="bkAdd">ضيف</button></div>' +
    '<p class="syncrow"><span class="sdot" id="sdot"></span><span id="syncTxt">الكتالوج على السحابة</span> · ' +
    'كود المتجر <b>' + shopCode(SHOP) + '</b> ' +
    '<button class="linkbtn" type="button" id="copyLink">انسخ رابط المتجر</button></p>' +
    '<div id="chgBanner">' + chgHTML() + '</div>' +
    '<ul class="bklist">' + BK.items.map(it =>
      '<li data-item="' + it.id + '">' +
      '<div class="bk1"><b>' + esc(it.name) + '</b>' +
      '<input data-price="' + it.id + '" inputmode="decimal" value="' + toAr(nf2.format(it.price)) + '"><span>ج.م / ' + UNITS[it.unit] + '</span>' +
      '<button class="x" type="button" data-delitem="' + it.id + '" aria-label="شيل الخامة">✕</button></div>' +
      '<div class="bk2"><i>فاقد</i><input data-waste="' + it.id + '" inputmode="decimal" value="' +
      toAr(nf0.format(Math.round((Number(it.waste) || 0) * 100))) + '"><i>٪</i>' +
      (it.ex ? '<span class="ex">مثال</span>' : '') +
      '<span class="upd">آخر تحديث ' + dayName(it.at) + '</span></div>' +
      '</li>').join('') + '</ul>' +
    '<p class="sheet-note">الفاقد هو اللي بيفقد من الخامة في التنضيف والتقطيع. كيلو مشترى مش كيلو مقدّم.</p>';
  ok.textContent = 'تم';
  ok.classList.add('ghost');
  paintSync();
}

function chgHTML() {
  if (!BK.chg.length) return '';
  const names = BK.chg.map(x => {
    const d = dishById(x.id);
    return d ? d.name + ' ' + (x.d > 0 ? '+' : '−') + money2(Math.abs(x.d)) : '';
  }).filter(Boolean);
  if (!names.length) return '';
  return '<p class="chgnote">' + (names.length === 1 ? 'طبق واحد اتغير: ' : names.length + ' أطباق اتغيرت: ') +
    esc(names.join(' · ')) + '</p>';
}

// كل تعديل سعر بيقارن تكلفة الأطباق قبل وبعد، ويقول اللي اتغير
function afterPriceEdit() {
  const now = {};
  BK.dishes.forEach(d => { now[d.id] = costOf(d).total; });
  const merged = {};
  BK.chg.forEach(x => { merged[x.id] = x.d; });
  BK.dishes.forEach(d => {
    const p = BK.prev[d.id];
    if (p == null) return;
    const dlt = r2(now[d.id] - p);
    if (Math.abs(dlt) >= 0.01) merged[d.id] = r2((merged[d.id] || 0) + dlt);
  });
  BK.chg = Object.keys(merged).map(id => ({id: id, d: merged[id]})).filter(x => Math.abs(x.d) >= 0.01);
  BK.prev = now;
  // الطبق المربوط بالخانة بيتحدّث فورًا، فمش بيفضل في قايمة اللي اتغير
  if (st.dish) syncDish();
  bookSave();
  const b = $('chgBanner');
  if (b) b.innerHTML = chgHTML();
  schedule();
}

// «فراخ ١٢٠» بقت خامة في الكتالوج، ولو إحنا جوه طبق بتبقى سطر فيه
function quickAdd(text, justBook) {
  const p = parseItem(text);
  if (!p) return false;
  let it = BK.items.find(x => x.name === p.name);
  if (!it) {
    it = {id: uid('i'), name: p.name, unit: p.unit, price: p.price, waste: wasteFor(p.name), at: today()};
    BK.items.push(it);
    bookSave();
  }
  if (!justBook && wiz) addLine(it.id);
  return true;
}

// باب الوصفة جوه شيت تكلفة الوحدة
function doorHTML() {
  const d = st.dish ? dishById(st.dish) : null;
  if (!d) {
    return '<div class="door"><button type="button" class="doorbtn" id="openDish">' +
      'مش عارف تكلفة الطبق؟ احسبها من الخامات <span>←</span></button>' +
      '<p class="doorline">الخامات بسعرها وكميتها، والتكلفة تطلع لوحدها. ' +
      '<button type="button" class="linkbtn" id="openBook">كتالوج الأسعار</button></p></div>';
  }
  const c = costOf(d);
  return '<div class="door on"><button type="button" class="doorbtn" id="openDish">وصفة ' + esc(d.name) +
    ' — ' + money2(c.total) + ' <span>←</span></button>' +
    '<p class="doorline">الخانة مربوطة بالوصفة، وأي سعر بيتغير بيمشي عليها. ' +
    '<button type="button" class="linkbtn" id="openBook">كتالوج الأسعار</button></p></div>';
}

// التشغيل في آخر الملف، بعد ما كل حاجة تتعرف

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

// ---- التشغيل ----
shopInit();
bookInit();
if (st.dish) syncDish();
applyMode();
run();
shopBoot();
