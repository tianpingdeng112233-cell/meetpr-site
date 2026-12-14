// Login is on a different origin. Never infer agreement from navigation,
// a coach account, cookies, a URL or a referrer. Until this origin has a
// current receipt, the public site does not send or queue any measurements.
(function () {
  function allowed() {
    try { return sessionStorage.getItem('meetpr.siteConsent') === '2.2'; }
    catch { return false; }
  }
  if (!allowed()) return;
  function count(name) {
    if (!allowed()) return;
    try {
      void fetch('https://app.meetpr.cn/events/site', {
        method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer',
        redirect: 'error', keepalive: true, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name, build: 'cn-003' })
      }).catch(function () {});
    } catch { /* The trial link must always work. */ }
  }
  count('visit');
  document.addEventListener('click', function (event) {
    if (!event.isTrusted || !(event.target instanceof Element)) return;
    var link = event.target.closest('a');
    if (link && link.href === 'https://app.meetpr.cn/coach/register') count('trial');
  }, true);
})();
