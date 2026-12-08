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
return respond(200, calc.from_request(body));
```

```route:GET /api/calc
let query = get(req, "query");
if (type_of(query) != "map") {
  return respond(400, {"error": "مفيش أرقام في الطلب."});
}
return respond(200, calc.from_request(query));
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
