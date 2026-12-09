---
midad: "0.1"
module: shop
---

# كتالوج المتجر على السيرفر

الكتالوج والوصفات بيتحفظوا في قاعدة بيانات صغيرة على السيرفر، ومفتاحها كود
المتجر: سلسلة عشوائية طويلة بيتولّدها المتصفح أول مرة. مفيش حسابات ولا كلمات
سر، والكود نفسه هو اللي بيفصل متجر عن متجر: اللي معاه الكود بيشوف الكتالوج،
واللي مش معاه مايقدرش يوصل له ولا يعرف إنه موجود.

الكتابة بتحصل بالكود كله مرة واحدة (last write wins)، لأن اللي بيكتب هو صاحب
المحل من جهاز واحد في المرة. آخر تعديل بياخد التاريخ بتاعه عشان المتصفح يعرف
إذا كان اللي عنده أقدم من اللي على السيرفر.

```fn
function path(): string {
  let p = env.get("SHOP_DB");
  if (len(p) == 0) {
    p = "/data/shop.db";
  }
  return p;
}
```

```fn
function valid(k: string): boolean {
  // الكود اللي المتصفح بيولّده ٢٠ حرف؛ بنقبل من ١٢ لـ٦٤ من الحروف والأرقام
  if (len(k) < 12) {
    return false;
  }
  if (len(k) > 64) {
    return false;
  }
  let allowed = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-";
  let i = 0;
  while (i < len(k)) {
    if (!contains(allowed, substr(k, i, 1))) {
      return false;
    }
    i = i + 1;
  }
  return true;
}
```

```fn
function open(): number {
  let h = db.open(path());
  db.exec(h, "create table if not exists shop (k text primary key, doc text not null, ts integer not null)", []);
  return h;
}
```

```fn
function save(k: string, doc: string): number {
  let h = open();
  let t = time.now();
  db.exec(h, "insert into shop (k, doc, ts) values (?, ?, ?) on conflict(k) do update set doc = excluded.doc, ts = excluded.ts", [k, doc, t]);
  db.close(h);
  return t;
}
```

```fn
function load(k: string): map {
  let h = open();
  let rows = db.query(h, "select doc, ts from shop where k = ?", [k]);
  db.close(h);
  let out = {};
  if (len(rows) == 0) {
    out = put(out, "found", false);
    return out;
  }
  let r = at(rows, 0);
  out = put(out, "found", true);
  out = put(out, "doc", str(unwrap_or(get(r, "doc"), "")));
  out = put(out, "ts", str(unwrap_or(get(r, "ts"), 0)));
  return out;
}
```
