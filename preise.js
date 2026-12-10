// Price table (A51, ADR-089): switches monthly/yearly and points the buttons at the software.
// Only this file decides where "14 Tage kostenlos testen" and "Bestellen" lead. Until the market
// launch (no production at praxisslot.app yet) both lead to the waitlist; at the launch set
// LAUNCHED to true. No third-party code, nothing is stored or sent.
(function () {
  'use strict';

  var LAUNCHED = false;
  var APP = 'https://praxisslot.app';

  var table = document.querySelector('[data-pricing]');
  if (!table) return;

  var options = table.querySelectorAll('[data-interval]');
  var prices = table.querySelectorAll('[data-price]');
  var test = table.querySelector('[data-order-link="test"]');
  var order = table.querySelector('[data-order-link="order"]');
  var note = table.querySelector('[data-prelaunch]');

  function show(interval) {
    options.forEach(function (o) {
      o.setAttribute('aria-pressed', String(o.getAttribute('data-interval') === interval));
    });
    prices.forEach(function (p) {
      p.hidden = p.getAttribute('data-price') !== interval;
    });
    if (LAUNCHED) {
      test.href = APP + '/registrieren';
      order.href = APP + '/bestellen#rhythmus=' + interval;
    }
  }

  options.forEach(function (o) {
    o.addEventListener('click', function () {
      show(o.getAttribute('data-interval'));
    });
  });
  if (LAUNCHED && note) note.hidden = true;
  show('monatlich');
})();
