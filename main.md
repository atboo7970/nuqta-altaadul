---
midad: "0.1"
module: main
imports:
  - ./lib/calc.md
  - ./lib/shop.md
permissions:
  listen: ["127.0.0.1:8788"]
  fs_read: ["frontend/"]
  db: ["/data/", "/tmp/"]
  env: ["SHOP_DB"]
static: "frontend"
---

# نقطة التعادل

حاسبة صغيرة لصاحب محل أو مؤسس شركة: بيدخل مصاريفه الثابتة في الشهر، سعر
الوحدة اللي بيبيعها، وتكلفة الوحدة عليه، فيعرف على طول كام وحدة لازم يبيعها
عشان يغطي مصاريفه ويوصل للصفر، وإيه اللي يحصل للرقم ده لو سعر أو تكلفة اتحركت.

الصفحة نفسها في `frontend/` (عربي، من اليمين للشمال، متظبطة على الموبايل)، وكل
الحساب في `lib/calc.md`. الواجهة مش بتحسب حاجة: بتاخد الأرقام من المستخدم،
تبعتها هنا، وتعرض اللي رجع.

- `/` — الصفحة (من `frontend/`).
- `/api/calc` — الأرقام والحساب (POST بـ JSON أو GET بـ query).
- `/health` — للمراقبة.

```route:GET /health
return respond(200, {"ok": true, "service": "nuqta"});
```

```route:POST /api/calc
let body = get(req, "body");
if (type_of(body) != "map") {
  return respond(400, {"error": "مفيش أرقام في الطلب."});
}
let fixed = calc.fnum(body, "fixed");
let price = calc.fnum(body, "price");
let vcost = calc.fnum(body, "vcost");
let vat = calc.fnum(body, "vat");
let disc = calc.fnum(body, "discount");
let inclusive = calc.fnum(body, "inclusive");
let target = calc.fnum(body, "target");
let current = calc.fnum(body, "current");
let s_shop = calc.fnum(body, "s_shop");
let c_shop = calc.fnum(body, "c_shop");
let s_app = calc.fnum(body, "s_app");
let c_app = calc.fnum(body, "c_app");
let s_corp = calc.fnum(body, "s_corp");
let c_corp = calc.fnum(body, "c_corp");
let fees = calc.fnum(body, "fees");
// روابط قديمة كانت بتبعت نصيب واحد وعمولة واحدة: بنحوّلها لقناة التطبيق
let share_old = calc.fnum(body, "share");
let comm_old = calc.fnum(body, "commission");
if (s_shop + s_app + s_corp == 0.0 && share_old > 0.0) {
  s_app = share_old;
  c_app = comm_old;
  s_shop = 1.0 - share_old;
}
let cbase = calc.fnum(body, "cbase");
let perch = calc.fnum(body, "pc");
return respond(200, calc.compute_mix(fixed, price, vcost, vat, int(inclusive), disc, target, current, s_shop, c_shop, s_app, c_app, s_corp, c_corp, fees, int(cbase), int(perch)));
```

```route:GET /api/calc
let query = get(req, "query");
if (type_of(query) != "map") {
  return respond(400, {"error": "مفيش أرقام في الطلب."});
}
let fixed = calc.fnum(query, "fixed");
let price = calc.fnum(query, "price");
let vcost = calc.fnum(query, "vcost");
let vat = calc.fnum(query, "vat");
let disc = calc.fnum(query, "discount");
let inclusive = calc.fnum(query, "inclusive");
let target = calc.fnum(query, "target");
let current = calc.fnum(query, "current");
let s_shop = calc.fnum(query, "s_shop");
let c_shop = calc.fnum(query, "c_shop");
let s_app = calc.fnum(query, "s_app");
let c_app = calc.fnum(query, "c_app");
let s_corp = calc.fnum(query, "s_corp");
let c_corp = calc.fnum(query, "c_corp");
let fees = calc.fnum(query, "fees");
let share_old = calc.fnum(query, "share");
let comm_old = calc.fnum(query, "commission");
if (s_shop + s_app + s_corp == 0.0 && share_old > 0.0) {
  s_app = share_old;
  c_app = comm_old;
  s_shop = 1.0 - share_old;
}
let cbase = calc.fnum(query, "cbase");
let perch = calc.fnum(query, "pc");
return respond(200, calc.compute_mix(fixed, price, vcost, vat, int(inclusive), disc, target, current, s_shop, c_shop, s_app, c_app, s_corp, c_corp, fees, int(cbase), int(perch)));
```

```route:POST /api/dish
let body = get(req, "body");
if (type_of(body) != "map") {
  return respond(400, {"error": "مفيش خامات في الطلب."});
}
let lines = get(body, "lines");
if (type_of(lines) != "list") {
  lines = [];
}
let extras = get(body, "extras");
if (type_of(extras) != "list") {
  extras = [];
}
return respond(200, calc.dish_cost(lines, extras));
```

```route:POST /api/shop
let body = get(req, "body");
if (type_of(body) != "map") {
  return respond(400, {"error": "مفيش حاجة في الطلب."});
}
let k = str(unwrap_or(get(body, "k"), ""));
let doc = str(unwrap_or(get(body, "doc"), ""));
if (!shop.valid(k)) {
  return respond(400, {"error": "كود المتجر مش صح."});
}
if (len(doc) < 2) {
  return respond(400, {"error": "مفيش كتالوج."});
}
if (len(doc) > 400000) {
  return respond(413, {"error": "الكتالوج كبير أوي."});
}
let ts = shop.save(k, doc);
return respond(200, {"ok": true, "ts": ts});
```

```route:GET /api/shop
let query = get(req, "query");
let k = str(unwrap_or(get(query, "k"), ""));
if (!shop.valid(k)) {
  return respond(400, {"error": "كود المتجر مش صح."});
}
return respond(200, shop.load(k));
```
