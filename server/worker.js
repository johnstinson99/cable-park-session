/* The layout and rider database: a Cloudflare Worker in front of a D1 database (schema.sql).
   Nobody signs in. Each browser makes up a long random key of its own, and only a hash of it is kept here, so whoever holds the key can change those layouts and riders and nobody else can.
   DB: the database. OWNER_HASH: the hash of the owner's key, so the key itself is kept nowhere but with the owner. SALT: a secret that keeps the daily visitor counts anonymous.
     GET    /layouts        the shared ones and the default, for everybody
     GET    /me             my own, private ones included, and whether I am the owner
     PUT    /me             save all of mine; those marked s are shared
     PUT    /default        owner only
     DELETE /shared/:id/:n  owner only: take down somebody's shared layout, for good
     DELETE /rider/:id/:n   the same for a shared rider
   Riders travel with the layouts: a list called riders in each answer, and in what is saved. A game that sends none leaves them as they are.
     GET /scores/:layout   the best score of each player on one layout, and how I stand
     PUT /score            { lay, n, v, g }: my best there. g is how it was ridden, for others to race against; only the top ten keep theirs
     GET /ghost/:layout/:who  how somebody in the top ten rode it
     DELETE /score/:layout/:who  owner only
     PUT /vote             { id, n, on }: my upvote for somebody's shared layout, or taking it back
     GET /rides            rides together that have been given a name and are open now
     PUT /ride             say that one is open: { code, name, n, left, full, k }. k is made up by the page that holds the ride, so that nobody else can rename it. No name takes it off the list. It drops off by itself a minute after the last word from it
     GET /along/:layout    a WebSocket: everybody riding the same layout just now sees the others. layout is a hash of its features. Nothing is kept, and nobody is told where anybody else is connecting from
     GET /room/:code       a WebSocket: friends riding together, by the code in their link, whatever network each of them is on */
