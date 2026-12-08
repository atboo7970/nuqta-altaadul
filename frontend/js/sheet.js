// طبقة ٦: الشيت. تفصيل التكاليف، الضريبة، وقنوات البيع قبل ما تتطبق.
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
