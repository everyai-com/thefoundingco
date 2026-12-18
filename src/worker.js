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
    const body = async () => { try { return await req.json(); } catch { return {}; } };
    const splitTags = (t) => String(t || '').split(',').map((x) => x.trim()).filter(Boolean);
    const COLORS = ['gray', 'brown', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'red'];
    const color = (c) => (COLORS.includes(c) ? c : 'gray');

    if (p === '/api/people' && req.method === 'POST') {
      const b = await body();
      const name = String(b.name || '').trim().slice(0, 200) || 'Untitled';
      const r = await db.prepare('SELECT MAX(id) m FROM people WHERE id >= 1000000').first();
      const id = Math.max(1000000, (r && r.m) || 0) + 1;
      await db.prepare("INSERT INTO people (id,name,manual,edited,notes,tags,extra) VALUES (?,?,1,1,'','','{}')").bind(id, name).run();
      for (const c of (Array.isArray(b.cats) ? b.cats : [])) await db.prepare('INSERT OR IGNORE INTO person_categories VALUES (?,?)').bind(id, String(c)).run();
      return json({ id });
    }
    // bulk delete (soft) / restore / delete permanently: { ids: [..] }
    let m = p.match(/^\/api\/people\/(delete|restore|purge)$/);
    if (m && req.method === 'POST') {
      const ids = ((await body()).ids || []).map(Number).filter(Number.isInteger).slice(0, 2000);
      if (!ids.length) return json({ ok: true, n: 0 });
      const st = [];
      for (const id of ids) {
        if (m[1] === 'delete') st.push(db.prepare("UPDATE people SET deleted_at=datetime('now') WHERE id=? AND deleted_at IS NULL").bind(id));
        if (m[1] === 'restore') st.push(db.prepare('UPDATE people SET deleted_at=NULL WHERE id=?').bind(id));
        if (m[1] === 'purge') {
          // only people already in Trash; remember their email/phone/name so re-imports skip them
          st.push(db.prepare("INSERT OR IGNORE INTO deleted_identities (kind,value,at) SELECT kind,value,datetime('now') FROM person_identifiers WHERE person_id=? AND person_id IN (SELECT id FROM people WHERE deleted_at IS NOT NULL)").bind(id));
          for (const t of ['person_categories', 'appearances', 'person_identifiers']) st.push(db.prepare(`DELETE FROM ${t} WHERE person_id=? AND person_id IN (SELECT id FROM people WHERE deleted_at IS NOT NULL)`).bind(id));
          st.push(db.prepare('DELETE FROM people WHERE id=? AND deleted_at IS NOT NULL').bind(id));
        }
      }
      await db.batch(st);
      return json({ ok: true, n: ids.length });
    }
    if (p === '/api/people') {
      const trash = url.searchParams.get('trash') === '1';
      const { results } = await db.prepare(`SELECT p.id,p.name,p.email,p.phone,p.org,p.location,p.linkedin,p.notes,p.tags,p.extra,p.manual,p.li_candidate,p.deleted_at,
        (SELECT group_concat(DISTINCT e.name) FROM appearances a JOIN events e ON e.id=a.event_id WHERE a.person_id=p.id) events,
        (SELECT group_concat(category,'|') FROM person_categories c WHERE c.person_id=p.id) cats,
        (SELECT group_concat(DISTINCT source) FROM appearances a WHERE a.person_id=p.id) sources,
        (SELECT group_concat(status || ' ' || detail,' ') FROM appearances a WHERE a.person_id=p.id) fulltext
        FROM people p WHERE p.deleted_at IS ${trash ? 'NOT NULL' : 'NULL'} ORDER BY ${trash ? 'p.deleted_at DESC,' : ''} p.name COLLATE NOCASE`).all();
      return json(results);
    }
    if (p === '/api/meta') {
      // any tag typed before tags had colours gets a row
      const all = (await db.prepare("SELECT tags FROM people WHERE tags<>'' AND deleted_at IS NULL").all()).results.flatMap((r) => splitTags(r.tags));
      const known = new Set((await db.prepare('SELECT name FROM tags').all()).results.map((r) => r.name.toLowerCase()));
      const missing = [...new Set(all)].filter((t) => !known.has(t.toLowerCase()));
      if (missing.length) await db.batch(missing.map((t) => db.prepare("INSERT OR IGNORE INTO tags (name,color) VALUES (?, 'gray')").bind(t)));
      const roles = (await db.prepare('SELECT name,color FROM roles ORDER BY pos,name').all()).results;
      const used = (await db.prepare('SELECT DISTINCT category FROM person_categories').all()).results.map((r) => r.category).filter((c) => !roles.some((r) => r.name === c));
      return json({
        tags: (await db.prepare('SELECT name,color FROM tags ORDER BY name COLLATE NOCASE').all()).results,
        roles: roles.concat(used.map((name) => ({ name, color: 'gray' }))),
        fields: (await db.prepare('SELECT * FROM fields WHERE deleted_at IS NULL ORDER BY pos,rowid').all()).results.map((f) => ({ ...f, options: JSON.parse(f.options || '[]') })),
      });
    }
    // tags: create / recolour / rename (rewrites every person) / delete
    if (p === '/api/tags' && req.method === 'POST') {
      const b = await body();
      const name = String(b.name || '').replace(/,/g, ' ').trim().slice(0, 60);
      if (!name) return json({ error: 'name' }, 400);
      if (b.from && b.from !== name) {
        const rows = (await db.prepare("SELECT id,tags FROM people WHERE tags LIKE ?").bind('%' + b.from + '%').all()).results;
        const st = [];
        for (const r of rows) {
          const t = splitTags(r.tags); if (!t.some((x) => x.toLowerCase() === b.from.toLowerCase())) continue;
          const n = [...new Set(t.map((x) => (x.toLowerCase() === b.from.toLowerCase() ? name : x)))];
          st.push(db.prepare('UPDATE people SET tags=? WHERE id=?').bind(n.join(', '), r.id));
        }
        const old = await db.prepare('SELECT color FROM tags WHERE name=?').bind(b.from).first();
        st.push(db.prepare('DELETE FROM tags WHERE name=?').bind(b.from));
        st.push(db.prepare('INSERT OR REPLACE INTO tags (name,color) VALUES (?,?)').bind(name, color(b.color || (old && old.color))));
        await db.batch(st);
      } else await db.prepare('INSERT INTO tags (name,color) VALUES (?,?) ON CONFLICT(name) DO UPDATE SET color=excluded.color').bind(name, color(b.color)).run();
      return json({ ok: true });
    }
    m = p.match(/^\/api\/tags\/(.+)$/);
    if (m && req.method === 'DELETE') {
      const name = decodeURIComponent(m[1]);
      const rows = (await db.prepare('SELECT id,tags FROM people WHERE tags LIKE ?').bind('%' + name + '%').all()).results;
      const st = rows.map((r) => db.prepare('UPDATE people SET tags=? WHERE id=?').bind(splitTags(r.tags).filter((x) => x.toLowerCase() !== name.toLowerCase()).join(', '), r.id));
      st.push(db.prepare('DELETE FROM tags WHERE name=?').bind(name));
      await db.batch(st);
      return json({ ok: true });
    }
    // roles (categories): create / recolour / rename / delete
    if (p === '/api/roles' && req.method === 'POST') {
      const b = await body();
      const name = String(b.name || '').replace(/\|/g, '/').trim().slice(0, 60);
      if (!name) return json({ error: 'name' }, 400);
      const pos = ((await db.prepare('SELECT MAX(pos) m FROM roles').first()) || {}).m ?? -1;
      if (b.from && b.from !== name) {
        const old = await db.prepare('SELECT color,pos FROM roles WHERE name=?').bind(b.from).first();
        await db.batch([
          db.prepare('INSERT OR IGNORE INTO person_categories SELECT person_id,? FROM person_categories WHERE category=?').bind(name, b.from),
          db.prepare('DELETE FROM person_categories WHERE category=?').bind(b.from),
          db.prepare('DELETE FROM roles WHERE name=?').bind(b.from),
          db.prepare('INSERT OR REPLACE INTO roles (name,color,pos) VALUES (?,?,?)').bind(name, color(b.color || (old && old.color)), old ? old.pos : pos + 1),
          db.prepare('UPDATE role_alias SET new=? WHERE new=?').bind(name, b.from),
          db.prepare('INSERT OR REPLACE INTO role_alias (old,new) VALUES (?,?)').bind(b.from, name),
        ]);
      } else await db.prepare('INSERT INTO roles (name,color,pos) VALUES (?,?,?) ON CONFLICT(name) DO UPDATE SET color=excluded.color').bind(name, color(b.color), pos + 1).run();
      return json({ ok: true });
    }
    m = p.match(/^\/api\/roles\/(.+)$/);
    if (m && req.method === 'DELETE') {
      const name = decodeURIComponent(m[1]);
      await db.batch([db.prepare('DELETE FROM person_categories WHERE category=?').bind(name), db.prepare('DELETE FROM roles WHERE name=?').bind(name),
        db.prepare('UPDATE role_alias SET new=NULL WHERE new=?').bind(name), db.prepare('INSERT OR REPLACE INTO role_alias (old,new) VALUES (?,NULL)').bind(name)]);
      return json({ ok: true });
    }
    // custom columns
    if (p === '/api/fields' && req.method === 'POST') {
      const b = await body();
      const TYPES = ['text', 'number', 'select', 'multi', 'url', 'date', 'checkbox'];
      const id = b.id || 'f' + Date.now().toString(36);
      const pos = ((await db.prepare('SELECT MAX(pos) m FROM fields').first()) || {}).m ?? -1;
      await db.prepare(`INSERT INTO fields (id,name,type,options,pos) VALUES (?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,type=excluded.type,options=excluded.options`)
        .bind(id, String(b.name || 'Column').slice(0, 60), TYPES.includes(b.type) ? b.type : 'text', JSON.stringify(Array.isArray(b.options) ? b.options : []), pos + 1).run();
      return json({ id });
    }
    // columns: soft delete with undo (values stay in extra until restored or purged)
    m = p.match(/^\/api\/fields\/([\w-]+)\/(delete|restore)$/);
    if (m && req.method === 'POST') {
      await db.prepare(`UPDATE fields SET deleted_at=${m[2] === 'delete' ? "datetime('now')" : 'NULL'} WHERE id=?`).bind(m[1]).run();
      return json({ ok: true });
    }
    m = p.match(/^\/api\/fields\/([\w-]+)$/);
    if (m && req.method === 'DELETE') {
      await db.batch([db.prepare('DELETE FROM fields WHERE id=?').bind(m[1]), db.prepare("UPDATE people SET extra=json_remove(extra,'$.' || ?) WHERE json_extract(extra,'$.' || ?) IS NOT NULL").bind(m[1], m[1])]);
      return json({ ok: true });
    }
    m = p.match(/^\/api\/people\/(\d+)\/toolkit(\/revoke)?$/);
    if (m) return json(await toolkit(env, db, +m[1], req.method, !!m[2]));
    m = p.match(/^\/api\/people\/(\d+)\/linkedin$/);
    if (m && req.method === 'POST') return json(await findLinkedIn(env, db, +m[1]));
    m = p.match(/^\/api\/people\/(\d+)$/);
    if (m) {
      const id = +m[1];
      if (req.method === 'DELETE') { await db.prepare("UPDATE people SET deleted_at=datetime('now') WHERE id=? AND deleted_at IS NULL").bind(id).run(); return json({ ok: true }); }
      if (req.method === 'POST') {
        const b = await body();
        const st = [];
        if ('notes' in b) st.push(db.prepare('UPDATE people SET notes=? WHERE id=?').bind(String(b.notes || '').slice(0, 20000), id));
        if ('tags' in b) {
          const t = Array.isArray(b.tags) ? b.tags : splitTags(b.tags);
          st.push(db.prepare('UPDATE people SET tags=? WHERE id=?').bind([...new Set(t.map((x) => String(x).replace(/,/g, ' ').trim()).filter(Boolean))].join(', ').slice(0, 2000), id));
          for (const x of t) st.push(db.prepare("INSERT OR IGNORE INTO tags (name,color) VALUES (?, 'gray')").bind(String(x).replace(/,/g, ' ').trim()));
        }
        for (const f of ['name', 'email', 'phone', 'org', 'linkedin', 'location']) if (f in b) st.push(db.prepare(`UPDATE people SET ${f}=?, edited=1 WHERE id=?`).bind(String(b[f] ?? '').trim().slice(0, 500), id));
        if ('li_candidate' in b) st.push(db.prepare('UPDATE people SET li_candidate=? WHERE id=?').bind(b.li_candidate ? JSON.stringify(b.li_candidate) : '', id));
        if (b.extra && typeof b.extra === 'object') for (const [k, v] of Object.entries(b.extra)) {
          if (!/^[\w-]+$/.test(k)) continue;
          st.push(v === null || v === '' || (Array.isArray(v) && !v.length)
            ? db.prepare("UPDATE people SET extra=json_remove(extra,'$.' || ?) WHERE id=?").bind(k, id)
            : db.prepare("UPDATE people SET extra=json_set(extra,'$.' || ?, json(?)) WHERE id=?").bind(k, JSON.stringify(v), id));
        }
        if (Array.isArray(b.cats)) {
          st.push(db.prepare('DELETE FROM person_categories WHERE person_id=?').bind(id));
          for (const c of new Set(b.cats)) st.push(db.prepare('INSERT INTO person_categories VALUES (?,?)').bind(id, String(c)));
        }
        if (st.length) await db.batch(st);
        return json({ ok: true });
      }
      const person = await db.prepare('SELECT * FROM people WHERE id=?').bind(id).first();
      if (!person) return json({ error: 'not found' }, 404);
      const cats = (await db.prepare('SELECT category FROM person_categories WHERE person_id=?').bind(id).all()).results.map((r) => r.category);
      const apps = (await db.prepare('SELECT a.source,a.status,a.detail,e.name event FROM appearances a LEFT JOIN events e ON e.id=a.event_id WHERE a.person_id=?').bind(id).all()).results;
      const sameOrg = person.org ? (await db.prepare('SELECT id,name FROM people WHERE org=? COLLATE NOCASE AND id<>? AND deleted_at IS NULL LIMIT 30').bind(person.org, id).all()).results : [];
      return json({ ...person, cats, appearances: apps.map((a) => ({ ...a, detail: JSON.parse(a.detail || '{}') })), sameOrg });
    }
    if (p === '/api/graph') {
      const people = (await db.prepare(`SELECT p.id,p.name,p.org,(SELECT group_concat(category,'|') FROM person_categories c WHERE c.person_id=p.id) cats FROM people p WHERE p.deleted_at IS NULL`).all()).results;
      const links = (await db.prepare('SELECT DISTINCT person_id,event_id FROM appearances WHERE event_id IS NOT NULL').all()).results;
      const events = (await db.prepare('SELECT id,name FROM events').all()).results;
      return json({ people, links, events });
    }
    if (p === '/' || p === '/index.html') return html(APP_HTML);
    return new Response('Not found', { status: 404 });
  },
};

