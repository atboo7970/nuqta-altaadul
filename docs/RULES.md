---
midad: "0.1"
module: rules
---

# قواعد الحساب

القواعد مكتوبة بمداد نفسها: كل قاعدة دالة، وكل مثال بيتنفّذ. التشغيل: `midad run docs/RULES.md`.

## ١. المدخلات

المدخلات كلها أرقام مداد، والحدود جوّه الدوال نفسها.

```fn
function defaults(): map {
  let m = {};
  put(m, "F", 0.0); // التكاليف الثابتة في الشهر
  put(m, "P", 0.0); // سعر الفاتورة قبل الخصم
  put(m, "V", 0.0); // تكلفة الوحدة
  put(m, "t", 0.0); // نسبة الضريبة، ٠ ≤ t < ١
  put(m, "i", 0); // ١ = السعر شامل الضريبة
  put(m, "d", 0.0); // نسبة الخصم، بتتقفل عند ٠٫٩٥
  put(m, "f", 0.0); // مصاريف إضافية على التطبيقات
  put(m, "b", 0); // ٠ = العمولة على الصافي، ١ = على المدفوع
  put(m, "p", 0); // ١ = تعادل لكل قناة لوحده
  return m;
}
```

النصيب لكل قناة: `s_shop`، `s_app`، `s_corp` من ٠ لـ ١. والعمولة: `c_shop`، `c_app`، `c_corp`.

## ٢. أدوات التقفيل

```fn
function round2(x: float): float {
  // الجنيه ١٠٠ قرش: بنقفل على قرشين قبل أي قسمة.
  let scaled = x * 100.0;
  let n = int(scaled + 0.5);
  if (scaled < 0.0) {
    n = 0 - int((0.0 - scaled) + 0.5);
  }
  return float(n) / 100.0;
}
```

```fn
function up(x: float): number {
  // سقف: مفيش كسر وحدة.
  let n = int(x);
  if (float(n) < x) {
    n = n + 1;
  }
  return n;
}
```

```fn
function clamp(x: float, lo: float, hi: float): float {
  let y = x;
  if (y < lo) {
    y = lo;
  }
  if (y > hi) {
    y = hi;
  }
  return y;
}
```

## ٣. المبالغ المشتقة

```fn
function paid_of(P: float, d: float): float {
  // ٣٫١ الإجمالي اللي دفعه العميل
  return round2(P * (1.0 - clamp(d, 0.0, 0.95)));
}
```

```fn
function net_of(P: float, d: float, t: float, i: number): float {
  // ٣٫٢ الصافي بعد الخصم والضريبة. الضريبة بتتشال من السعر، مش مصروف.
  let gross = P * (1.0 - clamp(d, 0.0, 0.95));
  let out = gross;
  if (i == 1) {
    let denom = 1.0 + clamp(t, 0.0, 10.0);
    if (denom > 0.0) {
      out = gross / denom;
    }
  }
  out = round2(out);
  if (out < 0.0) {
    return 0.0;
  }
  return out;
}
```

## ٤. العمولة

```fn
function rate_of(c: float, f: float, app: number): float {
  // ٤٫١ نسبة القناة. المصاريف الإضافية على التطبيقات بس.
  let r = clamp(c, 0.0, 0.9);
  if (app == 1) {
    r = r + clamp(f, 0.0, 0.9);
  }
  return clamp(r, 0.0, 0.95);
}
```

```fn
function base_of(b: number, net: float, paid: float): float {
  // ٤٫٢ أساس العمولة: الصافي (ديفولت) أو المدفوع.
  if (b == 1) {
    return paid;
  }
  return net;
}
```

```fn
function shares_norm(s_shop: float, s_app: float, s_corp: float): list {
  // ٤٫٣ النسب بتتطبع على ١٠٠٪ لو مجموعها عدّى ١.
  let a = clamp(s_shop, 0.0, 1.0);
  let b = clamp(s_app, 0.0, 1.0);
  let c = clamp(s_corp, 0.0, 1.0);
  let total = a + b + c;
  let out = [];
  if (total > 1.0) {
    push(out, a / total);
    push(out, b / total);
    push(out, c / total);
    return out;
  }
  push(out, a);
  push(out, b);
  push(out, c);
  return out;
}
```

