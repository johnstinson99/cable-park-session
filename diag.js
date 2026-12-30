/* Keeps an eye on the game from outside it: works even when game.js has died. */
(() => {
  const VER = '2026-12-29 w', t0 = performance.now(), ring = [], $ = id => document.getElementById(id), sec = () => ((performance.now() - t0) / 1000).toFixed(1), KEY = 'wake-diag', KEEP = 'wake-diag-old';
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const state = () => { try { return window.__state ? window.__state() : 'game not started'; } catch (e) { return 'state failed: ' + e.message; } };
  let beats = 0, trouble = 0, lastBeat = performance.now(), prev = null, seen = {}; window.__frameAt = 0;
  const log = (what, more, bad) => { ring.push(`${sec()}s ${what}${more ? ' | ' + more : ''}`); if (ring.length > 90) ring.shift(); if (bad) { trouble++; ring.push('   at ' + state()); save(false); toast(); } };
  const save = clean => put(KEY, JSON.stringify({ clean, at: new Date().toISOString(), state: state(), ring: ring.slice(-45) }));
  const was = (() => { try { return JSON.parse(get(KEY) || 'null'); } catch (e) { return null; } })(); if (was && !was.clean) { prev = was; put(KEEP, JSON.stringify(was)); } else { try { prev = JSON.parse(get(KEEP) || 'null'); } catch (e) {} }
  const report = () => ['Cable park report, version ' + VER, new Date().toISOString(), navigator.userAgent, `window ${innerWidth}x${innerHeight} at ${devicePixelRatio}, hidden ${document.hidden}, focus ${document.hasFocus()}`, 'graphics: ' + (window.__gpu || 'unknown'), 'now: ' + state(), 'problems this session: ' + trouble, '', 'What happened:', ...ring, ...(prev ? ['', `An earlier session stopped without closing (${prev.at}):`, prev.state, ...(prev.ring || []).slice(-40)] : [])].join('\n');
  const show = () => { $('rep-text').value = report(); $('rep').classList.add('on'); }, toast = () => $('oops') && $('oops').classList.add('on');
  addEventListener('error', e => { const m = (e.message || 'load error') + ' ' + ((e.error && e.error.stack) || '').split('\n').slice(1, 4).join(' < ').replace(/https?:\S+\//g, ''); seen[m] = (seen[m] || 0) + 1; if (seen[m] < 3) log('ERROR', m, true); });
  addEventListener('unhandledrejection', e => log('REJECTED', String(e.reason && e.reason.message || e.reason)));
  document.addEventListener('visibilitychange', () => { log(document.hidden ? 'hidden' : 'visible'); window.__frameAt = lastBeat = performance.now(); });
  addEventListener('pagehide', () => save(true));
  setInterval(() => {                                              // once a second: is the page alive, and is the picture moving?
    const n = performance.now(), gap = n - lastBeat; lastBeat = n; if (document.hidden || window.__covered || $('splash')) return;
    if (gap > 2500) log('PAGE BLOCKED', (gap / 1000).toFixed(1) + ' s', gap > 4000 && n - t0 > 15000);
    else if (window.__frameAt && n - window.__frameAt > 2000) { log('PICTURE STOPPED', ((n - window.__frameAt) / 1000).toFixed(1) + ' s without a frame', true); try { window.__kick && window.__kick(); } catch (e) { log('kick failed', e.message); } }
    if (!(++beats % 5)) save(false);
  }, 1000); 
  const reboot = () => { log('restart pressed', state()); save(false); try { location.reload(); } catch (e) { log('reload refused', e.message); show(); } };
  addEventListener('DOMContentLoaded', () => {
    $('oops-go').onclick = reboot; $('reboot').onclick = () => { try { log('restart pressed', state()); window.anew(); } catch (e) { reboot(); } }; for (const id of ['oops-rep', 'rep-open']) $(id).onclick = show; $('oops-x').onclick = () => $('oops').classList.remove('on'); $('rep-x').onclick = () => $('rep').classList.remove('on');
    $('rep-copy').onclick = () => { const t = $('rep-text'), ok = () => { $('rep-copy').textContent = 'Copied'; setTimeout(() => $('rep-copy').textContent = 'Copy report', 1600); }, by = () => { t.focus(); t.select(); let y = false; try { y = document.execCommand('copy'); } catch (e) {} if (y) ok(); else $('rep-copy').textContent = 'Press Ctrl+C'; }; try { navigator.clipboard.writeText(t.value).then(ok, by); } catch (e) { by(); } };
  });
  window.DIAG = { log, report, get trouble() { return trouble; } };
})();