// "Find LinkedIn": one Exa search (category "linkedin profile"), on demand. Returns a candidate to confirm; nothing is
// saved to linkedin until Confirm (the candidate is kept so it isn't lost on reload). Users never see raw API errors.
async function findLinkedIn(env, db, id) {
  const p = await db.prepare('SELECT name,org,location FROM people WHERE id=?').bind(id).first();
  if (!p) return { error: 'Person not found.' };
  let key = '';
  try { key = env.EXA_API_KEY ? (typeof env.EXA_API_KEY === 'string' ? env.EXA_API_KEY : await env.EXA_API_KEY.get()) : ''; } catch { key = ''; }
  if (!key) return { error: 'Exa key not configured.' };
  const city = p.location || 'Hyderabad';
  const query = [p.name, p.org, city].filter(Boolean).join(' ');
  let d;
  try {
    const r = await fetch('https://api.exa.ai/search', { method: 'POST', headers: { 'x-api-key': key, 'content-type': 'application/json' },
      body: JSON.stringify({ query, category: 'linkedin profile', type: 'auto', numResults: 5, contents: { text: { maxCharacters: 3000 }, summary: { query: 'Current company, job title and city of this person' } } }) });
    if (r.status === 401 || r.status === 403) return { error: 'Exa key is invalid or expired.' };
    if (r.status === 429) return { error: 'Exa rate limit reached. Try again in a minute.' };
    if (!r.ok) return { error: 'LinkedIn search is unavailable right now. Try again later.' };
    d = await r.json();
  } catch { return { error: 'LinkedIn search is unavailable right now. Try again later.' }; }
  const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z ]/g, ' ').split(/\s+/).filter((w) => w.length > 1);
  const nameW = norm(p.name), orgW = norm(p.org), cityW = norm(city);
  const scored = (d.results || []).map((x) => {
    const url = String(x.url || '').match(/^https?:\/\/([a-z]+\.)?linkedin\.com\/in\/[^\s"'?#]+/i)?.[0] || '';
    const hay = ' ' + norm([x.title, x.summary, x.text, x.author, url.replace(/-/g, ' ')].join(' ')).join(' ') + ' ';
    const has = (w) => hay.includes(' ' + w + ' ');
    const nm = nameW.length ? nameW.filter((w) => has(w) || url.toLowerCase().includes(w)).length / nameW.length : 0;
    const orgHit = orgW.filter((w) => w.length > 2).some(has), cityHit = cityW.some(has) || (cityW.includes('bengaluru') && has('bangalore'));
    const c = nm * 60 + (orgHit ? 25 : 0) + (cityHit ? 15 : 0);
    const head = String(x.summary || x.title || '').replace(/\*\*/g, '').replace(/\s+/g, ' ').slice(0, 300);
    return { url, headline: head, conf: url ? Math.round(c) : 0, why: [nm === 1 ? 'name' : nm ? 'part of name' : '', orgHit ? 'organisation' : '', cityHit ? 'city' : ''].filter(Boolean) };
  }).filter((x) => x.url).sort((a, b) => b.conf - a.conf);
  const best = scored[0];
  const cand = best && best.conf >= 30
    ? { url: best.url, headline: best.headline, location: '', confidence: best.conf, reason: best.why.length ? 'Matches ' + best.why.join(', ') + '.' : 'Top Exa result for ' + query, at: new Date().toISOString() }
    : { url: '', confidence: 0, reason: 'No profile matched ' + query + '.', at: new Date().toISOString() };
  await db.prepare('UPDATE people SET li_candidate=? WHERE id=?').bind(JSON.stringify(cand), id).run();
  return cand;
}

// The Founding Co Toolkit (everyai-com/tfc-toolkit): issue / show / revoke a member's personal access code from their
// person page. The toolkit stores only a hash; the code is returned once here and never saved in this directory.
// Needs var TOOLKIT_URL and secret TOOLKIT_ADMIN_KEY (the toolkit's ADMIN_KEY); without them the button says so.
async function toolkit(env, db, id, method, revoke) {
  const base = String(env.TOOLKIT_URL || '').replace(/\/+$/, '');
  if (!base || !env.TOOLKIT_ADMIN_KEY) return { configured: false };
  const person = await db.prepare('SELECT id,name FROM people WHERE id=?').bind(id).first();
  if (!person) return { error: 'not found' };
  const dir = `tfc-person-${id}`;
  const call = async (path, init = {}) => {
    const r = await fetch(base + path, { ...init, headers: { authorization: `Bearer ${env.TOOLKIT_ADMIN_KEY}`, 'content-type': 'application/json' } });
    const d = await r.json().catch(() => ({}));
    return { ok: r.ok, status: r.status, d };
  };
  const current = async () => {
    const r = await call('/admin/members');
    if (!r.ok) throw new Error(`toolkit ${r.status}`);
    return (r.d.members || []).filter((x) => x.directory_id === dir && !x.revoked_at)[0] || null;
  };
  const pub = (x) => x && { id: x.id, created_at: x.created_at, last_used_at: x.last_used_at || null };
  try {
    if (method === 'GET') return { configured: true, connect_url: base + '/mcp', member: pub(await current()) };
    if (method !== 'POST') return { error: 'method not allowed' };
    if (revoke) {
      const cur = await current();
      if (!cur) return { configured: true, member: null };
      const r = await call(`/admin/members/${cur.id}/revoke`, { method: 'POST' });
      return r.ok ? { configured: true, member: null, revoked: cur.id } : { error: `toolkit ${r.status}` };
    }
    const r = await call('/admin/members', { method: 'POST', body: JSON.stringify({ label: person.name || `Person ${id}`, directory_id: dir }) });
    if (r.status === 409) return { error: 'This person already has a code. Revoke it first to issue a new one.' };
    if (!r.ok) return { error: `toolkit ${r.status}` };
    return { configured: true, connect_url: r.d.connect_url, code: r.d.code, member: { id: r.d.id, created_at: new Date().toISOString(), last_used_at: null } };
  } catch (e) {
    return { error: String(e.message || e) };
  }
}
