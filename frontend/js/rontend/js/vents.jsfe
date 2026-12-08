// طبقة ٧: الأحداث. كل مستمع واحد هنا، وبينده دالة من طبقة تانية.
// ---- events ----
['fixed', 'price', 'vcost'].forEach(k => {
  box[k].addEventListener('input', () => {
    if (k === 'vcost' && st.dish) { st.dish = null; syncCostHint(); }
    schedule();
  });
  box[k].addEventListener('focus', () => { box[k].value = toEn(box[k].value); });
  box[k].addEventListener('blur', () => {
    const n = Math.max(0, parseNum(box[k].value));
    // تكلفة الوحدة جاية من وصفة ممكن تكون بكسور، فبتتقفل على قرشين مش على جنيه
    box[k].value = n ? (k === 'vcost' ? nf2.format(n) : nf0.format(n)) : '٠';
    schedule();
  });
});

$('presets').addEventListener('click', e => {
  const b = e.target.closest('button[data-preset]');
  if (!b) return;
  const p = PRESETS[b.dataset.preset];
  if (!p) return;
  box.fixed.value = toAr(p.fixed);
  box.price.value = toAr(p.price);
  box.vcost.value = toAr(p.vcost);
  document.querySelectorAll('#presets button').forEach(x => x.classList.toggle('on', x === b));
  document.body.classList.add('busy');
  run();
});

$('modes').addEventListener('click', e => {
  const b = e.target.closest('button[data-mode]');
  if (!b || b.dataset.mode === MODE) return;
  MODE = b.dataset.mode;
  applyMode();
  writeHash(readInputs());
});

if (!readHash()) {
  box.fixed.value = toAr(30000);
  box.price.value = toAr(250);
  box.vcost.value = toAr(150);
}
// التشغيل في آخر الملف، بعد ما كل حاجة تتعرف
