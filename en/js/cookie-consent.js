/**
 * Cookie notice, English version of /js/cookie-consent.js: tells visitors the site uses cookies
 * and Yandex Metrica, links to the English privacy policy, remembers the "OK" click.
 * Uses the same storage key, so a visitor who accepted on the RU pages is not asked again.
 */
(function () {
  var KEY = 'kmv_cookie_ok';
  var POLICY = 'https://khairovmultiverse.com/en/docs/privacy.html#cookie';
  try { if (localStorage.getItem(KEY)) return; } catch (e) { /* storage blocked: show every time */ }
  function show() {
    if (document.getElementById('kmv-cookie')) return;
    var bar = document.createElement('div');
    bar.id = 'kmv-cookie';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Cookie notice');
    bar.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:9999;max-width:640px;margin:0 auto;' +
      'background:#111;color:#f2f2f2;border-radius:12px;padding:12px 14px;font:14px/1.4 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;' +
      'display:flex;gap:12px;align-items:center;box-shadow:0 6px 24px rgba(0,0,0,.25)';
    var text = document.createElement('div');
    text.style.flex = '1';
    text.innerHTML = 'This site uses cookies and Yandex Metrica to count visits and improve the pages. ' +
      'By continuing to use the site, you agree to this. <a href="' + POLICY + '" style="color:#2BD4A0">Learn more</a>';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = 'Got it';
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
