/* Valora Planning — odoslanie dopytového formulára (zdieľané pre podstránky).
   Honeypot + časový limit proti botom, AJAX odoslanie cez fetch, podpora príloh. */
(function () {
  function init() {
    var form = document.getElementById('kontakt-form');
    if (!form || form.dataset.boundSubmit === 'true') return;
    form.dataset.boundSubmit = 'true';

    var startedAt = form.querySelector('input[name="form_started_at"]');
    if (startedAt) startedAt.value = String(Date.now());

    // GDPR / service modal otvorenie cez data-modal odkazy (ak sú na stránke)
    document.querySelectorAll('[data-modal]').forEach(function (link) {
      link.addEventListener('click', function (e) {
        var modal = document.getElementById(link.dataset.modal);
        if (modal) { e.preventDefault(); modal.classList.add('is-open'); }
      });
    });
    document.querySelectorAll('.modal-overlay').forEach(function (modal) {
      modal.addEventListener('click', function (e) { if (e.target === modal) modal.classList.remove('is-open'); });
      var close = modal.querySelector('.modal-close');
      if (close) close.addEventListener('click', function () { modal.classList.remove('is-open'); });
    });

    var btn = form.querySelector('.form-submit');
    var original = btn ? btn.textContent : 'Odoslať';

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      var honeypot = form.querySelector('input[name="website"]');
      var startedAtValue = startedAt ? parseInt(startedAt.value, 10) : 0;

      // Bot? Predstierame úspech, aby sa nedozvedel, ktoré pravidlo ho zachytilo.
      if ((honeypot && honeypot.value.trim() !== '') || !startedAtValue || Date.now() - startedAtValue < 3000) {
        if (btn) btn.textContent = '✓ Dopyt odoslaný';
        form.reset();
        if (startedAt) startedAt.value = String(Date.now());
        setTimeout(function () { if (btn) { btn.textContent = original; btn.disabled = false; } }, 4000);
        return;
      }

      if (btn) { btn.textContent = 'Odosiela sa…'; btn.disabled = true; }
      try {
        var response = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
        if (response.ok) {
          if (btn) btn.textContent = '✓ Dopyt odoslaný';
          form.reset();
          if (startedAt) startedAt.value = String(Date.now());
          setTimeout(function () { if (btn) { btn.textContent = original; btn.disabled = false; } }, 4000);
        } else { throw new Error('send failed'); }
      } catch (err) {
        if (btn) { btn.textContent = 'Chyba — skúste znova'; btn.disabled = false; }
        setTimeout(function () { if (btn) btn.textContent = original; }, 4000);
      }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
