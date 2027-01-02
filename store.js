/* Layouts beyond this browser. In Claude they are kept with the game: the default, which only its owner can change, everybody's shared ones, and a private copy of your own that follows you from device to device.
   On a site of its own they are kept in a small database (server/worker.js), under a random key that this browser makes up. With no database, or when it cannot be reached, a shared layout still travels in a link, and to the friends in your ride. */
(function (root) {
  const { Lake } = root, SITE = 'https://johnstinson99.github.io/cable-park-session/', API = root.LAYOUT_API || '';
  const plain = q => ({ n: String(q.n || '').slice(0, 30), p: q.p.map(f => f.d ? { c: f.c, w: f.w, s: f.s, d: f.d } : { c: f.c, w: f.w, s: f.s }), l: Object.values(Lake.cleanLife(q.l)) });
  /* anything can come in from outside, so only a proper park gets through */
  const check = q => { if (!q || typeof q !== 'object') return null; const p = Array.isArray(q.p) ? Lake.cleanPark(q.p.slice(0, 40)) : null, n = String(q.n ?? '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 30); return p && n ? { n, p, l: Object.values(Lake.cleanLife(q.l)) } : null; };
  const enc = q => { const a = plain(q), t = JSON.stringify([a.n, a.l, a.p.map(f => [f.c, f.w, f.s, f.d || ''].join(' '))]); return btoa(String.fromCharCode(...new TextEncoder().encode(t))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const dec = t => { try { if (typeof t !== 'string' || t.length > 4000) return null; const [n, l, p] = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))); return check({ n, l, p: p.map(f => { const [c, w, s, d] = f.split(' '); return { c, w, s: +s, ...(d ? { d } : {}) }; }) }); } catch (x) { return null; } };
  /* riders travel the same way: the name, build, stance, height and kit. t is when one was last changed, s that it is shared */
  const rider = q => { if (!q || typeof q !== 'object' || !Array.isArray(q.k)) return null; const K = root.Kit, n = String(q.n ?? '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 12); return { n, f: !!q.f, g: !!q.g, h: Math.max(48, Math.min(83, Math.round(+q.h) || 68)), k: K.pack(K.clean(q.k)), t: Number.isSafeInteger(q.t) && q.t > 0 ? q.t : 0, ...(q.s && n ? { s: 1 } : {}) }; };
  /* links to a rider are from before each person had just one. They open the game and nothing more */
  const rhash = (/^#rider-([\w-]{10,600})$/.exec(location.hash) || [])[1]; if (rhash && root.WebRoom) history.replaceState(null, '', location.pathname + location.search);
  const fromHash = () => { const m = /^#layout-([\w-]+)$/.exec(location.hash); return m ? dec(m[1]) : null; }, opened = fromHash();
  let db = null, id = null, wait = 0, mineNow = null, crewNow = null; const subs = [], S = { check, enc, dec, opened, cloud: false, owner: false, others: [], friends: [], crew: [], rider, link: q => (root.WebRoom ? location.origin + location.pathname : SITE) + '#layout-' + enc(q), on(f) { subs.push(f); } };
  const tell = why => { for (const f of subs) try { f(why); } catch (e) { console.error(e); } };
  /* what friends in the same ride are sharing: [{ by, l: [codes] }] */
  S.hear = list => { const k = JSON.stringify(list); if (k === S.heard) return; S.heard = k; S.friends = list.flatMap(q => (Array.isArray(q.l) ? q.l : []).slice(0, 6).map(dec).filter(Boolean).map(z => ({ ...z, by: String(q.by || '').slice(0, 12) }))); tell('shared'); };
  S.all = () => S.cloud ? S.others : S.friends;
  const later = (l, b, w) => ({ by: String(b || '').slice(0, 12), list: l.map(q => ({ ...plain(q), ...(q.s ? { s: 1 } : {}) })), now: w ? plain(w) : null });
  let put = null;        // how mine are kept, wherever this is
  /* mine: every layout saved here, those marked s being shared. by: the rider's name */
  S.save = (mine, by, now) => { mineNow = later(mine, by, now); send(500); };
  /* riders: all of them, once those from your other devices have joined. Nobody is kept online until one of them has a name */
  S.saveRiders = list => { crewNow = list.map(rider).filter(Boolean); send(1500); };
  const send = ms => { if (!put || !mineNow) return; clearTimeout(wait); wait = setTimeout(async () => { if (!S.crewReady) return send(1000); const was = S.fault; try { await put({ ...mineNow, riders: crewNow }); S.fault = ''; } catch (e) { S.fault = 'Saved in this browser, but the online copy could not be updated. It will be tried again next time.'; } if (S.fault !== was) tell('shared'); }, ms); };
  const pub = l => (l || []).filter(q => q.s && q.n).sort((a, b) => b.t - a.t).slice(0, 1).map(({ s, t, ...q }) => q);
  const claudePut = async v => { await db.doc(`data/users/${id}/layouts`).set({ list: v.list, now: v.now, riders: v.riders }); said = { by: v.by, list: v.list.filter(q => q.s).map(plain), riders: pub(v.riders) }; await sendMine(); };
  /* what everybody may see of mine: shared layouts and riders, and which layouts I like */
  let said = null; const sendMine = async () => { const d = db.doc('layouts/' + id), votes = [...S.votes].slice(0, 300), mineS = scoreDocs.find(q => q[0] === id), scores = mineS ? mineS[1] : ((await d.get().catch(() => null))?.data?.() || {}).scores || {}; if (!said) { const s = await d.get(), v = s.exists ? s.data() : {}; said = said || { by: String(v.by ?? '').slice(0, 12), list: Array.isArray(v.list) ? v.list : [], riders: Array.isArray(v.riders) ? v.riders : [] }; } if (said.list.length || said.riders.length || votes.length || Object.keys(scores).length) { await d.set({ ...said, votes, scores }); S.sent = true; } else if (S.sent) { await d.delete(); S.sent = false; } };
  /* ---------- the database, on a site of its own ---------- */
  const ls = { get: k => { try { return localStorage.getItem(k) || ''; } catch (x) { return ''; } }, set: (k, v) => { try { localStorage.setItem(k, v); return true; } catch (x) { return false; } } }, HEX = /^[0-9a-f]{40}$/;
  let key = HEX.test(ls.get('wake-key')) ? ls.get('wake-key') : '', okey = ls.get('wake-owner'); const makeKey = () => { if (!key) { key = Array.from(crypto.getRandomValues(new Uint8Array(20)), v => v.toString(16).padStart(2, '0')).join(''); ls.set('wake-key', key); } };
  /* two private links: one brings your own layouts to another device, the other says that you are the owner. Each is taken out of the address at once */
  if (root.WebRoom) { const m = /^#(device|owner)-([\w-]{20,80})$/.exec(location.hash); if (m) { if (m[1] === 'device' && HEX.test(m[2])) { if (key !== m[2]) ls.set('wake-let', '1'); key = m[2]; ls.set('wake-key', key); } if (m[1] === 'owner') { okey = m[2]; ls.set('wake-owner', okey); } history.replaceState(null, '', location.pathname + location.search); } }
  S.letIn = ls.get('wake-let') === '1';
  const call = async (path, method = 'GET', body) => { const r = await fetch(API + path, { method, headers: { ...(key ? { authorization: 'Bearer ' + key } : {}), ...(okey ? { 'x-owner': okey } : {}), ...(body ? { 'content-type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(12000) }); if (!r.ok) throw Error('layouts ' + r.status); return r.json(); };
  /* upvotes: one from each player for each shared layout. The best liked come first, and your own tell you how many they have */
  let all = []; const vkey = q => q.id + '/' + q.n.toLowerCase(), rank = () => { S.likes = {}; for (const q of all) if (q.id === id) S.likes[q.n.toLowerCase()] = q.v; S.others = all.filter(q => q.id !== id).map((q, i) => [q, i]).sort((a, b) => b[0].v - a[0].v || a[1] - b[1]).map(q => q[0]); };
  S.votes = new Set(); S.likes = {}; S.voted = q => S.votes.has(vkey(q)); S.canVote = q => !!(S.cloud && q && q.id && (db ? id : API));
  S.vote = async q => {
    if (!S.canVote(q) || S.voting) return false; S.voting = true; const k = vkey(q), on = !S.votes.has(k), step = d => { if (d) S.votes.add(k); else S.votes.delete(k); q.v = Math.max(0, q.v + (d ? 1 : -1)); tell('shared'); }; step(on);
    try { if (db) await sendMine(); else { const first = !key; makeKey(); if (first) id = (await call('/me')).id; const r = await call('/vote', 'PUT', { id: q.id, n: q.n, on }); if (Number.isInteger(r.v)) q.v = r.v; } S.voting = false; tell('shared'); return true; } catch (e) { S.voting = false; step(!on); return false; }
  };
  /* scores for one layout. lay is the hash that says which. In Claude everybody's best is kept in his own record, without the ghost, which is too big for it */
  let scoreDocs = []; S.canScore = () => !!(db ? id : API);
  S.scores = async lay => { if (!db) { const r = await call('/scores/' + lay); return { top: (Array.isArray(r.top) ? r.top : []).slice(0, 20).map(q => ({ id: String(q.id), n: String(q.n || 'Rider').slice(0, 12), v: Math.max(0, q.v | 0), g: !!q.g, me: !!id && q.id === id })), me: r.me && Number.isInteger(r.me.v) ? { v: r.me.v, rank: r.me.rank | 0 } : null }; }
    const all = scoreDocs.map(([who, l]) => ({ id: who, q: l[lay] })).filter(x => x.q && Number.isInteger(x.q.v) && x.q.v > 0).map(x => ({ id: x.id, n: String(x.q.n || 'Rider').slice(0, 12), v: Math.min(2e6, x.q.v), g: false, me: x.id === id })).sort((a, b) => b.v - a.v), i = all.findIndex(q => q.me); return { top: all.slice(0, 20), me: i < 0 ? null : { v: all[i].v, rank: i + 1 } }; };
  S.putScore = async (lay, n, v, g) => { if (db) { const mine = scoreDocs.find(q => q[0] === id), l = { ...(mine ? mine[1] : {}) }; if (!(l[lay] && l[lay].v >= v)) { l[lay] = { n, v }; const k = Object.keys(l); if (k.length > 60) delete l[k[0]]; if (mine) mine[1] = l; else scoreDocs.push([id, l]); await sendMine(); } return (await S.scores(lay)).me; } const first = !key; makeKey(); const r = await call('/score', 'PUT', { lay, n, v, ...(g ? { g } : {}) }); if (first) id = (await call('/me')).id; return r.me || null; };
  S.ghost = async (lay, who) => db ? null : (await call(`/ghost/${lay}/${encodeURIComponent(who)}`)).g; S.dropScore = (lay, who) => call(`/score/${lay}/${encodeURIComponent(who)}`, 'DELETE');
  const look = async () => { const r = await fetch(API + '/layouts', { signal: AbortSignal.timeout(12000) }); if (!r.ok) throw Error('layouts ' + r.status); const v = await r.json(); all = (Array.isArray(v.shared) ? v.shared : []).map(q => { const c = check(q); return c && { ...c, by: String(q.by || '').slice(0, 12), id: String(q.id), v: Number.isInteger(q.v) && q.v > 0 ? q.v : 0 }; }).filter(Boolean); rank(); S.crew = (Array.isArray(v.riders) ? v.riders : []).filter(q => q && q.id !== id).map(q => { const c = rider(q); return c && c.n ? { ...c, id: String(q.id) } : null; }).filter(Boolean); const q = check(v.def); if (q) { S.def = q; tell('default'); } tell('shared'); };
  S.web = async h => {
    try { const [m] = await Promise.all([call('/me'), look()]); id = m.id; S.owner = !!m.owner; S.cloud = true; S.votes = new Set((Array.isArray(m.votes) ? m.votes : []).map(q => q[0] + '/' + q[1])); rank(); S.crew = S.crew.filter(q => q.id !== id); const mc = Array.isArray(m.riders) ? m.riders.map(rider).filter(Boolean) : null; let last = JSON.stringify([m.list ? later(m.list.map(q => { const c = check(q); return c && q.s ? { ...c, s: 1 } : c; }).filter(Boolean)).list : [], mc]); put = async v => { const t = JSON.stringify([v.list, v.riders]); if (!key && !v.list.length && !(v.riders || []).some(q => q.n) || t === last) return; const first = !key; makeKey(); await call('/me', 'PUT', v); last = t; if (first) id = (await call('/me')).id; };
      h.riders(mc || []); h.merge((m.list || []).map(q => { const c = check(q); return c && q.s ? { ...c, s: 1 } : c; }).filter(Boolean)); tell('ready');
      setInterval(() => { if (!document.hidden && h.open()) look().catch(() => {}); }, 30000);
    } catch (e) { console.warn('layout store', e); S.tries = (S.tries || 0) + 1; setTimeout(() => S.web(h), S.tries < 3 ? 6000 : 60000); }
  };
  S.device = () => { if (!root.WebRoom || !S.cloud || !key) return ''; return location.origin + location.pathname + '#device-' + key; };
  S.canRemove = q => S.owner && !!(q && q.id) && !!root.WebRoom;
  S.remove = async q => { try { await call('/shared/' + encodeURIComponent(q.id) + '/' + encodeURIComponent(q.n), 'DELETE'); S.others = S.others.filter(z => z !== q); tell('shared'); return true; } catch (e) { return false; } };
  /* only the owner gets this far, and the store itself refuses anybody else */
  S.removeRider = async q => { try { await call('/rider/' + encodeURIComponent(q.id) + '/' + encodeURIComponent(q.n), 'DELETE'); S.crew = S.crew.filter(z => z !== q); tell('shared'); return true; } catch (e) { return false; } };
  S.setDefault = async q => { if (!S.owner) return false; try { const v = plain({ ...q, n: Lake.TITLE }); if (db) await db.doc('park/default').set(v); else await call('/default', 'PUT', v); return true; } catch (e) { return false; } };
  S.start = async h => {
    if (root.WebRoom) { if (API) S.web(h); return; } if (!root.claude?.use) return; try {
      const [d, u] = await Promise.all([root.claude.use('db'), root.claude.use('user')]); if (!d) return; db = d; id = u ? await u.id() : null; S.owner = u ? await u.isOwner() : false; S.cloud = true; if (id) put = claudePut;
      db.doc('park/default').onSnapshot(s => { const q = s.exists && check(s.data()); if (q) { S.def = q; tell('default'); } }, () => {});
      db.collection('layouts').onSnapshot(s => { scoreDocs = s.docs.map(x => { const q = x.data().scores; return [x.id, q && typeof q === 'object' ? q : {}]; }); const n = new Map(); for (const x of s.docs) { const v = x.data().votes, l = new Set((Array.isArray(v) ? v : []).slice(0, 300).filter(k => typeof k === 'string' && !k.startsWith(x.id + '/'))); if (x.id === id && !S.voting) S.votes = l; for (const k of l) n.set(k, (n.get(k) || 0) + 1); } all = s.docs.flatMap(x => { const v = x.data(); return (Array.isArray(v.list) ? v.list : []).slice(0, 30).map(check).filter(Boolean).map(z => { const q = { ...z, by: String(v.by ?? '').slice(0, 12), id: x.id }; return { ...q, v: n.get(vkey(q)) || 0 }; }); }); rank(); S.crew = s.docs.filter(x => x.id !== id).flatMap(x => { const v = x.data(); return (Array.isArray(v.riders) ? v.riders : []).slice(0, 1).map(rider).filter(q => q && q.n); }); if (s.docs.some(x => x.id === id)) S.sent = true; tell('shared'); }, () => {});
      if (id) { const s = await db.doc(`data/users/${id}/layouts`).get(); if (s.exists || !s.metadata?.fromCache) { const l = s.exists ? (s.data().list || []) : [], cr = s.exists ? s.data().riders : null; h.riders(Array.isArray(cr) ? cr.map(rider).filter(Boolean) : []); h.merge(l.map(q => { const c = check(q); return c && q.s ? { ...c, s: 1 } : c; }).filter(Boolean)); } }
      tell('ready');
    } catch (e) { console.warn('layout store', e); }
  };
  addEventListener('hashchange', () => { if (/^#(layout|rider)-/.test(location.hash)) location.reload(); });
  root.Store = S;
})(window);
