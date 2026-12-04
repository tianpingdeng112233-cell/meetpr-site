(function () {
  var f = document.getElementById('contactForm'), msg = document.getElementById('f-msg'), n = document.getElementById('f-n');
  msg.addEventListener('input', function () { n.textContent = msg.value.length; });
  [].forEach.call(f.querySelectorAll('.input'), function (el) { el.addEventListener('input', function () { el.closest('.field').classList.remove('is-bad'); }); });
  var button = f.querySelector('button[type=submit]'), error = f.querySelector('.submit-error');
  f.addEventListener('submit', async function (e) {
    e.preventDefault();
    if (button.disabled) return;
    error.hidden = true;
    var bad = null;
    ['f-name', 'f-reach'].forEach(function (id) {
      var el = document.getElementById(id), empty = !el.value.trim();
      el.closest('.field').classList.toggle('is-bad', empty);
      if (empty && !bad) bad = el;
    });
    if (bad) { bad.focus(); return; }
    button.disabled = true;
    try {
      const response = await fetch(f.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: f.elements.name.value.trim(),
          reach: f.elements.reach.value.trim(),
          message: msg.value.trim()
        })
      });
      if (!response.ok) throw new Error();
    } catch {
      error.hidden = false;
      button.disabled = false;
      return;
    }
    f.classList.add('is-done');
    f.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
})();
