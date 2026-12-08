// طبقة ١٠: التشغيل. الترتيب هنا هو ترتيب البوت، ومفيش حاجة تتحسب قبله.
// ---- التشغيل ----
shopInit();
bookInit();
if (st.dish) syncDish();
applyMode();
run();
shopBoot();
