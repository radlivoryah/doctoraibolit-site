/**
 * Safety net for date-limited promos (Zoya's New Year price, request 20.12): after the
 * Moscow date in data-promo-until the element gets .promo-off, and the CSS hides the hat,
 * the label and the promo price and shows the regular one. The real switch is the deploy.
 */
(function () {
  var MSK_OFFSET_MS = 3 * 60 * 60 * 1000;
  var today = new Date(Date.now() + MSK_OFFSET_MS).toISOString().slice(0, 10);
  var items = document.querySelectorAll('[data-promo-until]');
  for (var i = 0; i < items.length; i++) {
    if (today > items[i].getAttribute('data-promo-until')) {
      items[i].classList.add('promo-off');
    }
  }
})();
