---
midad: "0.1"
module: checks
imports:
  - ../lib/calc.md
---

# اختبارات الحساب

`midad run tests/checks.md` بيطبع سطر لكل حالة: المتوقع واللي طلع فعلاً. الحالات
المهمة هي اللي بتكسر الآلات الحاسبة العادية: سعر أقل من التكلفة، وتكاليف ثابتة
صفر، وسعر صفر، وهامش بكسور.

```fn
function check(name: string, got: string, want: string): boolean {
  if (got == want) {
    print("ok    " + name + "  = " + got);
    return true;
  }
  print("FAIL  " + name + "  got " + got + "  want " + want);
  return false;
}
```

```fn
function s(m: map, k: string): string {
  return str(unwrap_or(get(m, k), ""));
}
```

```exec
let pass = 0;
let total = 0;

// أ) ٣٠٬٠٠٠ ثابت، سعر ٢٥٠، تكلفة ١٥٠: الهامش ١٠٠، والتعادل ٣٠٠ وحدة بالظبط
let a = calc.compute(30000.0, 250.0, 150.0);
total = total + 1;
if (check("A units", s(a, "units"), "300")) { pass = pass + 1; }
total = total + 1;
if (check("A revenue", s(a, "revenue"), "75000")) { pass = pass + 1; }
total = total + 1;
if (check("A margin", s(a, "margin"), "100")) { pass = pass + 1; }
total = total + 1;
if (check("A margin_pct", s(a, "margin_pct"), "40")) { pass = pass + 1; }
total = total + 1;
if (check("A per_day", s(a, "per_day"), "10")) { pass = pass + 1; }

// ب) سعر ٩٠ وتكلفة ١٢٠: مفيش تعادل، وكل وحدة بتخسر ٣٠
let b = calc.compute(12000.0, 90.0, 120.0);
total = total + 1;
if (check("B status", s(b, "status"), "no_margin")) { pass = pass + 1; }
total = total + 1;
if (check("B loss_per_unit", s(b, "loss_per_unit"), "30")) { pass = pass + 1; }
total = total + 1;
if (check("B min_price", s(b, "min_price"), "121")) { pass = pass + 1; }

// ج) تكاليف ثابتة صفر: التعادل صفر وحدة، والإيراد صفر
let c = calc.compute(0.0, 100.0, 60.0);
total = total + 1;
if (check("C status", s(c, "status"), "zero_fixed")) { pass = pass + 1; }
total = total + 1;
if (check("C units", s(c, "units"), "0")) { pass = pass + 1; }
total = total + 1;
if (check("C revenue", s(c, "revenue"), "0")) { pass = pass + 1; }

// د) ١٠٬٠٠٠ ÷ (١٠٠ − ٦٥) = ٢٨٥٫٧ ← بتتقرّب لفوق ٢٨٦، والمكسب عندها ١٠ جنيه
let d = calc.compute(10000.0, 100.0, 65.0);
total = total + 1;
if (check("D units", s(d, "units"), "286")) { pass = pass + 1; }
total = total + 1;
if (check("D revenue", s(d, "revenue"), "28600")) { pass = pass + 1; }
total = total + 1;
if (check("D profit_at_units", s(d, "profit_at_units"), "10")) { pass = pass + 1; }

// هـ) سعر صفر: مفيش دخل أصلاً
let e = calc.compute(0.0, 0.0, 0.0);
total = total + 1;
if (check("E status", s(e, "status"), "no_price")) { pass = pass + 1; }

// و) السعر يساوي التكلفة: الهامش صفر، فمفيش تعادل برضه
let f = calc.compute(30000.0, 90.0, 90.0);
total = total + 1;
if (check("F status", s(f, "status"), "no_margin")) { pass = pass + 1; }
total = total + 1;
if (check("F loss_per_unit", s(f, "loss_per_unit"), "0")) { pass = pass + 1; }

// ز) هامش بكسر: ١ ÷ ٠٫٥ = وحدتين
let g = calc.compute(1.0, 1000.0, 999.5);
total = total + 1;
if (check("G units", s(g, "units"), "2")) { pass = pass + 1; }
total = total + 1;
if (check("G revenue", s(g, "revenue"), "2000")) { pass = pass + 1; }

// ح) سيناريو سعر +١٠٪ على الحالة أ: ٣٠٬٠٠٠ ÷ ١٢٥ = ٢٤٠
let rows = unwrap_or(get(a, "scenarios"), []);
let first = at(rows, 0);
total = total + 1;
if (check("H price_up", str(unwrap_or(get(first, "units"), -1)), "240")) { pass = pass + 1; }

// ط) تكلفة طبق من خامات حقيقية: فراخ ٢٥٠ جم بكيلو ١٢٠ وفاقد ٣٠٪، أرز ١٥٠ جم
// بكيلو ٣٨ وفاقد ٢٪، زيت ٣٠ مل بلتر ٩٥، وتغليف ٢٫٥ وغاز ١.
// فراخ: ٠٫٢٥ ÷ ٠٫٧ × ١٢٠ = ٤٢٫٨٦ | أرز: ٠٫١٥ ÷ ٠٫٩٨ × ٣٨ = ٥٫٨٢ | زيت: ٢٫٨٥
let l1 = [];
let r1 = {};
r1 = put(r1, "name", "فراخ");
r1 = put(r1, "price", 120.0);
r1 = put(r1, "qty", 0.25);
r1 = put(r1, "waste", 0.3);
push(l1, r1);
let r2 = {};
r2 = put(r2, "name", "أرز");
r2 = put(r2, "price", 38.0);
r2 = put(r2, "qty", 0.15);
r2 = put(r2, "waste", 0.02);
push(l1, r2);
let r3 = {};
r3 = put(r3, "name", "زيت");
r3 = put(r3, "price", 95.0);
r3 = put(r3, "qty", 0.03);
r3 = put(r3, "waste", 0.0);
push(l1, r3);
let e1 = [];
let x1 = {};
x1 = put(x1, "name", "تغليف");
x1 = put(x1, "cost", 2.5);
push(e1, x1);
let x2 = {};
x2 = put(x2, "name", "غاز");
x2 = put(x2, "cost", 1.0);
push(e1, x2);

let dish = calc.dish_cost(l1, e1);
total = total + 1;
if (check("T items", s(dish, "items_total"), "51.53")) { pass = pass + 1; }
total = total + 1;
if (check("T extras", s(dish, "extras_total"), "3.5")) { pass = pass + 1; }
total = total + 1;
if (check("T total", s(dish, "total"), "55.03")) { pass = pass + 1; }
total = total + 1;
if (check("T no_waste", s(dish, "no_waste_total"), "42.05")) { pass = pass + 1; }
total = total + 1;
if (check("T waste_cost", s(dish, "waste_cost"), "12.98")) { pass = pass + 1; }

// ي) الفاقد لوحده بيفرق: نفس الطبق بفاقد صفر يطلع ٣٠ مش ٤٢٫٨٦
let r1b = {};
r1b = put(r1b, "name", "فراخ");
r1b = put(r1b, "price", 120.0);
r1b = put(r1b, "qty", 0.25);
r1b = put(r1b, "waste", 0.0);
let l2 = [];
push(l2, r1b);
let d2 = calc.dish_cost(l2, []);
total = total + 1;
if (check("Y no waste", s(d2, "total"), "30")) { pass = pass + 1; }

// ك) التكلفة دي بتدخل التعادل: ٦٠٬٠٠٠ ثابت، سعر ١٢٠، تكلفة ٥٥٫٠٣ ← ٩٢٤ طبق
let k = calc.compute_full(60000.0, 120.0, 55.03, 0.0, 0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0);
total = total + 1;
if (check("K units", s(k, "units"), "924")) { pass = pass + 1; }

// ل) طبق فاضي: صفر، من غير أي انهيار
let empty = calc.dish_cost([], []);
total = total + 1;
if (check("L empty", s(empty, "total"), "0")) { pass = pass + 1; }

// م) كل الفواتير على التطبيق بعمولة ٢٥٪: الفاتورة ١٠٠ ← عمولة ٢٥، صافي ٧٥،
// هامش ٣٥ (١٠٠ − ٤٠ − ٢٥)، والتعادل ٣٠٠٠ ÷ ٣٥ = ٨٦ فاتورة.
// ومنيو التطبيق لازم يبقى ١٠٠ ÷ ٠٫٧٥ = ١٣٣٫٣٣ عشان يسيب نفس الصافي.
let m1 = calc.compute_mix(3000.0, 100.0, 40.0, 0.0, 0, 0.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.25, 0.0, 0.0, 0.0, 0, 0);
let mch = get(m1, "channels");
let mapp = at(mch, 1);
total = total + 1;
if (check("M comm", s(m1, "comm_money"), "25")) { pass = pass + 1; }
total = total + 1;
if (check("M net after", s(m1, "net_after_comm"), "75")) { pass = pass + 1; }
total = total + 1;
if (check("M margin", s(m1, "margin"), "35")) { pass = pass + 1; }
total = total + 1;
if (check("M units", s(m1, "units"), "86")) { pass = pass + 1; }
total = total + 1;
if (check("M app menu", s(mapp, "menu"), "133.33")) { pass = pass + 1; }
total = total + 1;
if (check("M app comm", s(mapp, "comm"), "25")) { pass = pass + 1; }

// ن) ٦٠٪ محل بعمولة صفر و٤٠٪ تطبيق بعمولة ٢٥٪: متوسط العمولة ١٠٪،
// فالعمولة على الفاتورة ١٠، والصافي ٩٠، والهامش ٥٠، والتعادل ٦٠ فاتورة.
let n1 = calc.compute_mix(3000.0, 100.0, 40.0, 0.0, 0, 0.0, 0.0, 0.0, 0.6, 0.0, 0.4, 0.25, 0.0, 0.0, 0.0, 0, 0);
total = total + 1;
if (check("N comm", s(n1, "comm_money"), "10")) { pass = pass + 1; }
total = total + 1;
if (check("N net after", s(n1, "net_after_comm"), "90")) { pass = pass + 1; }
total = total + 1;
if (check("N margin", s(n1, "margin"), "50")) { pass = pass + 1; }
total = total + 1;
if (check("N units", s(n1, "units"), "60")) { pass = pass + 1; }
let nch = get(n1, "channels");
let nshop = at(nch, 0);
total = total + 1;
if (check("N shop comm", s(nshop, "comm"), "0")) { pass = pass + 1; }

// س) كل الفواتير في المحل: مفيش عمولة خالص، والصافي هو الفاتورة نفسها.
let o1 = calc.compute_mix(3000.0, 100.0, 40.0, 0.0, 0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0, 0);
total = total + 1;
if (check("O comm", s(o1, "comm_money"), "0")) { pass = pass + 1; }
total = total + 1;
if (check("O net after", s(o1, "net_after_comm"), "100")) { pass = pass + 1; }
total = total + 1;
if (check("O margin", s(o1, "margin"), "60")) { pass = pass + 1; }
total = total + 1;
if (check("O units", s(o1, "units"), "50")) { pass = pass + 1; }

// ع) نصيبين مجموعهم ١٢٠٪: بيتقسم على مجموعه ٥٠٪ / ٥٠٪، فمتوسط العمولة ١٢٫٥٪.
let p1 = calc.compute_mix(3000.0, 100.0, 40.0, 0.0, 0, 0.0, 0.0, 0.0, 0.6, 0.0, 0.6, 0.25, 0.0, 0.0, 0.0, 0, 0);
total = total + 1;
if (check("P comm", s(p1, "comm_money"), "12.5")) { pass = pass + 1; }
total = total + 1;
if (check("P net after", s(p1, "net_after_comm"), "87.5")) { pass = pass + 1; }
total = total + 1;
if (check("P units", s(p1, "units"), "64")) { pass = pass + 1; }

// ف) تطبيق الشركة بعمولة ١٥٪ لوحده: عمولة ١٥، صافي ٨٥، هامش ٤٥، تعادل ٦٧.
let q1 = calc.compute_mix(3000.0, 100.0, 40.0, 0.0, 0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.15, 0.0, 0, 0);
total = total + 1;
if (check("Q comm", s(q1, "comm_money"), "15")) { pass = pass + 1; }
total = total + 1;
if (check("Q net after", s(q1, "net_after_comm"), "85")) { pass = pass + 1; }
total = total + 1;
if (check("Q units", s(q1, "units"), "67")) { pass = pass + 1; }

// ص) مصاريف إضافية ٥٪ على المحل بس: مابتدخلش، لأنها مصاريف تطبيقات.
let mixR = calc.compute_mix(3000.0, 100.0, 40.0, 0.0, 0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.05, 0, 0);
total = total + 1;
if (check("R shop fees", s(mixR, "comm_money"), "0")) { pass = pass + 1; }

// ق) نفس المصاريف على التطبيق: بتتضاف على العمولة، فالمتوسط ٣٠٪.
let mixT = calc.compute_mix(3000.0, 100.0, 40.0, 0.0, 0, 0.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.25, 0.0, 0.0, 0.05, 0, 0);
total = total + 1;
if (check("T app fees", s(mixT, "comm_money"), "30")) { pass = pass + 1; }

// ك٢) الأساس: سعر ١١٤ شامل ضريبة ١٤٪ ← الصافي ١٠٠ والإجمالي ١١٤.
// على الصافي (الديفولت): العمولة ٢٥، والصافي بعدها ٧٥، والهامش ٣٥.
let v1 = calc.compute_mix(3000.0, 114.0, 40.0, 0.14, 1, 0.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.25, 0.0, 0.0, 0.0, 0, 0);
total = total + 1;
if (check("V base net", s(v1, "comm_money"), "25")) { pass = pass + 1; }
total = total + 1;
if (check("V base net units", s(v1, "units"), "86")) { pass = pass + 1; }
total = total + 1;
if (check("V base net label", s(v1, "comm_base"), "net")) { pass = pass + 1; }

// ك٣) نفس الفاتورة والأساس على الإجمالي اللي دفعه العميل: العمولة ٢٨٫٥،
// والصافي بعدها ٧١٫٥، والهامش ٣١٫٥، والتعادل ٩٦.
let v2 = calc.compute_mix(3000.0, 114.0, 40.0, 0.14, 1, 0.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.25, 0.0, 0.0, 0.0, 1, 0);
total = total + 1;
if (check("V base paid", s(v2, "comm_money"), "28.5")) { pass = pass + 1; }
total = total + 1;
if (check("V base paid net", s(v2, "net_after_comm"), "71.5")) { pass = pass + 1; }
total = total + 1;
if (check("V base paid units", s(v2, "units"), "96")) { pass = pass + 1; }

// ك٤) تعادل كل قناة لوحدها: ٦٠٪ محل / ٤٠٪ تطبيق ٢٥٪، ثابت ٣٠٠٠، تكلفة ٤٠.
let v3 = calc.compute_mix(3000.0, 100.0, 40.0, 0.0, 0, 0.0, 0.0, 0.0, 0.6, 0.0, 0.4, 0.25, 0.0, 0.0, 0.0, 0, 1);
let v3ch = get(v3, "channels");
let v3shop = at(v3ch, 0);
let v3app = at(v3ch, 1);
total = total + 1;
if (check("V shop solo", s(v3shop, "units_solo"), "50")) { pass = pass + 1; }
total = total + 1;
if (check("V app solo", s(v3app, "units_solo"), "86")) { pass = pass + 1; }
total = total + 1;
if (check("V blended stays", s(v3, "units"), "60")) { pass = pass + 1; }

// ك٥) تطبيق الشركة بعمولة ١٥٪ بيتحفظ في الحساب زي أي قناة
let v4 = calc.compute_mix(3000.0, 100.0, 40.0, 0.0, 0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.15, 0.0, 0, 1);
let v4ch = get(v4, "channels");
let v4corp = at(v4ch, 2);
total = total + 1;
if (check("V corp rate", s(v4corp, "rate"), "0.15")) { pass = pass + 1; }
total = total + 1;
if (check("V corp solo", s(v4corp, "units_solo"), "67")) { pass = pass + 1; }

print("");
print("النتيجة: " + str(pass) + " من " + str(total));
if (pass == total) {
  print("ALL PASSED");
}
```
