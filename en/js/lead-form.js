/**
 * English copy of /js/lead-form.js for /en/apply/ (same receiver, POST /razbor).
 * Only the error texts differ.
 * Submit stays disabled until consent; the receiver answers with ?r=ok or ?r=<code>.
 * utm marks of the link go along with the form, so we see which post brought the person.
 * A draft lives in sessionStorage so an error does not wipe the text.
 */
(function () {
  var COUNTER_ID = 113066474;
  var DRAFT_KEY = 'lead-draft-en';
  var FIELDS = ['name', 'job', 'task', 'request', 'contact'];
  var UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'];
  var ERRORS = {
    fields: 'Please fill in all required fields.',
    consent: 'Please check the box to consent to the processing of your personal data.',
    limit: 'Too many attempts. Wait a minute and try again.',
    server: 'Something went wrong. Please try again in a minute.'
  };
  var form = document.getElementById('lead-form');
  if (!form) return;
  var store = { get: function () {
    try { return JSON.parse(sessionStorage.getItem(DRAFT_KEY) || '{}'); } catch (e) { return {}; }
  }, set: function (v) {
    try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(v)); } catch (e) {}
  } };
  var query = new URLSearchParams(location.search);
  var draft = store.get();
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
  // Old waitlist links (?from=wl...) are no longer a request source.
  if (/^wl/.test(from || '')) from = '';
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
    FIELDS.forEach(function (n) { if (draft[n]) form.elements[n].value = draft[n]; });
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
