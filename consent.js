/*
 * PraxisSlot website: consent banner and Meta pixel.
 *
 * - Nothing from Meta is loaded before the visitor has agreed ("Akzeptieren" or the switch in
 *   "Einstellungen"). "Ablehnen" is offered with the same weight as "Akzeptieren".
 * - The choice is kept in localStorage together with the text version and the time
 *   (technically necessary storage to remember the choice; no cookie).
 * - Withdrawing consent removes the Meta cookies _fbp/_fbc and stops the pixel by reloading.
 * - Automatic advanced matching and automatic events are off; no personal data is sent to Meta.
 * - Pages declare their conversion event with <body data-event="...">.
 */
(function () {
  'use strict';

  var PIXEL_ID = '1479914794325524';
  // Bump when the banner text changes, so everybody is asked again.
  var TEXT_VERSION = '2026-12-04';
  var STORAGE_KEY = 'praxisslot-consent';

  // A thank-you page that rapidmail opened inside the form iframe moves itself to the top window,
  // so the visitor sees it full size and the event is counted only once (there).
  var framed = false;
  try {
    framed = window.top !== window.self;
  } catch (e) {
    framed = true;
  }
  if (framed) {
    try {
      window.top.location.href = window.location.href;
    } catch (e) {
      /* different origin above us: stay inside the frame, but count nothing */
    }
    return;
  }

  function readChoice() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var choice = JSON.parse(raw);
      if (!choice || choice.version !== TEXT_VERSION) return null;
      return choice;
    } catch (e) {
      return null;
    }
  }

  function saveChoice(marketing) {
    var choice = { version: TEXT_VERSION, marketing: marketing === true, time: new Date().toISOString() };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(choice));
    } catch (e) {
      /* storage blocked: the banner simply appears again on the next page */
    }
    return choice;
  }

  function deleteMetaCookies() {
    var names = ['_fbp', '_fbc'];
    var host = window.location.hostname;
    var domains = ['', host, '.' + host];
    var parts = host.split('.');
    if (parts.length > 2) domains.push('.' + parts.slice(-2).join('.'));
    names.forEach(function (name) {
      domains.forEach(function (domain) {
        document.cookie =
          name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + (domain ? '; domain=' + domain : '');
      });
    });
  }

  var pixelLoaded = false;
  function loadPixel() {
    if (pixelLoaded) return;
    pixelLoaded = true;
    // Standard Meta pixel loader, written out without an inline script (Content-Security-Policy).
    var fbq = (window.fbq = function () {
      if (fbq.callMethod) {
        fbq.callMethod.apply(fbq, arguments);
      } else {
        fbq.queue.push(arguments);
      }
    });
    if (!window._fbq) window._fbq = fbq;
    fbq.push = fbq;
    fbq.loaded = true;
    fbq.version = '2.0';
    fbq.queue = [];
    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(script);

    // No automatic events, no automatic advanced matching.
    fbq('set', 'autoConfig', false, PIXEL_ID);
    fbq('init', PIXEL_ID);
    fbq('track', 'PageView');

    var event = document.body.getAttribute('data-event');
    if (event === 'Lead') {
      fbq('track', 'Lead');
    } else if (event) {
      fbq('trackCustom', event);
    }
  }

  // ---------- Banner ----------

  var banner = null;

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (key) {
      if (key === 'text') node.textContent = attrs[key];
      else node.setAttribute(key, attrs[key]);
    });
    (children || []).forEach(function (child) {
      node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
    });
    return node;
  }

  function closeBanner() {
    if (banner) {
      banner.remove();
      banner = null;
    }
  }

  function decide(marketing) {
    var before = readChoice();
    saveChoice(marketing);
    closeBanner();
    if (marketing) {
      loadPixel();
    } else {
      deleteMetaCookies();
      // The pixel cannot be unloaded from a running page: reload to stop it.
      if (pixelLoaded || (before && before.marketing)) window.location.reload();
    }
  }

  function showBanner(withSettings) {
    closeBanner();
    var current = readChoice();

    var text = el('p', { id: 'consent-text' }, [
      'Wir möchten messen, ob unsere Anzeigen auf Facebook und Instagram zu Eintragungen in die Warteliste ' +
        'führen, und die Anzeigen danach verbessern. Dafür nutzen wir mit Ihrer Einwilligung das Meta-Pixel ' +
        'der Meta Platforms Ireland Ltd. Dabei werden Cookies gelesen und gesetzt und Daten über Ihren Besuch ' +
        '(z. B. aufgerufene Seiten, Klick-Kennung der Anzeige) an Meta übermittelt. Für die Erhebung und ' +
        'Übermittlung sind wir und Meta gemeinsam verantwortlich. Meta kann die Daten auch in den USA ' +
        'verarbeiten; Meta Platforms Inc. ist nach dem EU-US Data Privacy Framework zertifiziert. Ihre ' +
        'Einwilligung ist freiwillig und jederzeit über „Cookie-Einstellungen“ im Fußbereich widerrufbar. ' +
        'Ohne Einwilligung nutzen wir nur technisch nötige Speicherungen.'
    ]);

    var links = el('p', { class: 'consent-links' }, [
      el('a', { href: '/datenschutz.html', text: 'Datenschutzerklärung' }),
      ' · ',
      el('a', { href: '/impressum.html', text: 'Impressum' })
    ]);

    var reject = el('button', { type: 'button', class: 'btn consent-btn', text: 'Ablehnen' });
    var accept = el('button', { type: 'button', class: 'btn consent-btn', text: 'Akzeptieren' });
    var settings = el('button', { type: 'button', class: 'btn consent-btn consent-btn-quiet', text: 'Einstellungen' });
    reject.addEventListener('click', function () {
      decide(false);
    });
    accept.addEventListener('click', function () {
      decide(true);
    });

    // Second level: one switch per purpose, marketing off unless already agreed.
    var marketingBox = el('input', { type: 'checkbox', id: 'consent-marketing' });
    marketingBox.checked = !!(current && current.marketing);
    var details = el('div', { class: 'consent-details', id: 'consent-details' }, [
      el('div', { class: 'consent-option' }, [
        el('input', { type: 'checkbox', id: 'consent-necessary', checked: 'checked', disabled: 'disabled' }),
        el('label', { for: 'consent-necessary' }, [
          el('strong', { text: 'Technisch nötig' }),
          ' (immer an): speichert Ihre Auswahl in diesem Browser.'
        ])
      ]),
      el('div', { class: 'consent-option' }, [
        marketingBox,
        el('label', { for: 'consent-marketing' }, [
          el('strong', { text: 'Marketing – Meta-Pixel' }),
          ': misst, ob Besuche über unsere Anzeigen zu einer Eintragung in die Warteliste führen. ' +
            'Cookies _fbp und _fbc, je 90 Tage. ',
          el('a', {
            href: 'https://www.facebook.com/privacy/policy/',
            target: '_blank',
            rel: 'noopener',
            text: 'Datenrichtlinie von Meta'
          })
        ])
      ])
    ]);
    var save = el('button', { type: 'button', class: 'btn consent-btn', text: 'Auswahl speichern' });
    save.addEventListener('click', function () {
      decide(marketingBox.checked);
    });
    details.appendChild(el('div', { class: 'consent-actions' }, [save]));
    details.hidden = !withSettings;

    settings.setAttribute('aria-expanded', withSettings ? 'true' : 'false');
    settings.setAttribute('aria-controls', 'consent-details');
    settings.addEventListener('click', function () {
      details.hidden = !details.hidden;
      settings.setAttribute('aria-expanded', details.hidden ? 'false' : 'true');
      if (!details.hidden) marketingBox.focus();
    });

    banner = el('section', { class: 'consent', role: 'dialog', 'aria-labelledby': 'consent-title', 'aria-describedby': 'consent-text' }, [
      el('div', { class: 'consent-inner' }, [
        el('h2', { id: 'consent-title', text: 'Datenschutz-Einstellungen' }),
        text,
        el('div', { class: 'consent-actions' }, [reject, accept, settings]),
        details,
        links
      ])
    ]);
    document.body.appendChild(banner);
    (withSettings ? marketingBox : accept).focus({ preventScroll: true });
  }

  function init() {
    var choice = readChoice();
    if (!choice) showBanner(false);
    else if (choice.marketing) loadPixel();

    Array.prototype.forEach.call(document.querySelectorAll('[data-consent-settings]'), function (link) {
      link.addEventListener('click', function (event) {
        event.preventDefault();
        showBanner(true);
      });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
