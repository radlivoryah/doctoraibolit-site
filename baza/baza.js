const all = (s) => [...document.querySelectorAll(s)];
const q = document.getElementById('q');
let kind = 'Все';

function apply() {
  const word = q ? q.value.trim().toLowerCase() : '';
  let shown = 0;
  all('.mat').forEach((m) => {
    m.hidden = (kind !== 'Все' && m.dataset.kind !== kind) || !m.textContent.toLowerCase().includes(word);
    if (!m.hidden) shown += 1;
  });
  const none = document.getElementById('none');
  if (none) none.hidden = shown > 0;
}

if (q) q.oninput = apply;
all('.chipb').forEach((b) => {
  b.onclick = () => {
    kind = b.dataset.k;
    all('.chipb').forEach((x) => x.setAttribute('aria-pressed', x === b));
    apply();
  };
});
all('.cp').forEach((b) => {
  const label = b.textContent;
  b.onclick = async () => {
    const text = b.closest('.code,.ai').querySelector('pre').textContent;
    let ok = true;
    try { await navigator.clipboard.writeText(text); } catch (e) { ok = false; }
    b.textContent = ok ? 'Скопировано' : 'Не вышло, выдели текст';
    setTimeout(() => { b.textContent = label; }, 1800);
  };
});
