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
            share: 0, comm: 0, fees: 0, apps: 0, bd: {fixed: {}, vcost: {}}};
const T = () => TXT[MODE] || TXT.one;

// أرقام عربية أو إنجليزية، بفواصل أو من غيرها
function parseNum(v) {
  const s = String(v == null ? '' : v)
    .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٬،,\s]/g, '')
    .replace(/[^\d.\-]/g, '');
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : 0;
}

function readInputs() {
  return {
    fixed: Math.max(0, parseNum(box.fixed.value)),
    price: Math.max(0, parseNum(box.price.value)),
    vcost: Math.max(0, parseNum(box.vcost.value)),
    vat: st.vat, inclusive: st.inclusive, discount: st.discount,
    target: st.target, current: st.current,
    share: st.apps ? st.share : 0, commission: st.comm, fees: st.fees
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
  if (n.share > 0) h += '&s=' + n.share + '&cm=' + n.commission + '&fe=' + n.fees;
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
  if (m.s != null) st.share = Math.min(1, Math.max(0, parseNum(m.s)));
  if (m.cm != null) st.comm = Math.min(0.9, Math.max(0, parseNum(m.cm)));
  if (m.fe != null) st.fees = Math.min(0.9, Math.max(0, parseNum(m.fe)));
  if (m.s != null && parseNum(m.s) > 0) st.apps = 1;
  if (m.f == null && m.p == null && m.v == null) return false;
  box.fixed.value = toAr(parseNum(m.f));
  box.price.value = toAr(parseNum(m.p));
  box.vcost.value = toAr(parseNum(m.v));
  return true;
}

// بيغيّر الكلمات بس (عناوين الحقول، وحدة الحساب) من غير ما يلمس الأرقام.
function applyMode() {
  const t = T();
  $('lblPrice').textContent = t.priceLabel;
  $('hintPrice').textContent = t.priceHint;
  $('lblCost').textContent = t.costLabel;
  $('hintCost').textContent = t.costHint;
  $('lblMargin').textContent = t.marginLabel;
  $('mixBtn').hidden = MODE !== 'avg';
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

// سطر سعر التطبيق: بيظهر بس لما يكون شغال على تطبيقات وفيه نصيب منها
function renderAppLine(d) {
  if (d.status !== 'ok' && d.status !== 'zero_fixed') return;
  if (!st.apps || st.share <= 0 || !(Number(d.take) > 0)) return;
  const hf = $('heroFoot');
  if (hf) hf.textContent = 'على التطبيق: ' + money(d.app_price) + ' للفاتورة، زيادة ' +
    fmt1(d.app_markup_pct) + '٪ على سعر المحل';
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
  const mixOn = st.apps && st.share > 0 && (st.comm + st.fees) > 0;
  $('mixBtn').classList.toggle('on', mixOn);
  $('mixBtn').textContent = mixOn ? 'توصيل ' + fmt0(st.share * 100) + '٪' : 'توصيل';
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
    body.innerHTML = cfg.rows.map(([k, label]) =>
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
    title.textContent = 'البيع في المحل ولا عبر التطبيقات؟';
    sub.textContent = 'التطبيقات بتاخد عمولة من إجمالي الفاتورة، فكل ما نصيبها يزيد الهامش الحقيقي يقل.';
    body.innerHTML =
      '<div class="switchrow"><span>شغال على تطبيقات توصيل</span>' +
      '<button class="sw' + (st.apps ? ' on' : '') + '" id="appSw" type="button" role="switch" aria-checked="' +
      (st.apps ? 'true' : 'false') + '"></button></div>' +
      '<div id="mixFields"' + (st.apps ? '' : ' hidden') + '>' +
      '<div class="sheet-range"><span>نصيب التطبيقات</span>' +
      '<input id="shareIn" type="range" min="0" max="100" step="5" value="' + Math.round(st.share * 100) + '">' +
      '<b id="shareVal">' + fmt0(st.share * 100) + '٪</b></div>' +
      '<div class="sheet-row"><label for="commIn">عمولة التطبيق ٪</label>' +
      '<input id="commIn" inputmode="decimal" value="' + (st.comm ? toAr(nf1.format(st.comm * 100)) : '') + '"></div>' +
      '<div class="sheet-row"><label for="feesIn">مصاريف تانية ٪ (تسويق، اشتراك)</label>' +
      '<input id="feesIn" inputmode="decimal" value="' + (st.fees ? toAr(nf1.format(st.fees * 100)) : '') + '"></div>' +
      '<p class="sheet-note" id="mixNote"></p></div>';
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
    st.share = Math.min(1, Math.max(0, Number($('shareIn').value) / 100));
    st.comm = Math.min(0.9, Math.max(0, parseNum($('commIn').value)) / 100);
    closeSheet(); run(); return;
  }
  if (kind === 'tax') {
    st.vat = Math.max(0, parseNum($('vatIn').value)) / 100;
    st.discount = Math.max(0, parseNum($('discIn').value)) / 100;
    closeSheet(); run(); return;
  }
}

document.addEventListener('click', e => {
  const det = e.target.closest('[data-det]');
  if (det) { openSheet(det.dataset.det); return; }
  if (e.target.closest('#taxBtn')) { openSheet('tax'); return; }
  if (e.target.closest('#mixBtn')) { openSheet('mix'); return; }
  if (e.target.closest('#appSw')) {
    st.apps = st.apps ? 0 : 1;
    const sw = $('appSw');
    sw.classList.toggle('on', !!st.apps);
    sw.setAttribute('aria-checked', st.apps ? 'true' : 'false');
    $('mixFields').hidden = !st.apps;
    if (st.apps && !st.comm) { $('commIn').value = toAr('25'); }
    paintMix();
    return;
  }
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

// معاينة الهامش المختلط جوه الشيت قبل ما يتطبق
function paintMix() {
  const el = $('mixNote');
  const sv = $('shareVal');
  if (!el || !sv) return;
  const share = Math.min(1, Math.max(0, Number($('shareIn').value) / 100));
  sv.textContent = fmt0(share * 100) + '٪';
  const comm = Math.max(0, parseNum(($('commIn') || {}).value || '')) / 100;
  const fees = Math.max(0, parseNum(($('feesIn') || {}).value || '')) / 100;
  const take = Math.min(0.95, comm + fees);
  const nums = readInputs();
  const paid = nums.price * (1 - st.discount);
  const net = st.inclusive == 1 ? paid / (1 + st.vat) : paid;
  const blended = net - nums.vcost - share * take * paid;
  if (!(blended > 0)) {
    el.textContent = 'بالنسبة دي الهامش بيوصل صفر أو أقل، فمفيش تعادل.';
    return;
  }
  const units = Math.ceil((nums.fixed / blended) - 1e-9);
  let txt = 'الهامش الحقيقي ' + money(blended) + ' للفاتورة، والتعادل ' + fmt0(units) + ' فاتورة.';
  if (take > 0) {
    const markup = take / (1 - take) * 100;
    const price = net / (1 - take);
    txt += ' علشان تسيب نفس هامش المحل، سعر المنيو على التطبيق يبقى ' + money(price) +
      ' بدل ' + money(net) + '، يعني زيادة ' + fmt1(markup) + '٪.';
  }
  el.textContent = txt;
}

document.addEventListener('input', e => {
  if (e.target.id === 'shareIn' || e.target.id === 'commIn') { paintMix(); }
  const bd = e.target.closest('[data-bd]');
  if (bd && sheetKind) {
    st.bd[sheetKind][bd.dataset.bd] = Math.max(0, parseNum(bd.value));
    paintSum(sheetKind);
  }
});

// ---- events ----
['fixed', 'price', 'vcost'].forEach(k => {
  box[k].addEventListener('input', schedule);
  box[k].addEventListener('focus', () => { box[k].value = toEn(box[k].value); });
  box[k].addEventListener('blur', () => {
    const n = Math.max(0, parseNum(box[k].value));
    box[k].value = n ? nf0.format(n) : '٠';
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
applyMode();
run();
