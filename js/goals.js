/**
 * Yandex Metrika click goals: club, shop, bot, channel.
 * On /zoya/ pages goal ids get the zoya_ prefix.
 * Goal ids must match JS-event goals created in the Metrika UI.
 */
(function () {
  var COUNTER_ID = 113066474;
  var PREFIX = location.pathname.indexOf('/zoya/') === 0 ? 'zoya_' : '';
  var RULES = [
    [/tribute/i, 'club_click'],
    [/pay\.doctoraibolit\.online/i, 'shop_click'],
    [/t\.me\/[A-Za-z0-9_]+bot\b/i, 'bot_click'],
    [/t\.me\//i, 'channel_click']
  ];
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || typeof window.ym !== 'function') return;
    // Separate goal: the general shop_click does not tell which product was opened.
    if (/[?&]p=vorkshop(&|$)/.test(a.href)) window.ym(COUNTER_ID, 'reachGoal', 'vorkshop_pay_click');
    for (var i = 0; i < RULES.length; i++) {
      if (RULES[i][0].test(a.href)) {
        window.ym(COUNTER_ID, 'reachGoal', PREFIX + RULES[i][1]);
        return;
      }
    }
  }, true);
})();
