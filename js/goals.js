/**
 * Yandex Metrika click goals: club, shop, bot, channel.
 * Goal ids must match JS-event goals created in the Metrika UI.
 */
(function () {
  var COUNTER_ID = 113066474;
  var RULES = [
    [/tribute/i, 'club_click'],
    [/pay\.doctoraibolit\.online/i, 'shop_click'],
    [/t\.me\/[A-Za-z0-9_]+bot\b/i, 'bot_click'],
    [/t\.me\//i, 'channel_click']
  ];
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || typeof window.ym !== 'function') return;
    for (var i = 0; i < RULES.length; i++) {
      if (RULES[i][0].test(a.href)) {
        window.ym(COUNTER_ID, 'reachGoal', RULES[i][1]);
        return;
      }
    }
  }, true);
})();
