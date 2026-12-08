// طبقة ١: التنسيق والأرقام. أرقام عربية/لاتينية، وتقريب، وأرقام بفواصل. مفيش حساب هنا.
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
