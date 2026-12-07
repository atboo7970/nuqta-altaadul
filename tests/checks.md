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
put(r1, "name", "فراخ");
put(r1, "price", 120.0);
put(r1, "qty", 0.25);
put(r1, "waste", 0.3);
push(l1, r1);
let r2 = {};
put(r2, "name", "أرز");
put(r2, "price", 38.0);
put(r2, "qty", 0.15);
put(r2, "waste", 0.02);
push(l1, r2);
let r3 = {};
put(r3, "name", "زيت");
put(r3, "price", 95.0);
put(r3, "qty", 0.03);
put(r3, "waste", 0.0);
push(l1, r3);
let e1 = [];
let x1 = {};
put(x1, "name", "تغليف");
put(x1, "cost", 2.5);
push(e1, x1);
let x2 = {};
put(x2, "name", "غاز");
put(x2, "cost", 1.0);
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
put(r1b, "name", "فراخ");
put(r1b, "price", 120.0);
put(r1b, "qty", 0.25);
put(r1b, "waste", 0.0);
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

print("");
print("النتيجة: " + str(pass) + " من " + str(total));
if (pass == total) {
  print("ALL PASSED");
}
```