const ORIGINS = ['https://johnstinson99.github.io'], TITLE = 'plastic playground jan 2027', DAY = 864e5, SAVES = 300, BIG = 90000, BEATS = 4000, FRESH = 55000;
const LAY = /^[0-9a-f]{32}$/, GHOST = /^[A-Za-z0-9+/=]{20,1200}\.[A-Za-z0-9+/=]{100,160000}$/;
const hex = b => [...new Uint8Array(b)].map(v => v.toString(16).padStart(2, '0')).join(''), hash = async t => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
const same = async (a, h) => typeof a === 'string' && a.length > 20 && /^[0-9a-f]{64}$/.test(h || '') && (await hash(a)) === h;
const text = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, n);
/* only something shaped like a park is ever stored */
const layout = q => {
  if (!q || typeof q !== 'object' || !Array.isArray(q.p) || q.p.length > 40) return null; const n = text(q.n, 30); if (!n) return null; const p = [];
  for (const f of q.p) { if (!f || !/^[a-zA-Z0-9]{1,14}$/.test(f.c) || f.w !== 'l' && f.w !== 'r' || typeof f.s !== 'number' || !(f.s >= 0 && f.s < 2000)) return null; p.push({ c: f.c, w: f.w, s: Math.round(f.s * 100) / 100, ...(f.d === 'a' || f.d === 'b' ? { d: f.d } : {}) }); }
  const l = (Array.isArray(q.l) ? q.l : []).slice(0, 5); if (l.length < 4 || !l.every(v => Number.isInteger(v) && v >= 0 && v <= 64)) return null; return { n, p, l };
};
/* and only something shaped like a rider: a name, female, goofy, height in inches, and the kit as small numbers. t is when it was last changed */
const rider = q => { if (!q || typeof q !== 'object' || !Array.isArray(q.k) || q.k.length < 6 || q.k.length > 24 || !q.k.every(v => Number.isInteger(v) && v >= 0 && v < 100) || !Number.isInteger(q.h) || q.h < 48 || q.h > 83) return null; const n = text(q.n, 12); return { n, f: !!q.f, g: !!q.g, h: q.h, k: q.k, t: Number.isSafeInteger(q.t) && q.t > 0 ? q.t : 0, ...(q.s && n ? { s: 1 } : {}) }; };
export default {
  async fetch(req, env) {
    const from = req.headers.get('origin') || '', ok = ORIGINS.includes(from) || env.TEST && /^http:\/\/127\.0\.0\.1(:\d+)?$/.test(from), H = { 'content-type': 'application/json', 'x-content-type-options': 'nosniff', vary: 'origin', ...(ok ? { 'access-control-allow-origin': from } : {}) };
    const say = (v, status = 200, more = {}) => new Response(JSON.stringify(v), { status, headers: { 'cache-control': 'no-store', ...H, ...more } }), no = (status, why) => say({ error: why }, status);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...H, 'access-control-allow-methods': 'GET, PUT, DELETE', 'access-control-allow-headers': 'authorization, content-type, x-owner', 'access-control-max-age': '86400' } });
    try {
      const path = new URL(req.url).pathname.split('/').filter(Boolean).map(decodeURIComponent), D = env.DB, now = Date.now(), M = req.method, owner = () => same(req.headers.get('x-owner'), env.OWNER_HASH);
      if (M === 'GET' && path[0] === 'layouts') {
        const [a, b, c] = await D.batch([D.prepare('SELECT s.id, s.name, s.data, (SELECT COUNT(*) FROM votes v WHERE v.id = s.id AND v.n = s.n) AS v FROM shared s ORDER BY s.at DESC LIMIT 200'), D.prepare("SELECT data FROM park WHERE k = 'default'"), D.prepare('SELECT id, data, MAX(at) AS at FROM crewshared GROUP BY id ORDER BY at DESC LIMIT 200')]);
        return say({ shared: a.results.map(r => ({ id: r.id, by: r.name, ...JSON.parse(r.data), v: r.v })), def: b.results[0] ? JSON.parse(b.results[0].data) : null, riders: c.results.map(r => ({ id: r.id, ...JSON.parse(r.data) })) }, 200, { 'cache-control': 'public, max-age=15' });
      }
      if (M === 'GET' && (path[0] === 'along' || path[0] === 'room')) {
        if (!ok) return no(403, 'not from here'); if (!(path[0] === 'room' ? /^[A-Z2-9]{6}$/ : /^[0-9a-f]{32}$/).test(path[1] || '')) return no(400, 'no such place'); if ((req.headers.get('upgrade') || '').toLowerCase() !== 'websocket') return no(426, 'websocket only');
        const day = Math.floor(now / DAY), who = 'w' + (await hash(`${env.SALT || ''}|${day}|${req.headers.get('cf-connecting-ip') || ''}`)).slice(0, 23), h = await D.prepare('INSERT INTO hits (day, who, n) VALUES (?, ?, 1) ON CONFLICT (day, who) DO UPDATE SET n = n + 1 RETURNING n').bind(day, who).first(); if (h.n > 1500) return no(429, 'too many');
        return env.LAKE.get(env.LAKE.idFromName(path[0] === 'room' ? 'room ' + path[1] : path[1])).fetch(req);
      }
      const key = (req.headers.get('authorization') || '').replace(/^Bearer /, ''), id = /^[0-9a-f]{40}$/.test(key) ? (await hash(key)).slice(0, 24) : '';
      if (M === 'GET' && path[0] === 'me') { const r = id ? await D.prepare('SELECT data FROM riders WHERE id = ?').bind(id).first() : null, c = id ? await D.prepare('SELECT data FROM crew WHERE id = ?').bind(id).first() : null; const v = id ? (await D.prepare('SELECT id, n FROM votes WHERE who = ? LIMIT 500').bind(id).all()).results.map(q => [q.id, q.n]) : []; return say({ id, owner: await owner(), list: r ? JSON.parse(r.data) : null, riders: c ? JSON.parse(c.data) : null, votes: v }); }
      const standing = async lay => { const r = id ? await D.prepare('SELECT v, at, n FROM scores WHERE lay = ? AND who = ?').bind(lay, id).first() : null; return { me: r ? { v: r.v, n: r.n, rank: 1 + (await D.prepare('SELECT COUNT(*) AS c FROM scores WHERE lay = ? AND (v > ? OR v = ? AND at < ?)').bind(lay, r.v, r.v, r.at).first()).c } : null }; };
      if (M === 'GET' && path[0] === 'scores') { if (!LAY.test(path[1] || '')) return no(400, 'no such layout'); const q = await D.prepare('SELECT s.who, s.n, s.v, g.who IS NOT NULL AS g FROM scores s LEFT JOIN ghosts g ON g.lay = s.lay AND g.who = s.who WHERE s.lay = ? ORDER BY s.v DESC, s.at LIMIT 20').bind(path[1]).all(); return say({ top: q.results.map(r => ({ id: r.who, n: r.n, v: r.v, g: !!r.g })), ...(await standing(path[1])) }); }
      if (M === 'GET' && path[0] === 'ghost') { const r = LAY.test(path[1] || '') && await D.prepare('SELECT data FROM ghosts WHERE lay = ? AND who = ?').bind(path[1], String(path[2] || '')).first(); return r ? say({ g: r.data }) : no(404, 'no ghost'); }
      if (M === 'GET' && path[0] === 'rides') { const q = await D.prepare("SELECT code, name, n, secs, full, at FROM rides WHERE at > ? ORDER BY at DESC LIMIT 40").bind(now - FRESH).all(); return say({ rides: q.results.map(r => ({ code: r.code, name: r.name, n: r.n, left: r.secs ? Math.max(1, Math.round(r.secs - (now - r.at) / 1000)) : 0, full: !!r.full })) }); }
      if (M !== 'PUT' && M !== 'DELETE') return no(404, 'nothing here');
      /* so that no one visitor can fill the place up. Word of an open ride is counted apart from saves, as it comes every half minute */
      const beat = M === 'PUT' && path[0] === 'ride', day = Math.floor(now / DAY), who = (beat ? 'r' : '') + (await hash(`${env.SALT || ''}|${day}|${req.headers.get('cf-connecting-ip') || ''}`)).slice(0, 23), h = await D.prepare('INSERT INTO hits (day, who, n) VALUES (?, ?, 1) ON CONFLICT (day, who) DO UPDATE SET n = n + 1 RETURNING n').bind(day, who).first();
      if (h.n > (beat ? BEATS : SAVES)) return no(429, 'too many saves today'); if (h.n === 1) await D.prepare('DELETE FROM hits WHERE day < ?').bind(day - 1).run();
      let body = null; if (M === 'PUT') { const t = await req.text(); if (t.length > (path[0] === 'score' ? 2 * BIG : BIG)) return no(413, 'too big'); try { body = JSON.parse(t); } catch (e) { return no(400, 'not understood'); } }
      if (beat) {
        const b = body || {}, num = (v, m) => Number.isInteger(v) && v >= 0 && v <= m ? v : 0, name = text(b.name, 20); if (!/^[A-Z2-9]{6}$/.test(b.code) || typeof b.k !== 'string' || !/^[0-9a-f]{20,64}$/.test(b.k)) return no(400, 'not a ride'); const k = (await hash(b.k)).slice(0, 24);
        if (!name) await D.prepare('DELETE FROM rides WHERE code = ? AND k = ?').bind(b.code, k).run(); else await D.batch([D.prepare('INSERT INTO rides (code, name, n, secs, full, k, at) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (code) DO UPDATE SET name = excluded.name, n = excluded.n, secs = excluded.secs, full = excluded.full, k = excluded.k, at = excluded.at WHERE rides.k = excluded.k OR rides.at < excluded.at - 60000').bind(b.code, name, num(b.n, 9), num(b.left, 999), b.full ? 1 : 0, k, now), D.prepare('DELETE FROM rides WHERE at < ?').bind(now - 3600000)]);
        return say({ ok: true });
      }
      /* scores: one for each player on each layout, and it only ever goes up */
      if (M === 'PUT' && path[0] === 'score') {
        if (!id) return no(401, 'no key'); const b = body || {}, n = text(b.n, 12); if (!LAY.test(b.lay) || !n || !Number.isInteger(b.v) || b.v < 10 || b.v > 2e6) return no(400, 'not a score'); if (b.g != null && (typeof b.g !== 'string' || !GHOST.test(b.g))) return no(400, 'not a ghost');
        const was = await D.prepare('SELECT v FROM scores WHERE lay = ? AND who = ?').bind(b.lay, id).first(), up = !was || b.v > was.v;
        if (up) { await D.prepare('INSERT INTO scores (lay, who, n, v, at) VALUES (?, ?, ?, ?, ?) ON CONFLICT (lay, who) DO UPDATE SET n = excluded.n, v = excluded.v, at = excluded.at').bind(b.lay, id, n, b.v, now).run();
          await D.batch([b.g ? D.prepare('INSERT INTO ghosts (lay, who, data) VALUES (?, ?, ?) ON CONFLICT (lay, who) DO UPDATE SET data = excluded.data').bind(b.lay, id, b.g) : D.prepare('DELETE FROM ghosts WHERE lay = ? AND who = ?').bind(b.lay, id), D.prepare('DELETE FROM ghosts WHERE lay = ? AND who NOT IN (SELECT who FROM scores WHERE lay = ? ORDER BY v DESC, at LIMIT 10)').bind(b.lay, b.lay)]); }
        return say({ ok: true, ...(await standing(b.lay)) });
      }
      /* one upvote from each player for each shared layout, never for one's own. on: false takes it back */
      if (M === 'PUT' && path[0] === 'vote') {
        if (!id) return no(401, 'no key'); const b = body || {}, n = text(b.n, 30).toLowerCase(); if (!/^[0-9a-f]{24}$/.test(b.id) || !n) return no(400, 'not a layout'); if (b.id === id) return no(403, 'that one is yours');
        if (b.on === false) await D.prepare('DELETE FROM votes WHERE id = ? AND n = ? AND who = ?').bind(b.id, n, id).run(); else { if (!(await D.prepare('SELECT 1 AS y FROM shared WHERE id = ? AND n = ?').bind(b.id, n).first())) return no(404, 'not shared'); await D.prepare('INSERT OR IGNORE INTO votes (id, n, who, at) VALUES (?, ?, ?, ?)').bind(b.id, n, id, now).run(); }
        return say({ ok: true, v: (await D.prepare('SELECT COUNT(*) AS v FROM votes WHERE id = ? AND n = ?').bind(b.id, n).first()).v });
      }
      if (M === 'PUT' && path[0] === 'me') {
        if (!id) return no(401, 'no key'); if (!body || !Array.isArray(body.list) || body.list.length > 30) return no(400, 'not understood'); const name = text(body.by, 12), seen = new Set(), list = [];
        for (const q of body.list) { const v = layout(q); if (!v) return no(400, 'not a layout'); const k = v.n.toLowerCase(); if (seen.has(k)) continue; seen.add(k); list.push(q.s && k !== TITLE ? { ...v, s: 1 } : v); }
        let crew = null; if (body.riders != null) { if (!Array.isArray(body.riders) || body.riders.length > 12) return no(400, 'not understood'); crew = body.riders.map(rider); if (crew.includes(null)) return no(400, 'not a rider'); }
        const gone = new Set((await D.prepare('SELECT n FROM removed WHERE id = ?').bind(id).all()).results.map(r => r.n)), open = list.filter(q => q.s && !gone.has(q.n.toLowerCase())), /* one rider for each person: a game from before that rule may send several, and the last one he changed is the one that counts */ out = new Map((crew || []).filter(q => q.s && !gone.has('rider:' + q.n.toLowerCase())).sort((a, b) => b.t - a.t).slice(0, 1).map(q => [q.n.toLowerCase(), q]));
        await D.batch([D.prepare('INSERT INTO riders (id, name, data, at) VALUES (?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET name = excluded.name, data = excluded.data, at = excluded.at').bind(id, name, JSON.stringify(list), now), D.prepare('DELETE FROM shared WHERE id = ?').bind(id),
          ...open.map(({ s, ...q }) => D.prepare('INSERT INTO shared (id, n, name, data, at) VALUES (?, ?, ?, ?, ?)').bind(id, q.n.toLowerCase(), name, JSON.stringify(q), now)),
          ...(crew ? [D.prepare('INSERT INTO crew (id, data, at) VALUES (?, ?, ?) ON CONFLICT (id) DO UPDATE SET data = excluded.data, at = excluded.at').bind(id, JSON.stringify(crew), now), D.prepare('DELETE FROM crewshared WHERE id = ?').bind(id), ...[...out].map(([n, { s, t, ...q }]) => D.prepare('INSERT INTO crewshared (id, n, data, at) VALUES (?, ?, ?, ?)').bind(id, n, JSON.stringify(q), now))] : [])]);
        return say({ ok: true, shared: open.length, riders: out.size });
      }
      if (!(await owner())) return no(403, 'owner only');
      if (M === 'PUT' && path[0] === 'default') { const v = layout(body); if (!v) return no(400, 'not a layout'); await D.prepare("INSERT INTO park (k, data, at) VALUES ('default', ?, ?) ON CONFLICT (k) DO UPDATE SET data = excluded.data, at = excluded.at").bind(JSON.stringify(v), now).run(); return say({ ok: true }); }
      if (M === 'DELETE' && path[0] === 'shared' && path.length === 3) { const a = [path[1], path[2].toLowerCase()]; await D.batch([D.prepare('DELETE FROM shared WHERE id = ? AND n = ?').bind(...a), D.prepare('INSERT OR IGNORE INTO removed (id, n) VALUES (?, ?)').bind(...a)]); return say({ ok: true }); }
      if (M === 'DELETE' && path[0] === 'rider' && path.length === 3) { const n = path[2].toLowerCase(); await D.batch([D.prepare('DELETE FROM crewshared WHERE id = ? AND n = ?').bind(path[1], n), D.prepare('INSERT OR IGNORE INTO removed (id, n) VALUES (?, ?)').bind(path[1], 'rider:' + n)]); return say({ ok: true }); }
      if (M === 'DELETE' && path[0] === 'score' && path.length === 3) { await D.batch([D.prepare('DELETE FROM scores WHERE lay = ? AND who = ?').bind(path[1], path[2]), D.prepare('DELETE FROM ghosts WHERE lay = ? AND who = ?').bind(path[1], path[2])]); return say({ ok: true }); }
      return no(404, 'nothing here');
    } catch (e) { console.error(e); return no(500, 'something went wrong'); }
  }
};