```fn
function blend_of(sh: list, r_shop: float, r_app: float, r_corp: float): float {
  // ٤٫٣ متوسط نسبة العمولة على الفاتورة الواحدة
  return float(at(sh, 0)) * r_shop + float(at(sh, 1)) * r_app + float(at(sh, 2)) * r_corp;
}
```

```fn
function comm_of(blend: float, base: float): float {
  // ٤٫٤ عمولة الفاتورة
  return round2(blend * base);
}
```

```fn
function comm_chan_of(share: float, rate: float, base: float): float {
  // ٤٫٤ نصيب القناة: مجموعه لازم يساوي عمولة الفاتورة
  return round2(share * rate * base);
}
```

## ٥. الصافي والهامش

```fn
function net_after_of(net: float, comm: float): float {
  // ٥٫١ الصافي بعد العمولة، ده اللي بيتعرض في سطر لوحده
  return round2(net - comm);
}
```

```fn
function margin_of(net_after: float, V: float): float {
  // ٥٫٢ هامش الوحدة
  return round2(net_after - V);
}
```

## ٦. التعادل

```fn
function units_of(F: float, margin: float): number {
  // ٦٫١ الوحدات. ١− يعني مفيش تعادل.
  if (margin <= 0.0) {
    return -1;
  }
  let raw = F / margin;
  if (raw <= 0.0) {
    return 0;
  }
  return up(raw);
}
```

```fn
function profit_at_of(N: number, margin: float, F: float): float {
  // ٦٫٢ المكسب عند رقم معيّن
  return round2(float(N) * margin - F);
}
```

```fn
function target_units_of(F: float, T: float, margin: float): number {
  // ٦٫٣ الهدف. T = ٠ يعني مفيش هدف.
  if (T <= 0.0) {
    return -1;
  }
  return units_of(F + T, margin);
}
```

```fn
function shift10(F: float, P: float, V: float, blend: float): list {
  // ٦٫٤ ست حالات: سعر، تكلفة، ثابت × ٠٫٩ و ١٫١
  // المبلغ بيتقفل بعد التحريك: 3000 x 1.1 مش 3300 بالظبط في الفلوت،
  // ولو سيبناه كده السقف بيطلع 67 بدل 66.
  let out = [];
  push(out, row_shift("price_up", F, round2(P * 1.1), V, blend));
  push(out, row_shift("price_down", F, round2(P * 0.9), V, blend));
  push(out, row_shift("vcost_up", F, P, round2(V * 1.1), blend));
  push(out, row_shift("vcost_down", F, P, round2(V * 0.9), blend));
  push(out, row_shift("fixed_up", round2(F * 1.1), P, V, blend));
  push(out, row_shift("fixed_down", round2(F * 0.9), P, V, blend));
  return out;
}
```

```fn
function row_shift(key: string, F: float, P: float, V: float, blend: float): map {
  // P هنا هو الصافي، من غير ضريبة ولا خصم
  let r = {};
  put(r, "key", key);
  put(r, "units", units_of(F, margin_of(net_after_of(P, comm_of(blend, P)), V)));
  return r;
}
```

## ٧. تعادل القناة الواحدة (إعداد)

```fn
function units_solo_of(F: float, net: float, rate: float, base: float, V: float): number {
  // ٧٫١ لو الفواتير كلها على القناة دي. النصيب مابيدخلش هنا.
  let margin = margin_of(net_after_of(net, comm_of(rate, base)), V);
  return units_of(F, margin);
}
```

## ٨. سعر المنيو

