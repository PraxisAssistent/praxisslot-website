/*
 * Sales page behaviour (P7-04a). No third parties, no data leaves the browser.
 * - Scroll reveal (.rv), hero depth ([data-depth]), timeline progress.
 * - The gap taximeter ([data-meter]): plays "without" and then "with" PraxisSlot once it is in view.
 * - The calculator ([data-calc]): pure arithmetic in the browser.
 * Without JavaScript every section shows its finished state.
 */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var euro = function (n) {
    return Math.round(n).toLocaleString('de-DE') + ' €';
  };

  // ---------- Reveal ----------
  var revealables = Array.prototype.slice.call(document.querySelectorAll('.rv'));
  // Elements already on screen stay visible, so turning on the effect never makes them blink.
  revealables.forEach(function (el) {
    var r = el.getBoundingClientRect();
    if (r.top < window.innerHeight && r.bottom > 0) el.classList.add('is-in');
  });
  root.classList.add('js');

  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            e.target.classList.add('is-in');
            io.unobserve(e.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
    );
    revealables.forEach(function (el) {
      if (!el.classList.contains('is-in')) io.observe(el);
    });
  } else {
    revealables.forEach(function (el) {
      el.classList.add('is-in');
    });
  }

  // ---------- Hero notification cards ----------
  Array.prototype.forEach.call(document.querySelectorAll('.s-note-card'), function (card, i) {
    window.setTimeout(function () {
      card.classList.add('is-on');
    }, reduce ? 0 : 350 + i * 800);
  });

  // ---------- Hero depth and timeline progress ----------
  var depthEls = Array.prototype.slice.call(document.querySelectorAll('[data-depth]'));
  var timeline = document.querySelector('[data-timeline]');
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      var y = window.scrollY;
      if (y < window.innerHeight * 1.2) {
        depthEls.forEach(function (el) {
          var d = parseFloat(el.getAttribute('data-depth')) || 0;
          el.style.setProperty('--py', (-y * d).toFixed(1) + 'px');
        });
      }
      if (timeline) {
        var r = timeline.getBoundingClientRect();
        var p = (window.innerHeight * 0.6 - r.top) / r.height;
        timeline.style.setProperty('--p', Math.max(0, Math.min(1, p)).toFixed(3));
      }
      ticking = false;
    });
  }
  if (!reduce) {
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // ---------- Gap taximeter ----------
  var meter = document.querySelector('[data-meter]');
  if (meter) {
    var FEE_TOTAL = 138; // 90 minutes at 92 € per hour (calculation example)
    var q = function (sel) {
      return meter.querySelector(sel);
    };
    var sumEl = q('[data-meter-sum]');
    var labelEl = q('[data-meter-label]');
    var statusEl = q('[data-meter-status]');
    var clockEl = q('[data-meter-clock]');
    var callsEl = q('[data-meter-calls]');
    var tabs = meter.querySelectorAll('[data-meter-tab]');
    var run = 0;

    var TEXT = {
      without: {
        label: 'Leerlauf',
        running: 'Der Raum ist leer. Das Taxameter läuft.',
        done: '90 Minuten Leerlauf. Dazu drei Anrufe zwischen zwei Behandlungen. Gefüllt hat die Lücke keiner.'
      },
      with: {
        label: 'Honorar statt Leerlauf',
        running: 'PraxisSlot bietet die Zeit Wartenden an …',
        done: 'Zwei Termine statt Leerlauf. Niemand in der Praxis hat dafür telefoniert.'
      }
    };

    var setState = function (state) {
      meter.setAttribute('data-state', state);
      Array.prototype.forEach.call(tabs, function (t) {
        t.setAttribute('aria-pressed', String(t.getAttribute('data-meter-tab') === state));
      });
      labelEl.textContent = TEXT[state].label;
    };
    var clock = function (minutes) {
      var total = 10 * 60 + 30 + Math.round(minutes);
      var h = Math.floor(total / 60);
      var m = total % 60;
      return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
    };
    var paint = function (state, t) {
      sumEl.textContent = euro(FEE_TOTAL * t);
      meter.style.setProperty('--fill', (t * 100).toFixed(1) + '%');
      if (state === 'without') {
        meter.style.setProperty('--now', (50.6 + 29 * t).toFixed(2) + '%');
        clockEl.textContent = clock(90 * t);
        callsEl.textContent = String(t > 0.75 ? 3 : t > 0.45 ? 2 : t > 0.15 ? 1 : 0);
      } else {
        callsEl.textContent = '0';
      }
    };
    var animate = function (state, ms, token, done) {
      var start = null;
      statusEl.textContent = TEXT[state].running;
      var step = function (now) {
        if (token !== run) return;
        if (start === null) start = now;
        var t = Math.min(1, (now - start) / ms);
        paint(state, t);
        if (t < 1) window.requestAnimationFrame(step);
        else {
          statusEl.textContent = TEXT[state].done;
          if (done) done();
        }
      };
      window.requestAnimationFrame(step);
    };
    var show = function (state) {
      run++;
      setState(state);
      paint(state, 1);
      statusEl.textContent = TEXT[state].done;
    };
    var play = function () {
      if (reduce) {
        show('with');
        return;
      }
      var token = ++run;
      setState('without');
      paint('without', 0);
      animate('without', 3800, token, function () {
        window.setTimeout(function () {
          if (token !== run) return;
          setState('with');
          paint('with', 0);
          statusEl.textContent = TEXT.with.running;
          window.setTimeout(function () {
            if (token === run) animate('with', 1500, token);
          }, 500);
        }, 1700);
      });
    };

    Array.prototype.forEach.call(tabs, function (t) {
      t.addEventListener('click', function () {
        show(t.getAttribute('data-meter-tab'));
      });
    });
    q('[data-meter-replay]').addEventListener('click', play);

    if ('IntersectionObserver' in window) {
      var mo = new IntersectionObserver(
        function (entries) {
          if (entries[0].isIntersecting) {
            mo.disconnect();
            play();
          }
        },
        { threshold: 0.45 }
      );
      setState('without');
      paint('without', 0);
      statusEl.textContent = TEXT.without.running;
      mo.observe(meter);
    }
  }

  // ---------- Calculator ----------
  var calc = document.querySelector('[data-calc]');
  if (calc) {
    var val = function (name) {
      return parseFloat(calc.elements[name].value);
    };
    var out = function (sel, text) {
      var el = calc.querySelector(sel);
      if (el) el.textContent = text;
    };
    var update = function () {
      var cancel = val('cancel');
      var length = val('duration');
      var fee = val('fee');
      var weeks = val('weeks');
      var hours = (cancel * length * weeks) / 60;
      var perGap = (length / 60) * fee;
      out('[data-calc-out="cancel"]', cancel.toLocaleString('de-DE'));
      out('[data-calc-out="duration"]', String(length));
      out('[data-calc-out="fee"]', String(fee));
      out('[data-calc-out="weeks"]', String(weeks));
      out('[data-calc-hours]', Math.round(hours).toLocaleString('de-DE'));
      out('[data-calc-money]', euro(hours * fee));
      out('[data-calc-break]', String(Math.ceil(590 / perGap)));
    };
    calc.addEventListener('input', update);
    calc.addEventListener('submit', function (e) {
      e.preventDefault();
    });
    update();
  }
})();
