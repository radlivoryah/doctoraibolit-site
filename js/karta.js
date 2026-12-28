/**
 * /karta/ "Карта твоей вселенной": 5 questions, the map is built right here from KARTA_BLOCKS.
 * Nothing is sent anywhere: no fetch, no form POST. The link to /razbor/ carries only from=karta
 * and the page's utm marks; role, routines and (only if the person ticks it) the note go to the
 * form through a one-shot sessionStorage record of the same tab, never through the URL.
 */
(function (root) {
  var MAX_NEED = 2;
  var TASK_COUNT = 3;
  var NOTE_MAX = 300;
  var HANDOFF_KEY = 'karta-handoff';
  var UTM = ['utm_source', 'utm_medium', 'utm_campaign'];
  // Fixed headings and labels of the map: one source for the page and for the word count.
  var L = {
    ready: 'Карта готова', sumH: 'Что отдать нейросети первым:',
    s1: 'Три задачи, которые стоит отдать первыми', s2: 'С чего начать в первый вечер',
    s3: 'Где обычно застревают', s4: 'Чего не отдавать нейросети', s5: 'Как понять, что работает',
    was: 'Было.', now: 'Стало.', next: 'Когда первая задача станет привычкой, следующие шаги такие:',
    promptH: 'Запрос для первого шага', more: 'И по двум другим задачам:',
    agentH: 'Хочешь, чтобы агент делал это за тебя?',
    agentP: 'Оставь заявку: пришлем предложение под твою задачу и созвонимся на 15 минут.',
    local: 'Карта собрана прямо в твоем браузере. Если откроешь форму заявки, в нее перенесутся твоя роль и выбранные задачи, а заметка только если ты отметил это выше. Проверь поля перед отправкой. В Telegram бот задаст вопросы заново.'
  };

  /**
   * Builds the map from answers. Pure function, used by the page and by the node test.
   * @param {{who:string, need:string[], hours:string, exp:string, goal:string, note:string}} a
   * @param {Object} B block library (KARTA_BLOCKS)
   * @return {?Object} map sections, or null when the answers are incomplete
   */
  function buildMap(a, B) {
    var p = B.personas[a.who];
    var need = (a.need || []).filter(function (n, i, all) {
      return Object.prototype.hasOwnProperty.call(B.routines, n) && all.indexOf(n) === i;
    }).slice(0, MAX_NEED);
    if (!p || !need.length || !B.hours[a.hours] || !B.exp[a.exp] || !B.goals[a.goal]) return null;
    var order = need.concat(p.order.filter(function (n) { return need.indexOf(n) < 0; }));
    var picked = order.slice(0, TASK_COUNT);
    var main = p.scenarios[picked[0]];
    var dont = p.dont.slice();
    picked.forEach(function (n) {
      var d = p.scenarios[n].dont;
      if (dont.indexOf(d) < 0) dont.push(d);
    });
    dont = dont.concat(B.common.dont);
    var note = String(a.note || '').replace(/\s+/g, ' ').trim().slice(0, NOTE_MAX);
    return {
      title: 'Твоя вселенная: ' + p.name,
      universe: p.universe,
      phrase: p.phrase,
      goalLine: B.goals[a.goal].line,
      who: p.label,
      needLabels: need.map(function (n) { return B.routines[n]; }),
      summary: picked.map(function (n) { return p.scenarios[n].task; }),
      note: note,
      hoursText: B.hours[a.hours].text,
      tasks: picked.map(function (n) {
        var s = p.scenarios[n];
        return { routine: B.routines[n], title: s.task, bylo: s.bylo, stalo: s.stalo };
      }),
      expText: B.exp[a.exp].text,
      steps: main.steps.slice(),
      stepsFor: main.task,
      rule: B.common.rule,
      prompt: B.prompts[picked[0]].replace('{self}', p.self),
      extraTraps: picked.slice(1).map(function (n) {
        var s = p.scenarios[n];
        return { task: s.task, t: s.traps[0].t, f: s.traps[0].f };
      }),
      month: p.month,
      nextSteps: picked.slice(1).map(function (n) {
        return { task: p.scenarios[n].task, step: p.scenarios[n].steps[0] };
      }),
      traps: main.traps.map(function (t) { return { t: t.t, f: t.f }; }),
      dont: dont,
      goalText: B.goals[a.goal].text,
      agentText: B.common.agent
    };
  }

  /**
   * All visible text of a map, for word counting in tests.
   * @param {Object} m map from buildMap
   * @return {string}
   */
  function mapText(m) {
    var parts = [m.title, m.phrase, m.goalLine, m.note, m.hoursText, m.expText, m.goalText,
      m.agentText, m.stepsFor, m.rule, m.prompt, m.month].concat(m.summary, m.steps, m.dont);
    m.extraTraps.forEach(function (t) { parts.push(t.task, t.t, t.f); });
    m.nextSteps.forEach(function (t) { parts.push(t.task, t.step); });
    Object.keys(L).forEach(function (k) { parts.push(L[k]); });
    m.tasks.forEach(function () { parts.push(L.was, L.now); });
    m.tasks.forEach(function (t) { parts.push(t.title, t.bylo, t.stalo); });
    m.traps.forEach(function (t) { parts.push(t.t, t.f); });
    return parts.join(' ');
  }

  /**
   * The map as an ordered list of printable lines: one source for the PDF and the copied text.
   * @param {Object} m map from buildMap
   * @return {{k:string, t:string}[]} k: title, h (heading), b (bold line), p (paragraph)
   */
  function mapLines(m) {
    var out = [];
    function add(k, t) { if (t) out.push({ k: k, t: t }); }
    add('title', m.title); add('p', m.phrase); add('b', m.goalLine);
    add('b', L.sumH);
    m.summary.forEach(function (t, i) { add('p', (i + 1) + '. ' + t); });
    if (m.note) { add('b', 'Твоя заметка'); add('p', '«' + m.note + '»'); }
    add('h', L.s1); add('p', m.hoursText);
    m.tasks.forEach(function (t, i) {
      add('b', (i + 1) + '. ' + t.title); add('p', L.was + ' ' + t.bylo); add('p', L.now + ' ' + t.stalo);
    });
    add('h', L.s2); add('p', m.expText); add('b', 'Задача: ' + m.stepsFor + '.');
    m.steps.forEach(function (t, i) { add('p', (i + 1) + '. ' + t); });
    add('b', L.promptH); add('p', m.prompt); add('p', m.rule); add('b', L.next);
    m.nextSteps.forEach(function (t) { add('p', '• ' + t.task + ': ' + t.step); });
    add('h', L.s3);
    m.traps.forEach(function (t) { add('p', '• ' + t.t + ' ' + t.f); });
    add('b', L.more);
    m.extraTraps.forEach(function (t) { add('p', '• ' + t.task + ': ' + t.t + ' ' + t.f); });
    add('h', L.s4);
    m.dont.forEach(function (t) { add('p', '• ' + t); });
    add('h', L.s5); add('p', m.month); add('p', m.goalText); add('p', m.agentText);
    add('p', 'Материалы носят информационный характер и не являются медицинской услугой. khairovmultiverse.com/karta/');
    return out;
  }

  /**
   * Wraps JPEG pages into a minimal PDF (one image per A4 page).
   * @param {string[]} pages binary JPEG strings
   * @param {number} w image width, px
   * @param {number} h image height, px
   * @return {Uint8Array}
   */
  function jpegPdf(pages, w, h) {
    var body = '%PDF-1.4\n', offs = [], n = pages.length;
    function obj(t) { offs.push(body.length); body += offs.length + ' 0 obj\n' + t + '\nendobj\n'; }
    obj('<</Type/Catalog/Pages 2 0 R>>');
    obj('<</Type/Pages/Count ' + n + '/Kids[' + pages.map(function (_, i) { return (3 + i * 3) + ' 0 R'; }).join(' ') + ']>>');
    pages.forEach(function (jpg, i) {
      var id = 3 + i * 3, draw = 'q 595 0 0 842 0 0 cm /I Do Q';
      obj('<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</I ' + (id + 1) + ' 0 R>>>>/Contents ' + (id + 2) + ' 0 R>>');
      obj('<</Type/XObject/Subtype/Image/Width ' + w + '/Height ' + h + '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ' + jpg.length + '>>\nstream\n' + jpg + '\nendstream');
      obj('<</Length ' + draw.length + '>>\nstream\n' + draw + '\nendstream');
    });
    var xref = body.length;
    body += 'xref\n0 ' + (offs.length + 1) + '\n0000000000 65535 f \n' + offs.map(function (o) {
      return ('0000000000' + o).slice(-10) + ' 00000 n \n';
    }).join('') + 'trailer\n<</Size ' + (offs.length + 1) + '/Root 1 0 R>>\nstartxref\n' + xref + '\n%%EOF';
    var bytes = new Uint8Array(body.length);
    for (var i = 0; i < body.length; i++) bytes[i] = body.charCodeAt(i) & 255;
    return bytes;
  }

  root.KartaCore = { buildMap: buildMap, mapText: mapText, mapLines: mapLines, jpegPdf: jpegPdf, MAX_NEED: MAX_NEED, NOTE_MAX: NOTE_MAX };
  if (typeof module !== 'undefined') module.exports = root.KartaCore;
  if (typeof document === 'undefined') return;

  // ---------- page ----------
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function list(tag, cls, items, fill) {
    var l = el(tag, cls);
    items.forEach(function (it) { var li = el('li'); fill(li, it); l.appendChild(li); });
    return l;
  }
  /** Draws the map on A4 canvases and returns the PDF bytes. Synchronous: keeps the tap alive for share(). */
  function drawPdf(m) {
    var W = 1240, H = 1754, M = 100, FONT = 'px Inter, -apple-system, Arial, sans-serif';
    var style = {
      title: { f: '800 54' + FONT, lh: 66, top: 0, c: '#0B7F5E' }, h: { f: '800 38' + FONT, lh: 50, top: 40, c: '#0B7F5E' },
      b: { f: '700 28' + FONT, lh: 40, top: 20, c: '#111' }, p: { f: '400 27' + FONT, lh: 39, top: 8, c: '#222' }
    };
    var cv = el('canvas'); cv.width = W; cv.height = H;
    var g = cv.getContext('2d'), pages = [], y = M;
    function clear() { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); y = M; }
    function flush() { pages.push(atob(cv.toDataURL('image/jpeg', 0.85).split(',')[1])); }
    clear();
    mapLines(m).forEach(function (r) {
      var st = style[r.k], rows = [], cur = '';
      g.font = st.f;
      r.t.split(' ').forEach(function (w) {
        var next = cur ? cur + ' ' + w : w;
        if (cur && g.measureText(next).width > W - 2 * M) { rows.push(cur); cur = w; } else cur = next;
      });
      rows.push(cur);
      // Headings and bold lines stay together with at least two lines of what follows.
      var keep = r.k === 'p' ? Math.min(rows.length, 2) * st.lh : rows.length * st.lh + 100;
      if (y + st.top + keep > H - M) { flush(); clear(); } else if (y > M) y += st.top;
      rows.forEach(function (t) {
        if (y + st.lh > H - M) { flush(); clear(); }
        g.font = st.f; g.fillStyle = st.c; g.textBaseline = 'top';
        g.fillText(t, M, y); y += st.lh;
      });
    });
    flush();
    return jpegPdf(pages, W, H);
  }

  /** Copies text; falls back to execCommand for in-app browsers without the clipboard API. */
  function copyText(text, done, fail) {
    function old() {
      var t = el('textarea'); t.value = text; t.readOnly = true;
      t.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
      document.body.appendChild(t); t.select(); t.setSelectionRange(0, text.length);
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) {}
      t.remove();
      (ok ? done : fail)();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, old); else old();
  }

  /**
   * Phones: in-app browsers (Telegram, Threads, Instagram) ignore window.print(), so the button
   * builds a real PDF and opens the system share sheet. Computers keep the print dialog.
   */
  function savePdf(m, say) {
    var phone = root.matchMedia && root.matchMedia('(hover: none) and (pointer: coarse)').matches;
    if (!phone) { window.print(); return; }
    var hint = 'Этот браузер не дает сохранить файл. Нажми «Скопировать карту» и вставь ее в заметки или открой страницу в Safari или Chrome.';
    var file = null;
    try { file = new File([drawPdf(m)], 'karta-vselennoy.pdf', { type: 'application/pdf' }); } catch (e) {}
    if (!file || !navigator.canShare || !navigator.canShare({ files: [file] })) { say(hint); return; }
    say('');
    navigator.share({ files: [file] }).catch(function (e) { if (!e || e.name !== 'AbortError') say(hint); });
  }

  function section(h, kick) {
    var s = el('div', 'k-sec');
    if (kick) s.appendChild(el('p', 'kick', kick));
    s.appendChild(el('h2', null, h));
    return s;
  }

  function razborHref(query) {
    // Only the source marks go into the URL. The answers travel via sessionStorage of this tab.
    var q = new URLSearchParams();
    q.set('from', 'karta');
    UTM.forEach(function (n) {
      var v = query.get(n);
      if (v && /^[A-Za-z0-9_-]{1,40}$/.test(v)) q.set(n, v);
    });
    return '/razbor/?' + q.toString();
  }

  function smooth() {
    return !(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function render(m, box, query, ui) {
    box.textContent = '';
    var head = el('div', 'k-head');
    head.appendChild(el('p', 'kick', L.ready + '. ' + m.universe));
    var title = el('h2', 'k-title', m.title);
    title.tabIndex = -1;
    title.id = 'karta-title';
    head.appendChild(title);
    head.appendChild(el('p', 'k-phrase', m.phrase));
    head.appendChild(el('p', 'k-goal', m.goalLine));
    head.appendChild(el('p', 'k-sum-h', L.sumH));
    head.appendChild(list('ol', 'k-sum', m.summary, function (li, t) { li.textContent = t; }));
    var act = el('div', 'cta k-act');
    var pdf = el('button', 'btn', 'Сохранить PDF');
    pdf.type = 'button';
    var msg = el('p', 'k-hint k-save');
    msg.setAttribute('role', 'status');
    pdf.addEventListener('click', function () { savePdf(m, function (t) { msg.textContent = t; }); });
    var all = el('button', 'btn ghost', 'Скопировать карту');
    all.type = 'button';
    all.addEventListener('click', function () {
      copyText(mapLines(m).map(function (r) { return (r.k === 'p' ? '' : '\n') + r.t; }).join('\n').trim(),
        function () { all.textContent = 'Скопировано, вставь в заметки'; },
        function () { all.textContent = 'Не скопировалось'; });
    });
    var again = el('button', 'btn ghost', 'Пройти заново');
    again.type = 'button';
    again.addEventListener('click', ui.restart);
    act.appendChild(pdf); act.appendChild(all); act.appendChild(again);
    head.appendChild(act);
    head.appendChild(msg);
    box.appendChild(head);

    if (m.note) {
      var q = el('blockquote', 'k-note ym-hide-content');
      q.appendChild(el('b', null, 'Твоя заметка'));
      q.appendChild(el('span', null, '«' + m.note + '»'));
      q.appendChild(el('small', null, 'Шаги ниже относятся к выбранным вариантам. Не передавай нейросети вопросы о диагнозе, лечении и питании.'));
      box.appendChild(q);
    }

    var s1 = section(L.s1, 'Шаг 1');
    s1.appendChild(el('p', 'k-p', m.hoursText));
    m.tasks.forEach(function (t, i) {
      var c = el('div', 'card k-task');
      c.appendChild(el('p', 'k-tag', (i + 1) + '. ' + t.routine));
      c.appendChild(el('h3', null, t.title));
      var b = el('p', 'k-was'); b.appendChild(el('b', null, L.was + ' ')); b.appendChild(document.createTextNode(t.bylo));
      var s = el('p', 'k-now'); s.appendChild(el('b', null, L.now + ' ')); s.appendChild(document.createTextNode(t.stalo));
      c.appendChild(b); c.appendChild(s);
      s1.appendChild(c);
    });
    box.appendChild(s1);

    var s2 = section(L.s2, 'Шаг 2');
    s2.appendChild(el('p', 'k-p', m.expText));
    s2.appendChild(el('p', 'k-p k-for', 'Задача: ' + m.stepsFor + '.'));
    s2.appendChild(list('ol', 'k-steps', m.steps, function (li, t) { li.textContent = t; }));
    var pr = el('div', 'k-prompt');
    pr.appendChild(el('b', null, L.promptH));
    pr.appendChild(el('p', 'k-code', m.prompt));
    var copy = el('button', 'btn ghost k-copy', 'Скопировать запрос');
    copy.type = 'button';
    copy.addEventListener('click', function () {
      var done = function () { copy.textContent = 'Скопировано'; };
      var fail = function () { copy.textContent = 'Не скопировалось, выдели текст вручную'; };
      copyText(m.prompt, done, fail);
    });
    pr.appendChild(copy);
    s2.appendChild(pr);
    s2.appendChild(el('p', 'k-p', m.rule));
    s2.appendChild(el('p', 'k-sub', L.next));
    s2.appendChild(list('ul', 'k-next', m.nextSteps, function (li, t) {
      li.appendChild(el('span', 'k-tag', t.task));
      li.appendChild(document.createTextNode(t.step));
    }));
    box.appendChild(s2);

    var s3 = section(L.s3, 'Шаг 3');
    s3.appendChild(list('ul', 'k-traps', m.traps, function (li, t) {
      li.appendChild(el('b', null, t.t + ' '));
      li.appendChild(document.createTextNode(t.f));
    }));
    s3.appendChild(el('p', 'k-sub', L.more));
    s3.appendChild(list('ul', 'k-traps', m.extraTraps, function (li, t) {
      li.appendChild(el('span', 'k-tag', t.task));
      li.appendChild(el('b', null, t.t + ' '));
      li.appendChild(document.createTextNode(t.f));
    }));
    box.appendChild(s3);

    var s4 = section(L.s4, 'Безопасность');
    s4.appendChild(list('ul', 'k-dont', m.dont, function (li, t) { li.textContent = t; }));
    box.appendChild(s4);

    var s5 = section(L.s5, 'Проверка');
    s5.appendChild(el('p', 'k-p', m.month));
    s5.appendChild(el('p', 'k-p', m.goalText));
    s5.appendChild(el('p', 'k-p', m.agentText));
    box.appendChild(s5);
    box.appendChild(el('p', 'k-print-note', 'Материалы носят информационный характер и не являются медицинской услугой. khairovmultiverse.com/karta/'));

    var cta = el('div', 'k-agent');
    cta.appendChild(el('h2', null, L.agentH));
    cta.appendChild(el('p', null, L.agentP));
    var opt = null;
    if (m.note) {
      opt = el('label', 'consent k-opt');
      var box2 = el('input'); box2.type = 'checkbox'; box2.id = 'karta-carry';
      opt.appendChild(box2);
      opt.appendChild(el('span', null, 'Перенести мою заметку в заявку'));
      cta.appendChild(opt);
    }
    var go = el('div', 'cta');
    var a1 = el('a', 'btn', 'Оставить заявку');
    a1.href = razborHref(query);
    var warn = el('p', 'msg err', 'Заметка не перенеслась. Скопируй ее в форму вручную.');
    warn.hidden = true;
    a1.addEventListener('click', function (e) {
      var carry = !!(opt && opt.querySelector('input').checked);
      var data = { job: m.who, task: m.needLabels.join(', '), ts: Date.now() };
      if (carry) data.request = m.note;
      try {
        sessionStorage.setItem(HANDOFF_KEY, JSON.stringify(data));
      } catch (err) {
        if (carry) { e.preventDefault(); warn.hidden = false; }
      }
    });
    var a2 = el('a', 'btn ghost', 'Оставить заявку в Telegram');
    a2.href = 'https://t.me/doctorAImetod_bot?start=zayavka-razbor-karta';
    go.appendChild(a1); go.appendChild(a2);
    cta.appendChild(go);
    cta.appendChild(warn);
    cta.appendChild(el('p', 'note', L.local));
    box.appendChild(cta);
  }

  function init() {
    var form = document.getElementById('karta-form');
    var box = document.getElementById('karta-result');
    var sec = document.getElementById('karta-map');
    var status = document.getElementById('karta-status');
    var hint = document.getElementById('karta-hint');
    if (!form || !box || !sec || !root.KARTA_BLOCKS) return;
    var nojs = document.getElementById('karta-nojs');
    if (nojs) nojs.hidden = true;
    // The button ships disabled: without this script the form must not submit the answers into the URL.
    var submit = form.querySelector('button[type="submit"]');
    if (submit) submit.disabled = false;
    var query = new URLSearchParams(location.search);
    var note = form.elements.note;
    var count = document.getElementById('note-count');
    var needs = Array.prototype.slice.call(form.querySelectorAll('input[name="need"]'));
    var order = []; // routines in the order they were ticked: the first one is the main task
    function value(n) { var x = form.querySelector('input[name="' + n + '"]:checked'); return x ? x.value : ''; }
    function answers() {
      return { who: value('who'), hours: value('hours'), exp: value('exp'), goal: value('goal'), need: order.slice(), note: note.value };
    }
    function missing() {
      var gaps = [];
      if (!value('who')) gaps.push(1);
      if (!order.length) gaps.push(2);
      if (!value('hours')) gaps.push(3);
      if (!value('exp')) gaps.push(4);
      if (!value('goal')) gaps.push(5);
      return gaps;
    }
    function clearMap() {
      // Any change of answers makes the shown map stale: drop it together with its links.
      if (!sec.hidden || box.firstChild) {
        box.textContent = '';
        sec.hidden = true;
        document.body.classList.remove('has-map');
        status.textContent = '';
      }
      try { sessionStorage.removeItem(HANDOFF_KEY); } catch (e) {}
    }
    function sync() {
      needs.forEach(function (x) {
        var i = order.indexOf(x.value);
        if (x.checked && i < 0) order.push(x.value);
        if (!x.checked && i >= 0) order.splice(i, 1);
      });
      needs.forEach(function (x) { x.disabled = !x.checked && order.length >= MAX_NEED; });
      count.textContent = note.value.length + ' из ' + NOTE_MAX;
      if (!missing().length) hint.textContent = '';
    }
    function restart() {
      form.reset();
      order = [];
      clearMap();
      sync();
      hint.textContent = '';
      document.getElementById('karta-q').scrollIntoView({ behavior: smooth() ? 'smooth' : 'auto' });
      var first = form.querySelector('input[name="who"]');
      if (first) first.focus({ preventScroll: true });
    }
    form.addEventListener('change', function (e) {
      if (e.target === note) return; // the note fires change on blur; input already handled it
      sync(); clearMap();
    });
    note.addEventListener('input', function () { sync(); clearMap(); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      sync();
      var gaps = missing();
      if (gaps.length) {
        hint.textContent = 'Осталось ответить на вопросы: ' + gaps.join(', ') + '.';
        return;
      }
      var m = buildMap(answers(), root.KARTA_BLOCKS);
      if (!m) return;
      render(m, box, query, { restart: restart });
      sec.hidden = false;
      box.hidden = false;
      document.body.classList.add('has-map');
      status.textContent = 'Карта готова: ' + m.title;
      box.scrollIntoView({ behavior: smooth() ? 'smooth' : 'auto' });
      document.getElementById('karta-title').focus({ preventScroll: true });
    });
    sync();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})(typeof window !== 'undefined' ? window : globalThis);