```fn
function menu_of(net: float, rate: float): float {
  // ٨٫١ السعر اللي بيسيب نفس الصافي
  if (rate <= 0.0) {
    return net;
  }
  return round2(net / (1.0 - clamp(rate, 0.0, 0.95)));
}
```

```fn
function markup_of(rate: float): float {
  // ٨٫٢ الزيادة مش العمولة: ٢٥٪ عمولة = ٣٣٫٣٣٪ زيادة
  let r = clamp(rate, 0.0, 0.95);
  if (r <= 0.0) {
    return 0.0;
  }
  return r / (1.0 - r) * 100.0;
}
```

## ٩. الأمثلة محسوبة

```fn
function check(name: string, got: float, want: float): boolean {
  if (got == want) {
    print("ok    " + name + " = " + str(got));
    return true;
  }
  print("FAIL  " + name + " = " + str(got) + " والمتوقع " + str(want));
  return false;
}
```

```exec
let pass = 0;
let total = 0;

// الأساس: F=3000، P=100، V=40، من غير ضريبة ولا خصم ← paid = net = 100
let F = 3000.0;
let P = 100.0;
let V = 40.0;
let paid = paid_of(P, 0.0);
let net = net_of(P, 0.0, 0.0, 0);

// مثال ١: كل الفواتير على تطبيق التوصيل بعمولة ٢٥٪
let r_app = rate_of(0.25, 0.0, 1);
let sh1 = shares_norm(0.0, 1.0, 0.0);
let bl1 = blend_of(sh1, 0.0, r_app, 0.0);
let cm1 = comm_of(bl1, base_of(0, net, paid));
let na1 = net_after_of(net, cm1);
let mg1 = margin_of(na1, V);
total = total + 1;
if (check("مثال ١ blend", bl1, 0.25)) { pass = pass + 1; }
total = total + 1;
if (check("مثال ١ comm", cm1, 25.0)) { pass = pass + 1; }
total = total + 1;
if (check("مثال ١ net_after", na1, 75.0)) { pass = pass + 1; }
total = total + 1;
if (check("مثال ١ margin", mg1, 35.0)) { pass = pass + 1; }
total = total + 1;
if (check("مثال ١ units", float(units_of(F, mg1)), 86.0)) { pass = pass + 1; }
total = total + 1;
if (check("مثال ١ menu", menu_of(net, r_app), 133.33)) { pass = pass + 1; }
total = total + 1;
if (check("مثال ١ markup", round2(markup_of(r_app)), 33.33)) { pass = pass + 1; }

// مثال ٢: ٦٠٪ محل و٤٠٪ تطبيق ٢٥٪
let sh2 = shares_norm(0.6, 0.4, 0.0);
let bl2 = blend_of(sh2, 0.0, 0.25, 0.0);
let cm2 = comm_of(bl2, net);
let na2 = net_after_of(net, cm2);
let mg2 = margin_of(na2, V);
total = total + 1;
if (check("مثال ٢ blend", bl2, 0.1)) { pass = pass + 1; }
total = total + 1;
if (check("مثال ٢ comm", cm2, 10.0)) { pass = pass + 1; }
total = total + 1;
if (check("مثال ٢ net_after", na2, 90.0)) { pass = pass + 1; }
total = total + 1;
if (check("مثال ٢ margin", mg2, 50.0)) { pass = pass + 1; }
total = total + 1;
if (check("مثال ٢ units", float(units_of(F, mg2)), 60.0)) { pass = pass + 1; }
total = total + 1;
if (check("مثال ٢ solo shop", float(units_solo_of(F, net, 0.0, net, V)), 50.0)) { pass = pass + 1; }
total = total + 1;
if (check("مثال ٢ solo app", float(units_solo_of(F, net, 0.25, net, V)), 86.0)) { pass = pass + 1; }
let cm_shop = comm_chan_of(0.6, 0.0, net);
let cm_app = comm_chan_of(0.4, 0.25, net);
total = total + 1;
if (check("مثال ٢ مجموع القنوات = العمولة", cm_shop + cm_app, cm2)) { pass = pass + 1; }

// مثال ٣: سعر ١١٤ شامل ضريبة ١٤٪
let P3 = 114.0;
let paid3 = paid_of(P3, 0.0);
let net3 = net_of(P3, 0.0, 0.14, 1);
let cm3net = comm_of(0.25, base_of(0, net3, paid3));
let cm3paid = comm_of(0.25, base_of(1, net3, paid3));
total = total + 1;
if (check("مثال ٣ net", net3, 100.0)) { pass = pass + 1; }
total = total + 1;
if (check("مثال ٣ comm على الصافي", cm3net, 25.0)) { pass = pass + 1; }
total = total + 1;
if (check("مثال ٣ units على الصافي", float(units_of(F, margin_of(net_after_of(net3, cm3net), V))), 86.0)) { pass = pass + 1; }
total = total + 1;
if (check("مثال ٣ comm على المدفوع", cm3paid, 28.5)) { pass = pass + 1; }
total = total + 1;
if (check("مثال ٣ net_after على المدفوع", net_after_of(net3, cm3paid), 71.5)) { pass = pass + 1; }
total = total + 1;
if (check("مثال ٣ margin على المدفوع", margin_of(net_after_of(net3, cm3paid), V), 31.5)) { pass = pass + 1; }
total = total + 1;
if (check("مثال ٣ units على المدفوع", float(units_of(F, margin_of(net_after_of(net3, cm3paid), V))), 96.0)) { pass = pass + 1; }

// مثال ٤: نصيبين مجموعهم ١٫٢
let sh4 = shares_norm(0.6, 0.6, 0.0);
let bl4 = blend_of(sh4, 0.0, 0.25, 0.0);
let cm4 = comm_of(bl4, net);
let na4 = net_after_of(net, cm4);
total = total + 1;
if (check("مثال ٤ نصيب المحل بعد التطبيع", float(at(sh4, 0)), 0.5)) { pass = pass + 1; }
total = total + 1;
if (check("مثال ٤ blend", bl4, 0.125)) { pass = pass + 1; }
total = total + 1;
if (check("مثال ٤ comm", cm4, 12.5)) { pass = pass + 1; }
total = total + 1;
if (check("مثال ٤ net_after", na4, 87.5)) { pass = pass + 1; }
total = total + 1;
if (check("مثال ٤ margin", margin_of(na4, V), 47.5)) { pass = pass + 1; }
total = total + 1;
if (check("مثال ٤ units", float(units_of(F, margin_of(na4, V))), 64.0)) { pass = pass + 1; }

// مثال ٥: تطبيق الشركة بعمولة ١٥٪ لوحده
let r_corp = rate_of(0.15, 0.0, 1);
let cm5 = comm_of(r_corp, net);
let na5 = net_after_of(net, cm5);
total = total + 1;
if (check("مثال ٥ comm", cm5, 15.0)) { pass = pass + 1; }
total = total + 1;
if (check("مثال ٥ net_after", na5, 85.0)) { pass = pass + 1; }
total = total + 1;
if (check("مثال ٥ units", float(units_of(F, margin_of(na5, V))), 67.0)) { pass = pass + 1; }

// مثال ٦: مصاريف إضافية ٥٪ على التطبيقات بس
let r_app6 = rate_of(0.25, 0.05, 1);
let r_shop6 = rate_of(0.0, 0.05, 0);
total = total + 1;
if (check("مثال ٦ نسبة التطبيق", r_app6, 0.3)) { pass = pass + 1; }
total = total + 1;
if (check("مثال ٦ عمولة التطبيق", comm_of(r_app6, net), 30.0)) { pass = pass + 1; }
total = total + 1;
if (check("مثال ٦ نسبة المحل", r_shop6, 0.0)) { pass = pass + 1; }
total = total + 1;
if (check("مثال ٦ عمولة المحل", comm_of(r_shop6, net), 0.0)) { pass = pass + 1; }

// الحالات الحدية
total = total + 1;
if (check("حالة: هامش سالب", float(units_of(F, margin_of(90.0, 120.0))), -1.0)) { pass = pass + 1; }
total = total + 1;
if (check("حالة: ثابت صفر", float(units_of(0.0, 35.0)), 0.0)) { pass = pass + 1; }
total = total + 1;
if (check("حالة: صافي صفر", float(units_of(F, margin_of(0.0, 0.0))), -1.0)) { pass = pass + 1; }
total = total + 1;
if (check("حالة: مدفوع صفر", comm_of(0.25, paid_of(0.0, 0.0)), 0.0)) { pass = pass + 1; }
let shifts = shift10(F, P, V, 0.1);
total = total + 1;
if (check("٦٫٤ سعر +١٠٪", float(unwrap_or(get(at(shifts, 0), "units"), 0)), 51.0)) { pass = pass + 1; }
total = total + 1;
if (check("٦٫٤ سعر −١٠٪", float(unwrap_or(get(at(shifts, 1), "units"), 0)), 74.0)) { pass = pass + 1; }
total = total + 1;
if (check("٦٫٤ تكلفة +١٠٪", float(unwrap_or(get(at(shifts, 2), "units"), 0)), 66.0)) { pass = pass + 1; }
total = total + 1;
if (check("٦٫٤ تكلفة −١٠٪", float(unwrap_or(get(at(shifts, 3), "units"), 0)), 56.0)) { pass = pass + 1; }
total = total + 1;
if (check("٦٫٤ ثابت +١٠٪", float(unwrap_or(get(at(shifts, 4), "units"), 0)), 66.0)) { pass = pass + 1; }
total = total + 1;
if (check("٦٫٤ ثابت −١٠٪", float(unwrap_or(get(at(shifts, 5), "units"), 0)), 54.0)) { pass = pass + 1; }

print("");
print("النتيجة: " + str(pass) + " من " + str(total));
if (pass == total) {
  print("ALL PASSED");
}
```

