/*
 * PraxisSlot website: our own waitlist form, sent to rapidmail (form 2187, double opt-in).
 *
 * - No third-party script and no iframe: the page loads nothing from rapidmail. Only when the
 *   visitor presses the button does the browser send the e-mail address to rapidmail.
 * - Sent like rapidmail's own embed script: POST with FormData, headers Accept: application/json
 *   and X-Requested-With (rapidmail allows this from any origin). Answers: 200/201 = accepted,
 *   422 = validation_messages, anything else = failure.
 * - Only the field "email" is sent. Bot protection without a captcha: a honeypot field and a
 *   minimum time on the page (faster submits wait, nothing is dropped); the confirmation e-mail
 *   (double opt-in) remains the real guard.
 * - On success the visitor goes to the thank-you page; consent.js counts the event there
 *   (<body data-event="Lead">), so nothing about Meta changes here.
 * - Without JavaScript the form posts directly to rapidmail, which redirects to the same page.
 * - All texts come from data-msg-* attributes in the HTML.
 */
(function () {
  'use strict';

  var MIN_MS_ON_PAGE = 3000;
  var started = Date.now();
  // Same check as the browser's own type="email", kept simple on purpose; rapidmail checks again.
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  var forms = document.querySelectorAll('form[data-waitlist]');
  for (var i = 0; i < forms.length; i++) setUp(forms[i]);

  function setUp(form) {
    var input = form.querySelector('input[name="email"]');
    var trap = form.querySelector('input[name="website"]');
    var button = form.querySelector('button[type="submit"]');
    var error = form.querySelector('[role="alert"]');
    var busy = false;

    function msg(key) {
      return form.getAttribute('data-msg-' + key) || '';
    }

    function showError(text) {
      error.textContent = text;
      error.hidden = false;
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', error.id + ' ' + 'waitlist-purpose');
      // Keep the message in view (above the button), even on small screens.
      if (error.scrollIntoView) error.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }

    function clearError() {
      error.hidden = true;
      error.textContent = '';
      input.removeAttribute('aria-invalid');
      input.setAttribute('aria-describedby', 'waitlist-purpose');
    }

    function setBusy(state) {
      busy = state;
      button.disabled = state;
      form.classList.toggle('is-busy', state);
    }

    function goToSuccess() {
      window.location.href = form.getAttribute('data-success') || 'danke.html';
    }

    input.addEventListener('input', function () {
      if (!error.hidden) clearError();
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (busy) return;

      var email = input.value.trim();
      if (!email) {
        showError(msg('empty'));
        input.focus();
        return;
      }
      if (!EMAIL.test(email)) {
        showError(msg('invalid'));
        input.focus();
        return;
      }
      clearError();

      // Honeypot filled: probably a bot. Behave as if it worked, but send nothing.
      if (trap && trap.value) {
        goToSuccess();
        return;
      }

      if (!window.fetch || !window.FormData) {
        form.submit(); // old browser: plain post to rapidmail
        return;
      }

      setBusy(true);
      // Very fast submits (typical for bots) wait until the minimum time is reached; a person
      // who really is that quick only sees the button busy a moment longer, nothing is lost.
      var wait = Math.max(0, MIN_MS_ON_PAGE - (Date.now() - started));
      window.setTimeout(function () {
        send(email);
      }, wait);
    });

    function send(email) {
      var body = new FormData();
      body.append('email', email);

      window
        .fetch(form.action, {
          method: 'POST',
          body: body,
          headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
          credentials: 'omit',
          referrerPolicy: 'strict-origin-when-cross-origin'
        })
        .then(function (response) {
          if (response.status === 200 || response.status === 201) {
            goToSuccess();
            return;
          }
          setBusy(false);
          showError(response.status === 422 ? msg('rejected') : msg('failed'));
        })
        .catch(function () {
          setBusy(false);
          showError(msg('failed'));
        });
    }
  }
})();
