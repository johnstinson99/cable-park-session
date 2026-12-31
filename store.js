/* Layouts beyond this browser. In Claude they are kept with the game: the default, which only its owner can change, everybody's shared ones, and a private copy of your own that follows you from device to device.
   On a site of its own there is no server, so a shared layout travels in a link, and to the friends in your ride. */
(function (root) {
  const { Lake } = root, SITE = 'https://johnstinson99.github.io/cable-park-session/';
  const plain = q => ({ n: String(q.n || '').slice(0, 30), p: q.p.map(f => f.d ? { c: f.c, w: f.w, s: f.s, d: f.d } : { c: f.c, w: f.w, s: f.s }), l: Object.values(Lake.cleanLife(q.l)) });
  /* anything can come in from outside, so only a proper park gets through */
  const check = q => { if (!q || typeof q !== 'object') return null; const p = Array.isArray(q.p) ? Lake.cleanPark(q.p.slice(0, 40)) : null, n = String(q.n ?? '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 30); return p && n ? { n, p, l: Object.values(Lake.cleanLife(q.l)) } : null; };
  const enc = q => { const a = plain(q), t = JSON.stringify([a.n, a.l, a.p.map(f => [f.c, f.w, f.s, f.d || ''].join(' '))]); return btoa(String.fromCharCode(...new TextEncoder().encode(t))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const dec = t => { try { if (typeof t !== 'string' || t.length > 4000) return null; const [n, l, p] = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))); return check({ n, l, p: p.map(f => { const [c, w, s, d] = f.split(' '); return { c, w, s: +s, ...(d ? { d } : {}) }; }) }); } catch (x) { return null; } };
  const fromHash = () => { const m = /^#layout-([\w-]+)$/.exec(location.hash); return m ? dec(m[1]) : null; }, opened = fromHash();
  let db = null, id = null, wait = 0, mineNow = null; const subs = [], S = { check, enc, dec, opened, cloud: false, owner: false, others: [], friends: [], link: q => (root.WebRoom ? location.origin + location.pathname : SITE) + '#layout-' + enc(q), on(f) { subs.push(f); } };
  const tell = why => { for (const f of subs) try { f(why); } catch (e) { console.error(e); } };
  /* what friends in the same ride are sharing: [{ by, l: [codes] }] */
  S.hear = list => { const k = JSON.stringify(list); if (k === S.heard) return; S.heard = k; S.friends = list.flatMap(q => (Array.isArray(q.l) ? q.l : []).slice(0, 6).map(dec).filter(Boolean).map(z => ({ ...z, by: String(q.by || '').slice(0, 12) }))); tell('shared'); };
  S.all = () => S.cloud ? S.others : S.friends;
  /* mine: every layout saved here, those marked s being shared. by: the rider's name */
  S.save = (mine, by, now) => { mineNow = [mine, by, now]; if (!db || !id) return; clearTimeout(wait); wait = setTimeout(async () => { const [l, b, w] = mineNow; try { await db.doc(`data/users/${id}/layouts`).set({ list: l.map(q => ({ ...plain(q), ...(q.s ? { s: 1 } : {}) })), now: w ? plain(w) : null }); const sh = l.filter(q => q.s).map(plain), d = db.doc('layouts/' + id); if (sh.length) { await d.set({ by: String(b || '').slice(0, 12), list: sh }); S.sent = true; } else if (S.sent) { await d.delete(); S.sent = false; } S.fault = ''; } catch (e) { S.fault = 'Saved in this browser, but it could not be shared.'; tell('shared'); } }, 500); };
  /* only the owner gets this far, and the store itself refuses anybody else */
  S.setDefault = async q => { if (!db || !S.owner) return false; try { await db.doc('park/default').set(plain({ ...q, n: Lake.TITLE })); return true; } catch (e) { return false; } };
  S.start = async h => {
    if (root.WebRoom || !root.claude?.use) return; try {
      const [d, u] = await Promise.all([root.claude.use('db'), root.claude.use('user')]); if (!d) return; db = d; id = u ? await u.id() : null; S.owner = u ? await u.isOwner() : false; S.cloud = true;
      db.doc('park/default').onSnapshot(s => { const q = s.exists && check(s.data()); if (q) { S.def = q; tell('default'); } }, () => {});
      db.collection('layouts').onSnapshot(s => { S.others = s.docs.filter(x => x.id !== id).flatMap(x => { const v = x.data(); return (Array.isArray(v.list) ? v.list : []).slice(0, 30).map(check).filter(Boolean).map(z => ({ ...z, by: String(v.by ?? '').slice(0, 12) })); }); if (s.docs.some(x => x.id === id)) S.sent = true; tell('shared'); }, () => {});
      if (id) { const s = await db.doc(`data/users/${id}/layouts`).get(); if (s.exists || !s.metadata?.fromCache) { const l = s.exists ? (s.data().list || []) : []; h.merge(l.map(q => { const c = check(q); return c && q.s ? { ...c, s: 1 } : c; }).filter(Boolean)); } }
      tell('ready');
    } catch (e) { console.warn('layout store', e); }
  };
  addEventListener('hashchange', () => { if (/^#layout-/.test(location.hash)) location.reload(); });
  root.Store = S;
})(window);
