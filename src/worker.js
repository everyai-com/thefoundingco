import { APP_HTML, LOGIN_HTML } from './ui.js';

const enc = new TextEncoder();
async function sign(secret, msg) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json' } });
const html = (h, s = 200) => new Response(h, { status: s, headers: { 'content-type': 'text/html; charset=utf-8' } });

async function authed(req, env) {
  const m = (req.headers.get('cookie') || '').match(/tfc_session=([a-f0-9]+)/);
  return !!m && m[1] === (await sign(env.APP_PASSWORD, 'tfc-session-v1'));
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const p = url.pathname;
    if (!env.APP_PASSWORD) return html('APP_PASSWORD secret is not set', 500);

    if (p === '/login' && req.method === 'POST') {
      const form = await req.formData();
      if (form.get('password') !== env.APP_PASSWORD) return html(LOGIN_HTML.replace('<!--err-->', '<p class="err">Wrong password</p>'), 401);
      const tok = await sign(env.APP_PASSWORD, 'tfc-session-v1');
      return new Response(null, { status: 302, headers: { location: '/', 'set-cookie': `tfc_session=${tok}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000` } });
    }
    if (p === '/logout') return new Response(null, { status: 302, headers: { location: '/login', 'set-cookie': 'tfc_session=; Path=/; Max-Age=0' } });
    if (!(await authed(req, env))) {
      if (p.startsWith('/api/')) return json({ error: 'unauthorized' }, 401);
      return p === '/login' ? html(LOGIN_HTML) : Response.redirect(url.origin + '/login', 302);
    }

    const db = env.DB;
    if (p === '/api/people') {
      const { results } = await db.prepare(`SELECT p.id,p.name,p.email,p.phone,p.org,p.location,p.linkedin,p.notes,p.tags,
        (SELECT group_concat(DISTINCT e.name) FROM appearances a JOIN events e ON e.id=a.event_id WHERE a.person_id=p.id) events,
        (SELECT group_concat(category,'|') FROM person_categories c WHERE c.person_id=p.id) cats,
        (SELECT group_concat(DISTINCT source) FROM appearances a WHERE a.person_id=p.id) sources,
        (SELECT group_concat(status || ' ' || detail,' ') FROM appearances a WHERE a.person_id=p.id) fulltext
        FROM people p ORDER BY p.name COLLATE NOCASE`).all();
      return json(results);
    }
    let m = p.match(/^\/api\/people\/(\d+)$/);
    if (m) {
      const id = +m[1];
      if (req.method === 'POST') {
        const b = await req.json();
        if ('notes' in b) await db.prepare('UPDATE people SET notes=? WHERE id=?').bind(String(b.notes || '').slice(0, 20000), id).run();
        if ('tags' in b) await db.prepare('UPDATE people SET tags=? WHERE id=?').bind(String(b.tags || '').slice(0, 2000), id).run();
        return json({ ok: true });
      }
      const person = await db.prepare('SELECT * FROM people WHERE id=?').bind(id).first();
      if (!person) return json({ error: 'not found' }, 404);
      const cats = (await db.prepare('SELECT category FROM person_categories WHERE person_id=?').bind(id).all()).results.map((r) => r.category);
      const apps = (await db.prepare('SELECT a.source,a.status,a.detail,e.name event FROM appearances a LEFT JOIN events e ON e.id=a.event_id WHERE a.person_id=?').bind(id).all()).results;
      const sameOrg = person.org ? (await db.prepare('SELECT id,name FROM people WHERE org=? COLLATE NOCASE AND id<>? LIMIT 30').bind(person.org, id).all()).results : [];
      return json({ ...person, cats, appearances: apps.map((a) => ({ ...a, detail: JSON.parse(a.detail || '{}') })), sameOrg });
    }
    if (p === '/api/graph') {
      const people = (await db.prepare(`SELECT p.id,p.name,p.org,(SELECT group_concat(category,'|') FROM person_categories c WHERE c.person_id=p.id) cats FROM people p`).all()).results;
      const links = (await db.prepare('SELECT DISTINCT person_id,event_id FROM appearances WHERE event_id IS NOT NULL').all()).results;
      const events = (await db.prepare('SELECT id,name FROM events').all()).results;
      return json({ people, links, events });
    }
    if (p === '/' || p === '/index.html') return html(APP_HTML);
    return new Response('Not found', { status: 404 });
  },
};
