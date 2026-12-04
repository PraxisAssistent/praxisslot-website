/*
 * PraxisSlot probe page: the pinned "cancelled hour becomes two appointments" sequence.
 * Without JavaScript the section shows its final state, unpinned. With JavaScript it is pinned
 * (position: sticky) and the step follows the scroll position. Only classes and one number
 * change; the CSS does the rest.
 */
(function () {
  'use strict';

  var section = document.querySelector('[data-peak]');
  if (!section) return;
  var steps = section.querySelectorAll('.ps-peak__step');
  var counter = section.querySelector('[data-counter]');
  var current = -1;
  var shownMinutes = -1;

  section.classList.add('is-scrolly');

  function progress() {
    var rect = section.getBoundingClientRect();
    var total = section.offsetHeight - window.innerHeight;
    if (total <= 0) return 1;
    return Math.min(1, Math.max(0, -rect.top / total));
  }

  function render() {
    var p = progress();
    // Four equal parts; the last one is a little longer so the result can be read.
    var step = p < 0.2 ? 0 : p < 0.42 ? 1 : p < 0.64 ? 2 : 3;
    if (step !== current) {
      current = step;
      section.setAttribute('data-step', String(step));
      for (var i = 0; i < steps.length; i++) {
        steps[i].classList.toggle('is-active', i === step);
        steps[i].classList.toggle('is-done', i < step);
      }
    }
    // Counter: 0 until the gap is filled, then counts up to 90 within the last part.
    var minutes = step < 3 ? 0 : Math.round(90 * Math.min(1, (p - 0.64) / 0.14));
    if (minutes !== shownMinutes) {
      shownMinutes = minutes;
      counter.textContent = String(minutes);
    }
  }

  var queued = false;
  function onScroll() {
    if (queued) return;
    queued = true;
    window.requestAnimationFrame(function () {
      queued = false;
      render();
    });
  }

  // Only listen while the section is near the viewport.
  var listening = false;
  var observer = new IntersectionObserver(
    function (entries) {
      var visible = entries[0].isIntersecting;
      if (visible && !listening) {
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll, { passive: true });
        listening = true;
        render();
      } else if (!visible && listening) {
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', onScroll);
        listening = false;
        render();
      }
    },
    { rootMargin: '100px 0px' }
  );
  observer.observe(section);
  render();
})();
