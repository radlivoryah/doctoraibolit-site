/**
 * Request form "Твой персональный агент" on /razbor/ (POST https://pay.doctoraibolit.online/razbor).
 * Submit stays disabled until consent; the receiver answers with ?r=ok or ?r=<code>.
 * utm marks of the link go along with the form, so we see which post brought the person.
 * A draft lives in sessionStorage so an error does not wipe the text.
 * From /karta/ the role and routines (and the note, if ticked) arrive via sessionStorage.
 */
(function () {
  var COUNTER_ID = 113066474;
  var DRAFT_KEY = 'lead-draft';
  var FIELDS = ['name', 'job', 'task', 'request', 'contact'];
  var UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'];
  // Hand-off from /karta/: allowed answer labels must match js/karta-blocks.js.
  var KARTA_KEY = 'karta-handoff';
  var KARTA_TTL_MS = 30 * 60 * 1000;
  var KARTA_JOBS = ['Врач', 'Свое дело или кабинет', 'Работаю в найме', 'Веду блог', 'Для себя и семьи'];
  var KARTA_TASKS = ['Переписка и запись', 'Документы и отчеты', 'Контент и соцсети',
    'Учеба и поиск информации', 'Быт и семья'];
  // Return mark left by another page that uses the same receiver.
  var RETURN_KEY = 'lead-return';
  var RETURN_PAGES = ['/vorkshop/'];
  var RETURN_TTL_MS = 30 * 60 * 1000;
  var ERRORS = {
    fields: 'Заполни, пожалуйста, все обязательные поля.',
    consent: 'Отметь согласие на обработку персональных данных.',
    limit: 'Слишком много попыток. Подожди минуту и отправь снова.',
    server: 'Не получилось отправить. Попробуй еще раз через минуту.'
  };
  if (returnToSender()) return;
  var form = document.getElementById('lead-form');
  if (!form) return;
  var store = { get: function () {
    try { return JSON.parse(sessionStorage.getItem(DRAFT_KEY) || '{}'); } catch (e) { return {}; }
  }, set: function (v) {
    try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(v)); } catch (e) {}
  } };
  var query = new URLSearchParams(location.search);
  var draft = store.get();
  // A fresh visit from /karta/ (?from=karta, no ?r=) starts a new request: the old draft is
  // dropped so two requests never mix. The map's one-shot record is read once and deleted.
  var karta = takeKarta();
  if (karta) { draft = {}; store.set({}); }
  var box = form.querySelector('input[name="consent"]');
  var button = form.querySelector('button[type="submit"]');
  var sync = function () { button.disabled = !box.checked; };
  box.addEventListener('change', sync);
  UTM.forEach(function (n) {
    // After an error the page comes back without marks: take them from the draft.
    var value = query.get(n) || draft[n];
    if (!value) return;
    var input = document.createElement('input');
    input.type = 'hidden'; input.name = n; input.value = value;
    form.appendChild(input);
  });
  // Block the visitor came from (/razbor/?from=biznes): it goes to the request as utm_content
  // and to the Telegram button as the deep link tag, so both show where the request came from.
  var from = query.get('from') || draft.from;
  if (from && /^[a-z0-9]{1,20}$/.test(from)) {
    var tg = document.getElementById('tg-alt-link');
    if (tg) tg.href = tg.href.replace(/zayavka-razbor-[a-z0-9]+$/, 'zayavka-razbor-' + from);
    if (!form.elements.utm_content) {
      var mark = document.createElement('input');
      mark.type = 'hidden'; mark.name = 'utm_content'; mark.value = from;
      form.appendChild(mark);
    }
  } else {
    from = '';
    // No block mark: put the link's utm source (and campaign) into the Telegram deep link,
    // so a request left in the bot also shows which social network brought the person.
    var src = (form.elements.utm_source || {}).value || '';
    var camp = (form.elements.utm_campaign || {}).value || '';
    var tgLink = document.getElementById('tg-alt-link');
    if (tgLink && /^[A-Za-z0-9]{1,20}$/.test(src)) {
      var tag = (src + (camp ? '_' + camp.replace(/[^A-Za-z0-9-]/g, '') : '')).slice(0, 40);
      tgLink.href = tgLink.href.replace(/zayavka-razbor-[A-Za-z0-9_-]+$/, 'zayavka-razbor-' + tag);
    }
  }
  var code = query.get('r');
  if (code === 'ok') {
    document.getElementById('lead-ok').hidden = false;
    form.hidden = true;
    store.set({});
    if (typeof window.ym === 'function') window.ym(COUNTER_ID, 'reachGoal', 'lead_call');
  } else {
    if (code) {
      var err = document.getElementById('lead-err');
      err.textContent = ERRORS[code] || ERRORS.server;
      err.hidden = false;
    }
    // Empty strings count too: a field the person cleared stays cleared after an error.
    FIELDS.forEach(function (n) {
      if (Object.prototype.hasOwnProperty.call(draft, n) && typeof draft[n] === 'string') {
        form.elements[n].value = draft[n];
      }
    });
    if (karta) {
      ['job', 'task', 'request'].forEach(function (n) {
        var f = form.elements[n];
        if (karta[n] && f) f.value = karta[n].slice(0, f.maxLength > 0 ? f.maxLength : 1000);
      });
    }
  }
  /**
   * /vorkshop/ posts to the same receiver, which always answers to /razbor/. If the request was sent
   * from there (mark in sessionStorage, js/kurs-form.js), go back with the same result code.
   * @return {boolean} True when the visitor is being sent back.
   */
  function returnToSender() {
    var mark = null;
    try {
      mark = JSON.parse(sessionStorage.getItem(RETURN_KEY) || 'null');
      sessionStorage.removeItem(RETURN_KEY);
    } catch (e) { return false; }
    var result = new URLSearchParams(location.search).get('r');
    if (!mark || !result || RETURN_PAGES.indexOf(mark.to) < 0) return false;
    if (typeof mark.ts !== 'number' || Date.now() - mark.ts > RETURN_TTL_MS) return false;
    location.replace(mark.to + '?r=' + encodeURIComponent(result) + '#zayavka');
    return true;
  }
  /**
   * Reads and deletes the record /karta/ leaves in sessionStorage. Only fixed answer labels are
   * accepted for job and task; the note comes only if the person ticked it on the map.
   * @return {?{job:string, task:string, request:string}}
   */
  function takeKarta() {
    var raw = null;
    try {
      raw = sessionStorage.getItem(KARTA_KEY);
      sessionStorage.removeItem(KARTA_KEY);
    } catch (e) { return null; }
    if (!raw || query.get('from') !== 'karta' || query.get('r')) return null;
    var d;
    try { d = JSON.parse(raw); } catch (e) { return null; }
    if (!d || typeof d.ts !== 'number' || Date.now() - d.ts > KARTA_TTL_MS || Date.now() < d.ts) return null;
    var tasks = typeof d.task === 'string' ? d.task.split(', ') : [];
    var tasksOk = tasks.length >= 1 && tasks.length <= 2 && tasks[0] !== tasks[1] &&
      tasks.every(function (x) { return KARTA_TASKS.indexOf(x) >= 0; });
    if (KARTA_JOBS.indexOf(d.job) < 0 || !tasksOk) return null;
    return { job: d.job, task: d.task, request: typeof d.request === 'string' ? d.request : '' };
  }
  form.addEventListener('submit', function () {
    var next = { from: from };
    FIELDS.concat(UTM).forEach(function (n) {
      if (form.elements[n]) next[n] = form.elements[n].value;
    });
    store.set(next);
  });
  sync();
})();
