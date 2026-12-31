/* The layout and rider database: a Cloudflare Worker in front of a D1 database (schema.sql).
   Nobody signs in. Each browser makes up a long random key of its own, and only a hash of it is kept here, so whoever holds the key can change those layouts and riders and nobody else can.
   DB: the database. OWNER_HASH: the hash of the owner's key, so the key itself is kept nowhere but with the owner. SALT: a secret that keeps the daily visitor counts anonymous.
     GET    /layouts        the shared ones and the default, for everybody
     GET    /me             my own, private ones included, and whether I am the owner
     PUT    /me             save all of mine; those marked s are shared
     PUT    /default        owner only
     DELETE /shared/:id/:n  owner only: take down somebody's shared layout, for good
     DELETE /rider/:id/:n   the same for a shared rider
   Riders travel with the layouts: a list called riders in each answer, and in what is saved. A game that sends none leaves them as they are. */
const ORIGINS = ['https://johnstinson99.github.io'], TITLE = 'plastic playground jan 2027', DAY = 864e5, SAVES = 300, BIG = 90000;
const hex = b => [...new Uint8Array(b)].map(v => v.toString(16).padStart(2, '0')).join(''), hash = async t => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
const same = async (a, h) => typeof a === 'string' && a.length > 20 && /^[0-9a-f]{64}$/.test(h || '') && (await hash(a)) === h;
const text = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, n);
/* only something shaped like a park is ever stored */
const layout = q => {
  if (!q || typeof q !== 'object' || !Array.isArray(q.p) || q.p.length > 40) return null; const n = text(q.n, 30); if (!n) return null; const p = [];
  for (const f of q.p) { if (!f || !/^[a-zA-Z0-9]{1,14}$/.test(f.c) || f.w !== 'l' && f.w !== 'r' || typeof f.s !== 'number' || !(f.s >= 0 && f.s < 2000)) return null; p.push({ c: f.c, w: f.w, s: Math.round(f.s * 100) / 100, ...(f.d === 'a' || f.d === 'b' ? { d: f.d } : {}) }); }
  const l = (Array.isArray(q.l) ? q.l : []).slice(0, 4); if (l.length !== 4 || !l.every(v => Number.isInteger(v) && v >= 0 && v <= 64)) return null; return { n, p, l };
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
        const [a, b, c] = await D.batch([D.prepare('SELECT id, name, data FROM shared ORDER BY at DESC LIMIT 200'), D.prepare("SELECT data FROM park WHERE k = 'default'"), D.prepare('SELECT id, data FROM crewshared ORDER BY at DESC LIMIT 200')]);
        return say({ shared: a.results.map(r => ({ id: r.id, by: r.name, ...JSON.parse(r.data) })), def: b.results[0] ? JSON.parse(b.results[0].data) : null, riders: c.results.map(r => ({ id: r.id, ...JSON.parse(r.data) })) }, 200, { 'cache-control': 'public, max-age=15' });
      }
      const key = (req.headers.get('authorization') || '').replace(/^Bearer /, ''), id = /^[0-9a-f]{40}$/.test(key) ? (await hash(key)).slice(0, 24) : '';
      if (M === 'GET' && path[0] === 'me') { const r = id ? await D.prepare('SELECT data FROM riders WHERE id = ?').bind(id).first() : null, c = id ? await D.prepare('SELECT data FROM crew WHERE id = ?').bind(id).first() : null; return say({ id, owner: await owner(), list: r ? JSON.parse(r.data) : null, riders: c ? JSON.parse(c.data) : null }); }
      if (M !== 'PUT' && M !== 'DELETE') return no(404, 'nothing here');
      /* so that no one visitor can fill the place up */
      const day = Math.floor(now / DAY), who = (await hash(`${env.SALT || ''}|${day}|${req.headers.get('cf-connecting-ip') || ''}`)).slice(0, 24), h = await D.prepare('INSERT INTO hits (day, who, n) VALUES (?, ?, 1) ON CONFLICT (day, who) DO UPDATE SET n = n + 1 RETURNING n').bind(day, who).first();
      if (h.n > SAVES) return no(429, 'too many saves today'); if (h.n === 1) await D.prepare('DELETE FROM hits WHERE day < ?').bind(day - 1).run();
      let body = null; if (M === 'PUT') { const t = await req.text(); if (t.length > BIG) return no(413, 'too big'); try { body = JSON.parse(t); } catch (e) { return no(400, 'not understood'); } }
      if (M === 'PUT' && path[0] === 'me') {
        if (!id) return no(401, 'no key'); if (!body || !Array.isArray(body.list) || body.list.length > 30) return no(400, 'not understood'); const name = text(body.by, 12), seen = new Set(), list = [];
        for (const q of body.list) { const v = layout(q); if (!v) return no(400, 'not a layout'); const k = v.n.toLowerCase(); if (seen.has(k)) continue; seen.add(k); list.push(q.s && k !== TITLE ? { ...v, s: 1 } : v); }
        let crew = null; if (body.riders != null) { if (!Array.isArray(body.riders) || body.riders.length > 12) return no(400, 'not understood'); crew = body.riders.map(rider); if (crew.includes(null)) return no(400, 'not a rider'); }
        const gone = new Set((await D.prepare('SELECT n FROM removed WHERE id = ?').bind(id).all()).results.map(r => r.n)), open = list.filter(q => q.s && !gone.has(q.n.toLowerCase())), out = new Map((crew || []).filter(q => q.s && !gone.has('rider:' + q.n.toLowerCase())).map(q => [q.n.toLowerCase(), q]));
        await D.batch([D.prepare('INSERT INTO riders (id, name, data, at) VALUES (?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET name = excluded.name, data = excluded.data, at = excluded.at').bind(id, name, JSON.stringify(list), now), D.prepare('DELETE FROM shared WHERE id = ?').bind(id),
          ...open.map(({ s, ...q }) => D.prepare('INSERT INTO shared (id, n, name, data, at) VALUES (?, ?, ?, ?, ?)').bind(id, q.n.toLowerCase(), name, JSON.stringify(q), now)),
          ...(crew ? [D.prepare('INSERT INTO crew (id, data, at) VALUES (?, ?, ?) ON CONFLICT (id) DO UPDATE SET data = excluded.data, at = excluded.at').bind(id, JSON.stringify(crew), now), D.prepare('DELETE FROM crewshared WHERE id = ?').bind(id), ...[...out].map(([n, { s, t, ...q }]) => D.prepare('INSERT INTO crewshared (id, n, data, at) VALUES (?, ?, ?, ?)').bind(id, n, JSON.stringify(q), now))] : [])]);
        return say({ ok: true, shared: open.length, riders: out.size });
      }
      if (!(await owner())) return no(403, 'owner only');
      if (M === 'PUT' && path[0] === 'default') { const v = layout(body); if (!v) return no(400, 'not a layout'); await D.prepare("INSERT INTO park (k, data, at) VALUES ('default', ?, ?) ON CONFLICT (k) DO UPDATE SET data = excluded.data, at = excluded.at").bind(JSON.stringify(v), now).run(); return say({ ok: true }); }
      if (M === 'DELETE' && path[0] === 'shared' && path.length === 3) { const a = [path[1], path[2].toLowerCase()]; await D.batch([D.prepare('DELETE FROM shared WHERE id = ? AND n = ?').bind(...a), D.prepare('INSERT OR IGNORE INTO removed (id, n) VALUES (?, ?)').bind(...a)]); return say({ ok: true }); }
      if (M === 'DELETE' && path[0] === 'rider' && path.length === 3) { const n = path[2].toLowerCase(); await D.batch([D.prepare('DELETE FROM crewshared WHERE id = ? AND n = ?').bind(path[1], n), D.prepare('INSERT OR IGNORE INTO removed (id, n) VALUES (?, ?)').bind(path[1], 'rider:' + n)]); return say({ ok: true }); }
      return no(404, 'nothing here');
    } catch (e) { console.error(e); return no(500, 'something went wrong'); }
  }
};
