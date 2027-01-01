/**
 * Request form of /vorkshop/ (workshop question, Shef 10043, 10105). It posts to the same receiver as
 * /razbor/ (POST https://pay.doctoraibolit.online/razbor), so the request is stored and sent to
 * Shef the usual way; the hidden field "request" is the workshop and the optional day. The receiver always
 * answers with a redirect to /razbor/?r=<code>; js/lead-form.js sees the return mark left here
 * and brings the visitor back to /vorkshop/?r=<code>#zayavka.
 */
(function () {
  var COUNTER_ID = 113066474;
  var DRAFT_KEY = 'kurs-draft';
  // The mark must match RETURN_KEY in js/lead-form.js.
  var RETURN_KEY = 'lead-return';
  var DEFAULT_CAMPAIGN = 'vorkshop-2027';
  var FIELDS = ['name', 'contact', 'job', 'task', 'request'];
  var UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'];
  var ERRORS = {
    fields: 'Заполни, пожалуйста, все поля.',
    consent: 'Отметь согласие на обработку персональных данных.',
    limit: 'Слишком много попыток. Подожди минуту и отправь снова.',
    server: 'Не получилось отправить. Попробуй еще раз через минуту.'
  };
  var form = document.getElementById('kurs-form');
  if (!form) return;

  /** @return {Object<string, string>} Saved draft or an empty object. */
  function readDraft() {
    try { return JSON.parse(sessionStorage.getItem(DRAFT_KEY) || '{}'); } catch (e) { return {}; }
  }
  /** @param {string} key @param {Object} value */
  function save(key, value) {
    try { sessionStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage blocked */ }
  }

  var query = new URLSearchParams(location.search);
  var draft = readDraft();
  UTM.forEach(function (name) {
    var value = query.get(name) || draft[name] || (name === 'utm_campaign' ? DEFAULT_CAMPAIGN : '');
    if (!value) return;
    var input = document.createElement('input');
    input.type = 'hidden'; input.name = name; input.value = value;
    form.appendChild(input);
  });

  var box = form.elements.consent;
  var button = form.querySelector('button[type="submit"]');
  function sync() { button.disabled = !box.checked; }
  box.addEventListener('change', sync);

  var code = query.get('r');
  if (code === 'ok') {
    document.getElementById('kurs-ok').hidden = false;
    form.hidden = true;
    save(DRAFT_KEY, {});
    if (typeof window.ym === 'function') window.ym(COUNTER_ID, 'reachGoal', 'vorkshop_lead');
  } else {
    if (code) {
      var err = document.getElementById('kurs-err');
      err.textContent = ERRORS[code] || ERRORS.server;
      err.hidden = false;
    }
    FIELDS.forEach(function (name) {
      if (typeof draft[name] === 'string') form.elements[name].value = draft[name];
    });
  }
  form.addEventListener('submit', function () {
    var next = {};
    FIELDS.concat(UTM).forEach(function (name) {
      if (form.elements[name]) next[name] = form.elements[name].value;
    });
    save(DRAFT_KEY, next);
    save(RETURN_KEY, { to: '/vorkshop/', ts: Date.now() });
  });
  sync();
})();

/** Carry the utm marks of the page to the shop, so a payment shows where the person came from. */
(function () {
  var query = new URLSearchParams(location.search);
  document.querySelectorAll('a.js-pay').forEach(function (link) {
    var url = new URL(link.href);
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'].forEach(function (name) {
      if (query.get(name)) url.searchParams.set(name, query.get(name));
    });
    link.href = url.toString();
  });
})();

/** Bottom button on phones: shown after the first screen, hidden while the form is visible. */
(function () {
  var bar = document.getElementById('k-bar');
  var hero = document.getElementById('k-go');
  var target = document.getElementById('zayavka');
  if (!bar || !hero || !target || !('IntersectionObserver' in window)) return;
  var seen = { hero: true, target: false };
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      seen[entry.target === hero ? 'hero' : 'target'] = entry.isIntersecting;
    });
    bar.classList.toggle('on', !seen.hero && !seen.target);
  });
  observer.observe(hero);
  observer.observe(target);
})();
