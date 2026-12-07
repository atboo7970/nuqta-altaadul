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

print("");
print("النتيجة: " + str(pass) + " من " + str(total));
if (pass == total) {
  print("ALL PASSED");
}
```
