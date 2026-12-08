// طبقة ٥: الرسم. الهيرو والأرقام والشارت والسيناريوهات، من رد السيرفر بس.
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
