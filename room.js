/* Riding together without any account: the browsers talk straight to each other (WebRTC, by way of PeerJS).
   A ride has a six-letter code, carried in the link and the QR code. Whoever gets there first holds the ride and passes messages on;
   if that person leaves, one of the others takes over. Loaded only where the page is hosted on its own. */
(function (root) {
  const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', PRE = 'cable-park-session-', MAX = 7, SILENT = 12000, BIG = 9000;
  const code_ = () => { const b = crypto.getRandomValues(new Uint8Array(6)); return Array.from(b, v => ABC[v % ABC.length]).join(''); };
  const fromLink = () => { const m = /^#ride-([A-Z2-9]{6})$/i.exec(location.hash); return m ? m[1].toUpperCase() : ''; };
  const me = Array.from(crypto.getRandomValues(new Uint8Array(8)), v => v.toString(36).padStart(2, '0')).join('').slice(0, 12);
  const W = { code: fromLink(), state: 'off', on: false }, P = new Map(), subs = []; let peer = null, up = null, links = new Map(), gen = 0, again = 0, tries = 0;
  const tell = () => { for (const f of subs) { try { f(); } catch (e) { console.error(e); } } }, set = s => { if (W.state !== s) { W.state = s; tell(); } };
  const entry = id => P.get(id) || P.set(id, { peer: id, kind: 'viewer', isMe: id === me, sameTab: id === me, presence: {} }).get(id); entry(me);
  const drop = id => { if (id !== me && P.delete(id)) tell(); };
  const send = (c, m) => { try { if (c.open) c.send(m); } catch (e) {} };
  const spread = (m, not) => { if (up) send(up, m); for (const [c] of links) if (c !== not) send(c, m); };
  const merge = (id, d) => { if (!d || typeof d !== 'object' || Array.isArray(d)) return; const q = { ...entry(id).presence }; for (const k of Object.keys(d).slice(0, 40)) if (d[k] === null) delete q[k]; else q[k] = d[k]; entry(id).presence = q; };
  const okId = v => typeof v === 'string' && /^[a-z0-9]{6,16}$/.test(v) && v !== me;
  /* one message in. who: the rider this line belongs to, when I am the one passing things on */
  function hear(c, raw) {
    if (typeof raw !== 'string' || raw.length > BIG) return; let m; try { m = JSON.parse(raw); } catch (e) { return; } if (!m || typeof m !== 'object') return; const L = links.get(c); if (L) L.at = performance.now(); else if (c === up) c.at_ = performance.now(); else return;
    if (m.t === 'p') { if (!okId(m.id)) return; if (L) { if (!L.id) { if (P.has(m.id)) return; L.id = m.id; } if (L.id !== m.id) return; spread(raw, c); } else if (!P.has(m.id) && P.size > MAX + 1) return; merge(m.id, m.d); tell(); }
    else if (m.t === 'x' && !L && okId(m.id)) drop(m.id);
    else if (m.t === 'all' && !L && Array.isArray(m.l)) { const seen = new Set([me]); for (const q of m.l.slice(0, MAX + 1)) if (Array.isArray(q) && okId(q[0])) { seen.add(q[0]); entry(q[0]).presence = {}; merge(q[0], q[1]); } for (const id of [...P.keys()]) if (!seen.has(id)) P.delete(id); tell(); }
  }
  const mine = () => JSON.stringify({ t: 'p', id: me, d: P.get(me).presence });
  function stop() { gen++; clearTimeout(again); up = null; links = new Map(); const p = peer; peer = null; if (p) try { p.destroy(); } catch (e) {} }
  function retry(ms) { stop(); for (const id of [...P.keys()]) if (id !== me) P.delete(id); if (!W.on) return; set(++tries > 3 ? 'stuck' : 'joining'); again = setTimeout(hold, ms ?? Math.min(9000, 700 * tries) + Math.random() * 1500); }
  const make = id => id ? new root.Peer(id, root.PEER_OPTS || {}) : new root.Peer(root.PEER_OPTS || {});
  /* try to hold the ride. If somebody already does, join them */
  function hold() {
    stop(); const g = gen, p = peer = make(PRE + W.code); set(W.state === 'stuck' ? 'stuck' : 'joining');
    p.on('open', () => { if (g !== gen) return; tries = 0; set('ready'); });
    p.on('connection', c => { if (g !== gen) return; if (links.size >= MAX) { c.on('open', () => c.close()); return; }
      c.on('open', () => { if (g !== gen) return; links.set(c, { id: '', at: performance.now() }); send(c, JSON.stringify({ t: 'all', l: [...P.values()].map(q => [q.peer, q.presence]) })); });
      c.on('data', d => g === gen && hear(c, d)); const bye = () => { const L = links.get(c); if (g !== gen || !L) return; links.delete(c); if (L.id) { spread(JSON.stringify({ t: 'x', id: L.id })); drop(L.id); } }; c.on('close', bye); c.on('error', bye); });
    p.on('disconnected', () => { if (g === gen) setTimeout(() => { if (g === gen && !p.destroyed && p.disconnected) try { p.reconnect(); } catch (e) {} }, 1500); });
    p.on('error', e => { if (g !== gen) return; if (e.type === 'unavailable-id') { if (W.state === 'ready') return; join(); } else if (W.state !== 'ready' || !links.size && e.type !== 'network' && e.type !== 'peer-unavailable') retry(); });
  }
  function join() {
    stop(); const g = gen, p = peer = make(''); const late = setTimeout(() => { if (g === gen && !(up && up.open)) retry(); }, 12000);
    p.on('open', () => { if (g !== gen) return; const c = p.connect(PRE + W.code, { reliable: true, serialization: 'raw' }); up = c; c.at_ = performance.now();
      c.on('open', () => { if (g !== gen) return; clearTimeout(late); tries = 0; c.at_ = performance.now(); send(c, mine()); set('ready'); }); c.on('data', d => g === gen && hear(c, d)); const bye = () => { if (g === gen) retry(200 + Math.random() * 1800); }; c.on('close', bye); c.on('error', bye); });
    p.on('error', e => { if (g !== gen || up && up.open) return; clearTimeout(late); retry(e.type === 'peer-unavailable' ? 400 + Math.random() * 1200 : undefined); });
  }
  setInterval(() => { if (!W.on) return; const t = performance.now(), b = '{"t":"b"}'; spread(b); if (document.hidden) return; for (const [c, L] of links) if (t - L.at > SILENT) c.close(); if (up && up.open && t - up.at_ > SILENT) up.close(); }, 2500);
  addEventListener('pagehide', stop); addEventListener('pageshow', e => { if (e.persisted && W.on) retry(200); });
  const room = { presence(d) { merge(me, d); const m = JSON.stringify({ t: 'p', id: me, d }); spread(m); return Promise.resolve(); }, peers: () => [...P.values()], onPeers(f) { subs.push(f); return () => {}; } };
  /* start holding or joining a ride; the same ride until the page is closed */
  W.start = () => { if (!W.on) { if (!W.code) { W.code = code_(); try { history.replaceState(null, '', '#ride-' + W.code); } catch (e) {} } W.on = true; hold(); } return room; };
  W.link = () => location.origin + location.pathname + '#ride-' + W.code;
  W.qr = () => { const q = root.qrcode(0, 'M'); q.addData(W.link()); q.make(); const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + 4},${y + 4}h1v1h-1z`; return `<svg viewBox="0 0 ${n + 8} ${n + 8}" role="img" aria-label="QR code to join this ride" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`; };
  addEventListener('hashchange', () => { const c = fromLink(); if (c && c !== W.code) location.reload(); });
  root.WebRoom = W;
})(window);
