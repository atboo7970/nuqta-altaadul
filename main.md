---
midad: "0.1"
module: main
imports:
  - ./lib/calc.md
permissions:
  listen: ["127.0.0.1:8788"]
  fs_read: ["static/"]
static: "static"
---

# نقطة التعادل

حاسبة صغيرة لصاحب محل أو مؤسس شركة: بيدخل مصاريفه الثابتة في الشهر، سعر
الوحدة اللي بيبيعها، وتكلفة الوحدة عليه، فيعرف على طول كام وحدة لازم يبيعها
عشان يغطي مصاريفه ويوصل للصفر، وإيه اللي يحصل للرقم ده لو سعر أو تكلفة اتحركت.

الصفحة نفسها في `static/` (عربي، من اليمين للشمال، متظبطة على الموبايل)، وكل
الحساب في `lib/calc.md`. الواجهة مش بتحسب حاجة: بتاخد الأرقام من المستخدم،
تبعتها هنا، وتعرض اللي رجع.

- `/` — الصفحة.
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
return respond(200, calc.compute(fixed, price, vcost));
```

```route:GET /api/calc
let query = get(req, "query");
if (type_of(query) != "map") {
  return respond(400, {"error": "مفيش أرقام في الطلب."});
}
let fixed = calc.fnum(query, "fixed");
let price = calc.fnum(query, "price");
let vcost = calc.fnum(query, "vcost");
return respond(200, calc.compute(fixed, price, vcost));
```
