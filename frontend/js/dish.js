// طبقة ٨: من الخامات للطبق. كتالوج الأسعار، الوصفة، وتكلفة الطبق.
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