## ١٠. اللي مداد مش قادر يعبّر عنه لحد دلوقتي

- المعادلة كسطر: مفيش صيغة تعريفية، فالمعادلة بقت كود أمري (`let` و `if`)، مش `units = ⌈F ÷ margin⌉` زي ما هي مكتوبة.
- شكل المدخلات: مفيش نوع بيجمع مدخلات القاعدة ومجالاتها في حاجة واحدة، فالمجالات `if` جوّه كل دالة والافتراضات خريطة نصّية في `defaults()`.
- التوصيف: مفيش طريقة تعلن بيها مدخلات القاعدة ومخرجاتها وشروطها بشكل يقراه برنامج، فاللي بيقراه برنامج هو الكود، والباقي عناوين وتعليقات.
- التقريب المالي: مفيش `ceil` ولا `round` ولا نوع عشري، و `int()` بيقص، فبنكتب `up` و `round2` بإيدينا. ودليل إن الفلوت مش فلوس: ٣٠٠٠ × ١٫١ = ٣٣٠٠٫٠٠٠٠٠٠٠٠٠٠٠٠٥، والسقف كان بيطلع ٦٧ بدل ٦٦.
- السجلات: الخرائط مفاتيح نصّية بلا شكل، فمخرجات القاعدة مش موصوفة في نوع.
- الحالات: مفيش تعداد بأسماء. عندنا `option` و `result` بس، فـ«مفيش تعادل» بقت ١−، ولو عايز السبب بيتحط في `Err` بخريطة جوّاها.
- الوحدات: مفيش نوع يقول «ده جنيه» أو «ده نسبة»، فالخلط بينهم مش بيمسكه المترجم.
- الاختبارات: مفيش `assert`، فالأمثلة بتقارن وتطبع وتعدّ بنفسها.
- الكلمات: `function` و `let` و `if` و `return` إنجليزي، فأي قاعدة مكتوبة بمداد فيها إنجليزي من غير ما تقصد.