/* one layout, and whoever is riding it. It passes each rider's picture on to the others and sleeps when nobody is moving */
const MOST = 16, fin = (v, m) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= m ? v : null;
export class Lake {
  constructor(state) { this.state = state; this.rate = new Map(); state.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); }
  /* a private ride: everybody's word goes to everybody else as it is. Whoever has been there longest is first on the list and speaks for the ride. When somebody new comes in, the others say who they are again */
  line(not) { return this.state.getWebSockets().filter(w => w !== not).map(w => w.deserializeAttachment()).filter(a => a && a.room).sort((a, b) => a.n - b.n); }
  list(not) { const m = JSON.stringify({ t: 'who', l: this.line(not).map(a => a.id) }); for (const w of this.state.getWebSockets()) if (w !== not) try { w.send(m); } catch (e) {} }
  room(id) {
    const [mine, theirs] = Object.values(new WebSocketPair()); let old = null; for (const w of this.state.getWebSockets()) if (w.deserializeAttachment()?.id === id) old = w; const l = this.line(old); if (l.length >= 8) { theirs.accept(); theirs.close(1013, 'full'); return new Response(null, { status: 101, webSocket: mine }); }
    const was = old && old.deserializeAttachment(); if (old) { old.serializeAttachment(null); try { old.close(1000, 'again'); } catch (e) {} } this.state.acceptWebSocket(theirs); theirs.serializeAttachment({ room: 1, id, n: was ? was.n : l.length ? l[l.length - 1].n + 1 : 1 }); this.list(old); return new Response(null, { status: 101, webSocket: mine });
  }
  async fetch(req) {
    const u = new URL(req.url); if (u.pathname.startsWith('/room/')) { const id = u.searchParams.get('id') || ''; return /^[a-z0-9]{6,16}$/.test(id) ? this.room(id) : new Response('who', { status: 400 }); }
    const all = this.state.getWebSockets(); const [mine, theirs] = Object.values(new WebSocketPair()); if (all.length >= MOST) { theirs.accept(); theirs.close(1013, 'full'); return new Response(null, { status: 101, webSocket: mine }); }
    const id = hex(crypto.getRandomValues(new Uint8Array(5))); this.state.acceptWebSocket(theirs); theirs.serializeAttachment({ id, hi: null }); theirs.send(JSON.stringify({ t: 'all', l: all.map(w => w.deserializeAttachment()).filter(a => a && a.hi).map(a => ({ id: a.id, ...a.hi })) })); return new Response(null, { status: 101, webSocket: mine });
  }
  others(ws, m) { for (const w of this.state.getWebSockets()) if (w !== ws) try { w.send(m); } catch (e) {} }
  webSocketMessage(ws, raw) {
    const a = ws.deserializeAttachment(); if (!a || typeof raw !== 'string' || raw.length > (a.room ? 9000 : 900)) return; const t = Date.now(), q = this.rate.get(a.id) || { t, n: 0 }; if (t - q.t > 1000) { q.t = t; q.n = 0; } this.rate.set(a.id, q); if (++q.n > (a.room ? 40 : 16)) { if (q.n > 160) ws.close(1008, 'too fast'); return; }
    let m; try { m = JSON.parse(raw); } catch (e) { return; } if (!m || typeof m !== 'object') return;
    if (a.room) { if (m.t === 'p' && m.d && typeof m.d === 'object' && !Array.isArray(m.d)) this.others(ws, JSON.stringify({ t: 'p', id: a.id, d: m.d, ...(m.all ? { all: 1 } : {}) })); return; }
    if (m.t === 'h') { const v = rider({ ...m, t: 0 }); if (!v) return; const { t: _, s: _s, ...hi } = v; hi.p = typeof m.p === 'string' && /^[\w-]{4,40}$/.test(m.p) ? m.p : ''; ws.serializeAttachment({ id: a.id, hi }); this.others(ws, JSON.stringify({ t: 'h', id: a.id, ...hi })); return; }
    if (m.t === 'p' && a.hi) { if (typeof m.d !== 'string' || !/^[A-Za-z0-9+/=]{40,400}$/.test(m.d)) return; const n = [fin(m.T, 1e8), fin(m.x, 1e3), fin(m.z, 1e3), fin(m.w, 1e4), fin(m.s, 1e6), fin(m.v, 1e4)]; if (n.includes(null)) return; this.others(ws, JSON.stringify({ t: 'p', id: a.id, d: m.d, T: n[0], x: n[1], z: n[2], w: n[3], s: n[4], v: n[5] })); }
  }
  gone(ws) { const a = ws.deserializeAttachment(); if (a) { this.rate.delete(a.id); if (a.room) return this.list(ws); this.others(ws, JSON.stringify({ t: 'x', id: a.id })); } }
  webSocketClose(ws) { this.gone(ws); try { ws.close(); } catch (e) {} }
  webSocketError(ws) { this.gone(ws); }
}
