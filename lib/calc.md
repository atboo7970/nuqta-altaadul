---
midad: "0.1"
module: calc
---

# الحساب

كل الأرقام في البرنامج بتتحسب هنا، في مكان واحد، عشان الصفحة والاختبارات
يستخدموا نفس الدالة بالظبط.

المعادلة اللي الكل بيعرفها: **نقطة التعادل = التكاليف الثابتة ÷ (سعر الوحدة −
التكلفة المتغيرة للوحدة)**. الفرق بين السعر والتكلفة هو اللي بيسيب الوحدة
تساهم في تغطية المصاريف الثابتة، ولذلك بنسميه **هامش المساهمة**.

فيه تلات حالات مش رياضة عادية ولازم تتقال بصراحة:
- السعر أقل من التكلفة المتغيرة (أو يساويها): مفيش نقطة تعادل خالص، وكل وحدة
  بتزود الخسارة.
- التكاليف الثابتة صفر: نقطة التعادل صفر، أول وحدة بتبيعها مكسب.
- السعر صفر: مفيش دخل أصلاً، فمفيش تعادل.

والوحدات بتتقرّب لفوق دايماً: لو الحساب طلع ٢٨٥٫٧ وحدة، لازم تبيع ٢٨٦، لأنك
مش هتبيع سبع وحدة.

```fn
function ascii_digits(s: string): string {
  let out = s;
  let ar = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
  let en = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
  let i = 0;
  while (i < 10) {
    out = replace(out, at(ar, i), at(en, i));
    i = i + 1;
  }
  out = replace(out, "٬", "");
  out = replace(out, "،", "");
  out = replace(out, " ", "");
  return out;
}
```

```fn
function fnum(m: map, k: string): float {
  let raw = get(m, k);
  let s = trim(ascii_digits(str(unwrap_or(raw, ""))));
  if (len(s) == 0) {
    return 0.0;
  }
  let p = float.parse(s);
  if (is_none(p)) {
    return 0.0;
  }
  return float(unwrap_or(p, 0.0));
}
```

```fn
function ceil_int(x: float): number {
  let n = int(x);
  if (float(n) < x) {
    n = n + 1;
  }
  return n;
}
```

```fn
function pounds(x: float): number {
  if (x < 0.0) {
    return 0 - int((0.0 - x) + 0.5);
  }
  return int(x + 0.5);
}
```

```fn
function units_for(fixed: float, price: float, vcost: float): number {
  if (price <= 0.0) {
    return -1;
  }
  let c = price - vcost;
  if (c <= 0.0) {
    return -1;
  }
  let raw = fixed / c;
  if (raw <= 0.0) {
    return 0;
  }
  return ceil_int(raw);
}
```

```fn
function row(key: string, fixed: float, price: float, vcost: float): map {
  let r = {};
  put(r, "key", key);
  put(r, "units", units_for(fixed, price, vcost));
  return r;
}
```

```fn
function compute(fixed_in: float, price_in: float, vcost_in: float): map {
  let fixed = fixed_in;
  if (fixed < 0.0) {
    fixed = 0.0;
  }
  let price = price_in;
  if (price < 0.0) {
    price = 0.0;
  }
  let vcost = vcost_in;
  if (vcost < 0.0) {
    vcost = 0.0;
  }

  let out = {};
  put(out, "fixed", fixed);
  put(out, "price", price);
  put(out, "vcost", vcost);
  let margin = price - vcost;
  put(out, "margin", margin);

  if (price <= 0.0) {
    put(out, "status", "no_price");
    put(out, "units", -1);
    return out;
  }

  if (margin <= 0.0) {
    put(out, "status", "no_margin");
    put(out, "units", -1);
    put(out, "loss_per_unit", pounds(0.0 - margin));
    put(out, "min_price", pounds(vcost + 1.0));
    put(out, "margin_pct", margin / price * 100.0);
    return out;
  }

  let units = units_for(fixed, price, vcost);
  put(out, "units", units);
  if (units == 0) {
    put(out, "status", "zero_fixed");
  } else {
    put(out, "status", "ok");
  }
  put(out, "revenue", pounds(float(units) * price));
  put(out, "margin_pct", margin / price * 100.0);
  put(out, "per_day", ceil_int(float(units) / 30.0));
  put(out, "per_week", ceil_int(float(units) / 4.0));
  put(out, "profit_at_units", pounds(float(units) * margin - fixed));

  let scen = [];
  push(scen, row("price_up", fixed, price * 1.1, vcost));
  push(scen, row("price_down", fixed, price * 0.9, vcost));
  push(scen, row("vcost_up", fixed, price, vcost * 1.1));
  push(scen, row("vcost_down", fixed, price, vcost * 0.9));
  push(scen, row("fixed_up", fixed * 1.1, price, vcost));
  push(scen, row("fixed_down", fixed * 0.9, price, vcost));
  put(out, "scenarios", scen);
  return out;
}
```
