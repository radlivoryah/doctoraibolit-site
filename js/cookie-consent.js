/**
 * Cookie notice: tells visitors the site uses cookies and Yandex Metrika,
 * links to the privacy policy, remembers the "OK" click in localStorage.
 */
(function () {
  var KEY = 'kmv_cookie_ok';
  var POLICY = 'https://khairovmultiverse.com/docs/privacy.html#cookie';
  try { if (localStorage.getItem(KEY)) return; } catch (e) { /* storage blocked: show every time */ }
  function show() {
    if (document.getElementById('kmv-cookie')) return;
    var bar = document.createElement('div');
    bar.id = 'kmv-cookie';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Уведомление о cookie');
    bar.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:9999;max-width:640px;margin:0 auto;' +
      'background:#111;color:#f2f2f2;border-radius:12px;padding:12px 14px;font:14px/1.4 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;' +
      'display:flex;gap:12px;align-items:center;box-shadow:0 6px 24px rgba(0,0,0,.25)';
    var text = document.createElement('div');
    text.style.flex = '1';
    text.innerHTML = 'Сайт использует cookie и сервис Яндекс Метрика, чтобы считать посещения и улучшать страницы. ' +
      'Продолжая пользоваться сайтом, вы соглашаетесь с этим. <a href="' + POLICY + '" style="color:#2BD4A0">Подробнее</a>';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = 'Понятно';
    btn.style.cssText = 'flex:none;background:#2BD4A0;color:#0b0b0b;border:0;border-radius:8px;padding:8px 14px;font:600 14px system-ui,sans-serif;cursor:pointer';
    btn.addEventListener('click', function () {
      try { localStorage.setItem(KEY, '1'); } catch (e) { /* ignore */ }
      bar.remove();
    });
    bar.appendChild(text);
    bar.appendChild(btn);
    document.body.appendChild(bar);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show); else show();
})();
