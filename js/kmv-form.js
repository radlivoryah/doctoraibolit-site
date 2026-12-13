/**
 * Course waitlist form on /ildar/#kurs (POST https://pay.doctoraibolit.online/waitlist).
 * Submit stays disabled until consent; the receiver answers with ?wl=ok or ?wl=<code>.
 * A draft lives in sessionStorage so an error does not wipe the text.
 */
(function () {
  var COUNTER_ID = 113066474;
  var DRAFT_KEY = 'waitlist-draft';
  var FIELDS = ['name', 'contact', 'note'];
  var ERRORS = {
    fields: 'Заполните, пожалуйста, имя и контакт.',
    consent: 'Отметьте согласие на обработку персональных данных.',
    limit: 'Слишком много попыток. Подождите минуту и отправьте снова.',
    server: 'Не получилось отправить. Попробуйте еще раз через минуту.'
  };
  var form = document.getElementById('wl-form');
  if (!form) return;
  var box = form.querySelector('input[name="consent"]');
  var button = form.querySelector('button[type="submit"]');
  var sync = function () { button.disabled = !box.checked; };
  box.addEventListener('change', sync);
  var code = new URLSearchParams(location.search).get('wl');
  if (code === 'ok') {
    document.getElementById('wl-ok').hidden = false;
    form.hidden = true;
    try { sessionStorage.removeItem(DRAFT_KEY); } catch (e) {}
    if (typeof window.ym === 'function') window.ym(COUNTER_ID, 'reachGoal', 'kurs_waitlist');
  } else {
    if (code) {
      var err = document.getElementById('wl-err');
      err.textContent = ERRORS[code] || ERRORS.server;
      err.hidden = false;
    }
    try {
      var draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || '{}');
      FIELDS.forEach(function (n) { if (draft[n]) form.elements[n].value = draft[n]; });
    } catch (e) {}
  }
  form.addEventListener('submit', function () {
    var draft = {};
    FIELDS.forEach(function (n) { draft[n] = form.elements[n].value; });
    try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); } catch (e) {}
  });
  sync();
})();
