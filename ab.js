/* Teardown A/B test t1 (M-141, 2027-01-01). Loaded synchronously in <head> so the arm is set before the page draws.
   Arm: 50/50 on a visitor's first teardown page, kept in localStorage "ttt_ab_teardown_1" ("a" or "b"), shown as
   class ab-a / ab-b on <html>. CSS hides the B blocks (.ab-b) only under html.ab-a, so without JavaScript the page
   shows both blocks; those visitors are never counted, because the Cloudflare beacon needs JavaScript too.
   Counts are virtual page views in Cloudflare Web Analytics (same trick as /repaint-checker/ran, PROGRESS "Counts:"):
     /ab/t1/<arm>/exposed         once per visitor, after the beacon has loaded
     /ab/t1/<arm>/click-<offer>   first click per offer per page load: fix, audit, fiverr, letter, gumroad, prices, signup
     /<page>/signup               Kit form submit (restores the per-page signup count the 12-31 redesign dropped)
   Only browsers with the Navigation API (window.navigation) are counted: there replaceState reaches the beacon and
   leaves no history entry. Without it the count would need pushState, which left a duplicate Back entry (review fix
   2027-01-01), so those visitors see their arm but are never counted; the gate applies to both arms alike.
   Each count also records one extra view of the real page: subtract it. */
(function () {
  var KEY = 'ttt_ab_teardown_1', XKEY = 'ttt_ab_teardown_1_x', arm = null, stored = true;
  try {
    arm = localStorage.getItem(KEY);
    if (arm !== 'a' && arm !== 'b') { arm = Math.random() < 0.5 ? 'a' : 'b'; localStorage.setItem(KEY, arm); }
    if (localStorage.getItem(KEY) !== arm) stored = false;
  } catch (e) { stored = false; if (arm !== 'a' && arm !== 'b') arm = Math.random() < 0.5 ? 'a' : 'b'; }
  document.documentElement.className += (document.documentElement.className ? ' ' : '') + 'ab-' + arm;
  window.tttAB = { test: 't1', arm: arm, measured: stored };
  if (!stored) return; // no storage: arm shown, nothing counted (it would count one visitor many times)

  function hit(paths) {
    if (!window.navigation || !window.history || !history.replaceState || !window.__cfBeacon) return false;
    var here = location.pathname + location.search + location.hash;
    try { for (var i = 0; i < paths.length; i++) history.replaceState(history.state, '', paths[i]); }
    catch (e) {} finally { try { history.replaceState(history.state, '', here); } catch (e) {} }
    return true;
  }
  var base = '/ab/t1/' + arm + '/', done = {};

  function offerOf(a) {
    var u; try { u = new URL(a.getAttribute('href'), location.href); } catch (e) { return null; }
    var h = u.hostname, p = u.pathname.replace(/\/$/, '');
    if (h === location.hostname || h === 'taughttotrade.com') {
      if (p === '/fix') return 'fix';
      if (p === '/audit') return 'audit';
      if (p.indexOf('/fiverr-fix') === 0) return 'fiverr';
      if ((p === '' || p === '/index.html') && (u.hash === '#letter' || u.hash === '#prices')) return 'prices';
      return null;
    }
    if (/(^|\.)fiverr\.com$/.test(h)) return 'fiverr';
    if (/gumroad\.com$/.test(h)) {
      if (/\/l\/otnor/.test(p)) return 'letter';
      if (/\/l\/script-audit/.test(p)) return 'audit';
      if (/\/l\/pine-fix-29/.test(p)) return 'fix';
      return 'gumroad';
    }
    return null;
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var o = offerOf(a);
    if (!o || done[o]) return;
    if (hit([base + 'click-' + o])) done[o] = 1;
  }, true);

  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (!f || !f.classList || !f.classList.contains('tt-signup-form') || done.signup) return;
    if (hit([location.pathname.replace(/\/$/, '') + '/signup', base + 'click-signup'])) done.signup = 1;
  }, true);

  // Exposure: once per visitor. The beacon hooks history only after it loads, so wait for it (up to ~15 s).
  var tries = 0;
  function expose() {
    if (!window.navigation) return; // not countable on this browser (see top)
    try { if (localStorage.getItem(XKEY) === '1') return; } catch (e) { return; }
    if (!window.__cfBeacon) { if (++tries < 60) setTimeout(expose, 250); return; }
    setTimeout(function () { if (hit([base + 'exposed'])) { try { localStorage.setItem(XKEY, '1'); } catch (e) {} } }, 400);
  }
  if (document.readyState === 'complete') expose(); else window.addEventListener('load', expose);
})();
