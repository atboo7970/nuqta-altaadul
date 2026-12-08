// طبقة ٣: الحالة. الوضع (منتج/متوسط)، الضريبة، القنوات، وقراءة الخانات.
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
