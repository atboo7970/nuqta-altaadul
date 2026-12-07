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
    vcost: Math.max(0, parseNum(box.vcost.value))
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
  const h = '#m=' + MODE + '&f=' + n.fixed + '&p=' + n.price + '&v=' + n.vcost;
  if (location.hash !== h) history.replaceState(null, '', h);
}

function readHash() {
  const m = {};
  location.hash.replace(/^#/, '').split('&').forEach(kv => {
    const [k, v] = kv.split('=');
    if (k) m[k] = v;
  });
  if (m.m === 'avg') MODE = 'avg';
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
  $('heroFoot').textContent = foot || '';
}

function render(d) {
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
  const W = 320, H = 88, pl = 12, pr = 14, pt = 12, pb = 16;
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
