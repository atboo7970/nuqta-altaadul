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
  r = put(r, "key", key);
  r = put(r, "units", units_for(fixed, price, vcost));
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
  out = put(out, "fixed", fixed);
  out = put(out, "price", price);
  out = put(out, "vcost", vcost);
  let margin = price - vcost;
  out = put(out, "margin", margin);

  if (price <= 0.0) {
    out = put(out, "status", "no_price");
    out = put(out, "units", -1);
    return out;
  }

  if (margin <= 0.0) {
    out = put(out, "status", "no_margin");
    out = put(out, "units", -1);
    out = put(out, "loss_per_unit", pounds(0.0 - margin));
    out = put(out, "min_price", pounds(vcost + 1.0));
    out = put(out, "margin_pct", margin / price * 100.0);
    return out;
  }

  let units = units_for(fixed, price, vcost);
  out = put(out, "units", units);
  if (units == 0) {
    out = put(out, "status", "zero_fixed");
  } else {
    out = put(out, "status", "ok");
  }
  out = put(out, "revenue", pounds(float(units) * price));
  out = put(out, "margin_pct", margin / price * 100.0);
  out = put(out, "per_day", ceil_int(float(units) / 30.0));
  out = put(out, "per_week", ceil_int(float(units) / 4.0));
  out = put(out, "profit_at_units", pounds(float(units) * margin - fixed));

  let scen = [];
  push(scen, row("price_up", fixed, price * 1.1, vcost));
  push(scen, row("price_down", fixed, price * 0.9, vcost));
  push(scen, row("vcost_up", fixed, price, vcost * 1.1));
  push(scen, row("vcost_down", fixed, price, vcost * 0.9));
  push(scen, row("fixed_up", fixed * 1.1, price, vcost));
  push(scen, row("fixed_down", fixed * 0.9, price, vcost));
  out = put(out, "scenarios", scen);
  return out;
}
```

```fn
function net_of(price: float, vat: float, inclusive: number, disc: float): float {
  // الضريبة والخصم بيتحسبوا على السعر الإجمالي اللي العميل بيدفعه.
  // لو السعر شامل الضريبة، الصافي = الإجمالي ÷ (١ + نسبة الضريبة).
  // الخصم بينزّل الإجمالي الأول، وبعدين بنشيل الضريبة منه.
  let d = disc;
  if (d < 0.0) {
    d = 0.0;
  }
  if (d > 0.95) {
    d = 0.95;
  }
  let gross = price * (1.0 - d);
  if (inclusive == 1) {
    let v = vat;
    if (v < 0.0) {
      v = 0.0;
    }
    let denom = 1.0 + v;
    if (denom <= 0.0) {
      return gross;
    }
    return gross / denom;
  }
  return gross;
}
```

```fn
function units_from_margin(fixed: float, margin: float): number {
  if (margin <= 0.0) {
    return -1;
  }
  let raw = fixed / margin;
  if (raw <= 0.0) {
    return 0;
  }
  return ceil_int(raw);
}
```

```fn
function row2(key: string, fixed: float, netx: float, vcostx: float, share: float, comm: float, paidx: float): map {
  let m = round2(netx - vcostx - share * comm * paidx);
  let r = {};
  r = put(r, "key", key);
  r = put(r, "units", units_from_margin(fixed, m));
  return r;
}
```

```fn
function round2(x: float): float {
  // الجنيه بيتقسم ١٠٠ قرش، فبنقفل على قرشين قبل أي قسمة.
  // من غير كده ١١٤ ÷ ١٫١٤ بتطلع ٩٩٫٩٩٩٩٩٩٩٩٩٩٩٩٩٩٩٩ وبتزوّد وحدة في التعادل.
  let scaled = x * 100.0;
  let n = int(scaled + 0.5);
  if (scaled < 0.0) {
    n = 0 - int((0.0 - scaled) + 0.5);
  }
  return float(n) / 100.0;
}
```

```fn
function compute_full(fixed_in: float, price_in: float, vcost_in: float, vat: float, inclusive: number, disc: float, target: float, current: float, share_in: float, comm_in: float, fees_in: float): map {
  let fixed = fixed_in;
  if (fixed < 0.0) {
    fixed = 0.0;
  }
  let gross = price_in;
  if (gross < 0.0) {
    gross = 0.0;
  }
  let vcost = vcost_in;
  if (vcost < 0.0) {
    vcost = 0.0;
  }
  // الإجمالي اللي العميل بيدفعه بعد الخصم، والصافي بعد ما نشيل الضريبة منه.
  let d = disc;
  if (d < 0.0) {
    d = 0.0;
  }
  if (d > 0.95) {
    d = 0.95;
  }
  let paid = round2(gross * (1.0 - d));
  let net = round2(net_of(gross, vat, inclusive, disc));
  if (net < 0.0) {
    net = 0.0;
  }
  // نصيب تطبيقات التوصيل من البيع، والعمولة اللي بتاخدها من إجمالي الفاتورة.
  let share = share_in;
  if (share < 0.0) {
    share = 0.0;
  }
  if (share > 1.0) {
    share = 1.0;
  }
  let fees = fees_in;
  if (fees < 0.0) {
    fees = 0.0;
  }
  // إجمالي اللي التطبيق بياخده: العمولة + أي مصاريف تانية (تسويق، اشتراك).
  let take = comm_in + fees;
  if (take < 0.0) {
    take = 0.0;
  }
  if (take > 0.95) {
    take = 0.95;
  }
  let comm = take;

  let out = {};
  out = put(out, "fixed", fixed);
  out = put(out, "price", gross);
  out = put(out, "net_price", net);
  out = put(out, "vcost", vcost);
  out = put(out, "vat", vat);
  out = put(out, "inclusive", inclusive);
  out = put(out, "discount", disc);
  out = put(out, "paid", paid);
  out = put(out, "app_share", share);
  out = put(out, "commission", comm_in);
  out = put(out, "fees", fees);
  out = put(out, "take", take);
  // سعر المنيو على التطبيق اللي بيسيب نفس هامش المحل:
  // السعر × (١ − نسبة التطبيق) = الصافي، فالسعر = الصافي ÷ (١ − النسبة).
  // والزيادة المطلوبة = النسبة ÷ (١ − النسبة)، مش النسبة نفسها.
  let app_price = net;
  let app_markup = 0.0;
  if (take > 0.0) {
    let denom = 1.0 - take;
    app_price = round2(net / denom);
    app_markup = take / denom * 100.0;
  }
  out = put(out, "app_price", app_price);
  out = put(out, "app_markup_pct", app_markup);
  // الهامش في المحل، والهامش عبر التطبيق، والهامش المختلط بينهم.
  let inshop = round2(net - vcost);
  let app = round2(net - vcost - comm * paid);
  let margin = round2(net - vcost - share * comm * paid);
  out = put(out, "margin_inshop", inshop);
  out = put(out, "margin_app", app);
  out = put(out, "margin", margin);

  if (net <= 0.0) {
    out = put(out, "status", "no_price");
    out = put(out, "units", -1);
    return out;
  }

  if (margin <= 0.0) {
    out = put(out, "status", "no_margin");
    out = put(out, "units", -1);
    out = put(out, "loss_per_unit", pounds(0.0 - margin));
    out = put(out, "min_price", pounds(vcost + 1.0));
    out = put(out, "margin_pct", margin / net * 100.0);
    return out;
  }

  let units = units_from_margin(fixed, margin);
  out = put(out, "units", units);
  if (units == 0) {
    out = put(out, "status", "zero_fixed");
  } else {
    out = put(out, "status", "ok");
  }
  out = put(out, "revenue", pounds(float(units) * net));
  out = put(out, "margin_pct", margin / net * 100.0);
  out = put(out, "per_day", ceil_int(float(units) / 30.0));
  out = put(out, "per_week", ceil_int(float(units) / 4.0));
  out = put(out, "profit_at_units", pounds(float(units) * margin - fixed));

  // الهدف: كام وحدة لو عايز يطلع بمكسب صافي معيّن بعد ما يغطي مصاريفه
  if (target > 0.0) {
    out = put(out, "target", pounds(target));
    let ut = units_from_margin(fixed + target, margin);
    out = put(out, "units_for_target", ut);
    out = put(out, "extra_units", ut - units);
  } else {
    out = put(out, "target", 0);
    out = put(out, "units_for_target", -1);
    out = put(out, "extra_units", 0);
  }

  // واقف فين دلوقتي: بتبيع كام وحدة في الشهر فعلاً
  if (current > 0.0) {
    out = put(out, "current", pounds(current));
    out = put(out, "current_profit", pounds(current * margin - fixed));
    out = put(out, "gap_units", pounds(current) - units);
    let safe = 0.0;
    if (units > 0) {
      safe = (current - float(units)) / float(units) * 100.0;
    }
    out = put(out, "safety_pct", safe);
  } else {
    out = put(out, "current", 0);
    out = put(out, "current_profit", 0);
    out = put(out, "gap_units", 0);
    out = put(out, "safety_pct", 0.0);
  }

  let scen = [];
  push(scen, row2("price_up", fixed, net * 1.1, vcost, share, comm, paid * 1.1));
  push(scen, row2("price_down", fixed, net * 0.9, vcost, share, comm, paid * 0.9));
  push(scen, row2("vcost_up", fixed, net, vcost * 1.1, share, comm, paid));
  push(scen, row2("vcost_down", fixed, net, vcost * 0.9, share, comm, paid));
  push(scen, row2("fixed_up", fixed * 1.1, net, vcost, share, comm, paid));
  push(scen, row2("fixed_down", fixed * 0.9, net, vcost, share, comm, paid));
  out = put(out, "scenarios", scen);
  return out;
}
```

## تكلفة الطبق من الخامات

صاحب المطعم عارف سعر الفراخ النهاردة، ومش عارف تكلفة الطبق. فبندخل الخامات
بأسعارها والكمية اللي بتتحط في الطبق، والتكلفة بتطلع لوحدها وتدخل في خانة
تكلفة الوحدة، فالحسابين يبقوا حاجة واحدة.

كيلو مشترى مش كيلو مقدّم: الفراخ بتفقد حوالي ٣٠٪ في التنضيف، فاللي بيتحط في
الطبق ٢٥٠ جم بيتشرى ٢٥٠ ÷ (١ − ٠٫٣) = ٣٥٧ جم. عشان كده الفاقد **بيقسم على
(١ − نسبة الفاقد)**، مش بيتضاف بعدين: خامة بيفقد منها نصها، الكمية المطلوبة
منها بتتضاعف.

وكل سطر بيتقفل على قرشين قبل الجمع، عشان الرقم اللي في الشيت هو نفسه اللي
بيتحسب بالإيد، ومفيش كسور بتتراكم.

```fn
function cost_line(price: float, qty: float, waste: float): float {
  let p = price;
  if (p < 0.0) {
    p = 0.0;
  }
  let q = qty;
  if (q < 0.0) {
    q = 0.0;
  }
  let w = waste;
  if (w < 0.0) {
    w = 0.0;
  }
  // خامة بتفقد ٩٠٪ أو أكتر مالهاش معنى عملي، وبتقسم على صفر
  if (w > 0.9) {
    w = 0.9;
  }
  let served = q / (1.0 - w);
  return round2(served * p);
}
```

```fn
function dish_cost(lines: list, extras: list): map {
  let out = {};
  let rows = [];
  let items = 0.0;
  let raw = 0.0;
  let i = 0;
  while (i < len(lines)) {
    let l = at(lines, i);
    let price = fnum(l, "price");
    let qty = fnum(l, "qty");
    let waste = fnum(l, "waste");
    let c = cost_line(price, qty, waste);
    let c0 = cost_line(price, qty, 0.0);
    items = items + c;
    raw = raw + c0;
    let r = {};
    r = put(r, "name", str(unwrap_or(get(l, "name"), "")));
    r = put(r, "cost", c);
    r = put(r, "cost_no_waste", c0);
    push(rows, r);
    i = i + 1;
  }
  let exrows = [];
  let ex = 0.0;
  let j = 0;
  while (j < len(extras)) {
    let e = at(extras, j);
    let c = round2(fnum(e, "cost"));
    ex = ex + c;
    let r = {};
    r = put(r, "name", str(unwrap_or(get(e, "name"), "")));
    r = put(r, "cost", c);
    push(exrows, r);
    j = j + 1;
  }
  out = put(out, "lines", rows);
  out = put(out, "extras", exrows);
  out = put(out, "items_total", round2(items));
  out = put(out, "extras_total", round2(ex));
  out = put(out, "total", round2(items + ex));
  out = put(out, "no_waste_total", round2(raw + ex));
  out = put(out, "waste_cost", round2(items - raw));
  return out;
}
```

## قنوات البيع: عمولة لكل قناة لوحدها

العمولة مش حاجة واحدة: المحل مالوش عمولة، وتطبيق التوصيل بياخد نسبته، وتطبيق
الشركة نسبته تالتة. عشان كده كل قناة ليها **نصيب** من الفواتير و**عمولة** على
إجمالي فاتورتها، والعمولة بتتحسب على الفاتورة اللي العميل دفعها مش على الصافي.

الترتيب في الحسبة بقى: الفاتورة − الضريبة والخصم = **الصافي**، وناقص عمولة كل
قناة بنصيبها = **صافي بعد العمولة**، وناقص تكلفة الوحدة = **هامش الوحدة** اللي
بيتقسم عليه الثابت. العمولة بقت بند ظاهر، مش مدفون جوه الهامش.

المصاريف الإضافية (تسويق، اشتراك) بتتحسب على قنوات التطبيقات بس، لأن المحل
مابيدفعش اشتراك في نفسه. ولو مجموع النصيب عدّى ١٠٠٪ بنقسمه على مجموعه عشان
الحساب يفضل معقول بدل ما يطلع هامش سالب من غير سبب.

سعر المنيو على أي قناة = الصافي ÷ (١ − نسبة القناة)، والزيادة = النسبة ÷
(١ − النسبة). قناة بعمولة ٢٥٪ محتاجة زيادة ٣٣٫٣٪، مش ٢٥٪.

```fn
function clamp_share(x: float): float {
  if (x < 0.0) {
    return 0.0;
  }
  if (x > 1.0) {
    return 1.0;
  }
  return x;
}
```

```fn
function clamp_rate(x: float): float {
  // عمولة أكتر من ٩٠٪ بتخلي المنيو رقم خيالي، فبنقف عند ٩٠
  if (x < 0.0) {
    return 0.0;
  }
  if (x > 0.9) {
    return 0.9;
  }
  return x;
}
```

```fn
function chan_row(key: string, share: float, rate: float, base_amt: float, net: float, vcost: float, fixed: float): map {
  let r = {};
  r = put(r, "key", key);
  r = put(r, "share", share);
  r = put(r, "rate", rate);
  // نصيب القناة من العمولة على فاتورة واحدة
  r = put(r, "comm", round2(share * rate * base_amt));
  let solo_net = round2(net - rate * base_amt);
  r = put(r, "net", solo_net);
  // التعادل لو الفواتير كلها على القناة دي لوحدها
  let solo_margin = round2(solo_net - vcost);
  r = put(r, "margin_solo", solo_margin);
  if (solo_margin > 0.0) {
    r = put(r, "units_solo", units_from_margin(fixed, solo_margin));
  } else {
    r = put(r, "units_solo", -1);
  }
  let menu = net;
  let mark = 0.0;
  if (rate > 0.0) {
    let denom = 1.0 - rate;
    menu = round2(net / denom);
    mark = rate / denom * 100.0;
  }
  r = put(r, "menu", menu);
  r = put(r, "markup_pct", mark);
  return r;
}
```

```fn
function compute_mix(fixed: float, price: float, vcost: float, vat: float, inclusive: number, disc: float, target: float, current: float, s_shop_in: float, c_shop_in: float, s_app_in: float, c_app_in: float, s_corp_in: float, c_corp_in: float, fees_in: float, base_mode: number, per_chan: number): map {
  let s_shop = clamp_share(s_shop_in);
  let s_app = clamp_share(s_app_in);
  let s_corp = clamp_share(s_corp_in);
  let total = s_shop + s_app + s_corp;
  if (total > 1.0) {
    s_shop = s_shop / total;
    s_app = s_app / total;
    s_corp = s_corp / total;
  }
  let fees = clamp_rate(fees_in);
  let c_shop = clamp_rate(c_shop_in);
  let c_app = clamp_rate(c_app_in);
  let c_corp = clamp_rate(c_corp_in);
  let r_shop = c_shop;
  let r_app = c_app + fees;
  if (r_app > 0.95) {
    r_app = 0.95;
  }
  let r_corp = c_corp + fees;
  if (r_corp > 0.95) {
    r_corp = 0.95;
  }
  // متوسط العمولة على الفاتورة الواحدة بالنصيب
  let blended = s_shop * r_shop + s_app * r_app + s_corp * r_corp;
  let d0 = compute_full(fixed, price, vcost, vat, inclusive, disc, target, current, 0.0, 0.0, 0.0);
  let net = float(unwrap_or(get(d0, "net_price"), 0.0));
  let paid = float(unwrap_or(get(d0, "paid"), 0.0));
  let vcostx = float(unwrap_or(get(d0, "vcost"), 0.0));
  // أساس العمولة: الصافي قبل الضريبة (ديفولت) أو الإجمالي اللي دفعه العميل
  let base_amt = net;
  if (base_mode == 1) {
    base_amt = paid;
  }
  // بنحوّل المتوسط لنسبة على المبلغ اللي العميل دفعه، عشان الحساب يفضل على مسار واحد
  let factor = 1.0;
  if (paid > 0.0) {
    factor = base_amt / paid;
  }
  let rate_paid = blended * factor;
  if (rate_paid > 0.95) {
    rate_paid = 0.95;
  }
  // الحساب كله بيتعمل مرة واحدة على متوسط العمولة، فالأرقام القديمة تفضل زي ما هي
  let d = compute_full(fixed, price, vcost, vat, inclusive, disc, target, current, 1.0, rate_paid, 0.0);
  let chans = [];
  push(chans, chan_row("shop", s_shop, r_shop, base_amt, net, vcostx, fixed));
  push(chans, chan_row("app", s_app, r_app, base_amt, net, vcostx, fixed));
  push(chans, chan_row("corp", s_corp, r_corp, base_amt, net, vcostx, fixed));
  d = put(d, "channels", chans);
  d = put(d, "comm_base", "net");
  if (base_mode == 1) {
    d = put(d, "comm_base", "paid");
  }
  d = put(d, "comm_base_amount", round2(base_amt));
  d = put(d, "per_channel", per_chan);
  d = put(d, "blend_rate", blended);
  d = put(d, "app_share", s_app + s_corp);
  d = put(d, "share_shop", s_shop);
  d = put(d, "fees", fees);
  // الصافي بعد العمولة = الهامش + تكلفة الوحدة، فالسطرين بيتقفلوا مع بعض بالقرش
  let margin = float(unwrap_or(get(d, "margin"), 0.0));
  let net_after = round2(margin + vcostx);
  d = put(d, "net_after_comm", net_after);
  d = put(d, "comm_money", round2(net - net_after));
  return d;
}
```

```fn
// مدخل الطلب كله في مكان واحد: المسار بينده الدالة دي، واللي جوه هنا هو نفسه
// اللي كان مكتوب مرتين في المسارين (POST وGET)، بنفس الترتيب وبنفس التحويلات.
function from_request(m: map): map {
  let fixed = fnum(m, "fixed");
  let price = fnum(m, "price");
  let vcost = fnum(m, "vcost");
  let vat = fnum(m, "vat");
  let disc = fnum(m, "discount");
  let inclusive = fnum(m, "inclusive");
  let target = fnum(m, "target");
  let current = fnum(m, "current");
  let s_shop = fnum(m, "s_shop");
  let c_shop = fnum(m, "c_shop");
  let s_app = fnum(m, "s_app");
  let c_app = fnum(m, "c_app");
  let s_corp = fnum(m, "s_corp");
  let c_corp = fnum(m, "c_corp");
  let fees = fnum(m, "fees");
  // روابط قديمة كانت بتبعت نصيب واحد وعمولة واحدة: بنحوّلها لقناة التطبيق
  let share_old = fnum(m, "share");
  let comm_old = fnum(m, "commission");
  if (s_shop + s_app + s_corp == 0.0 && share_old > 0.0) {
    s_app = share_old;
    c_app = comm_old;
    s_shop = 1.0 - share_old;
  }
  let cbase = fnum(m, "cbase");
  let perch = fnum(m, "pc");
  return compute_mix(fixed, price, vcost, vat, int(inclusive), disc, target, current, s_shop, c_shop, s_app, c_app, s_corp, c_corp, fees, int(cbase), int(perch));
}
```
