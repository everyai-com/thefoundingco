import QRCode from 'qrcode';
import { QUESTIONS, FIELDS, EMAIL } from './questions.js';
import { formPage, FONTS } from './form.js';

const TITLE = 'The Founding Co · D2C Founders Meetup';
const SOURCE = 'D2C Founders Meetup · 19 Dec 2026';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const html = (body, status = 200) => new Response(body, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });

const CSS = `
:root{--paper:#F6F1E7;--ink:#14140F;--teal:#102F3C;--line:#d9d1c0;--muted:#6b675c}
*{box-sizing:border-box}html,body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.45 Apfel,Arial,sans-serif}
.wrap{max-width:560px;margin:0 auto;padding:20px 16px 48px}
header .eyebrow{font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--teal);font-weight:600}
h1{font-family:Ortica,Georgia,serif;font-weight:300;font-size:28px;line-height:1.15;margin:6px 0 6px}
.sub{color:var(--muted);font-size:14px;margin:0 0 18px}
.card{background:#fffdf8;border:1px solid var(--line);border-radius:14px;padding:16px;margin:12px 0}
.q{font-weight:600;font-size:16px;margin:0 0 2px}.q .num{color:var(--teal);margin-right:6px}
.hint{color:var(--muted);font-size:13px;margin:0 0 6px}
.lbl{font-size:13px;color:var(--muted);margin:12px 0 6px;font-weight:500}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.chip input{position:absolute;opacity:0;pointer-events:none}
.chip span{display:inline-block;padding:9px 13px;border:1px solid var(--line);border-radius:999px;background:var(--paper);font-size:14px;cursor:pointer;user-select:none}
.chip input:checked+span{background:var(--teal);border-color:var(--teal);color:#F6F1E7}
.chip input:focus-visible+span{outline:2px solid var(--teal);outline-offset:2px}
input[type=text],input[type=tel],input[type=email],textarea{width:100%;padding:12px;border:1px solid var(--line);border-radius:10px;background:#fff;font:inherit;color:inherit}
textarea{min-height:84px}.other{margin-top:8px;display:none}.other.on{display:block}
.contact label{display:block;font-size:13px;color:var(--muted);margin:10px 0 4px}
.btn{display:block;width:100%;padding:15px;border:0;border-radius:12px;background:var(--teal);color:#F6F1E7;font:600 16px/1 inherit;font-family:inherit;margin-top:18px;cursor:pointer}
.host{background:#e8efe9;border:1px solid #c7d6cc;color:var(--teal);font-size:13px;padding:8px 12px;border-radius:10px}
.hide{display:none}.req{color:#a33}
`;

function page(title, body, extra = '') {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><meta name="theme-color" content="#102F3C"><style>${FONTS}${CSS}${extra}</style></head><body>${body}</body></html>`;
}

async function submit(req, env) {
  const fd = await req.formData();
  const email = String(fd.get('email') || '').trim();
  if (!EMAIL.test(email)) return new Response('Please enter a valid email address.', { status: 400 });
  const data = {};
  for (const f of FIELDS) {
    const vals = fd.getAll(f.id).map((v) => String(v).trim()).filter(Boolean);
    let v = f.type === 'multi' ? vals : (vals[0] || '');
    if (f.exclusive && vals.includes(f.exclusive)) v = [f.exclusive];
    const other = String(fd.get(f.id + '_other') || '').trim();
    if (other) v = Array.isArray(v) ? v.map((x) => (x === 'Other' ? 'Other: ' + other : x)) : (v === 'Other' ? 'Other: ' + other : v);
    data[f.id] = v;
  }
  if (data.content_by.includes('N/A')) {
    data.channels = [];
    data.content_spend = '';
  }
  const g = (k, n = 200) => String(fd.get(k) || '').trim().slice(0, n);
  const name = g('name');
  if (!name) return html(page(TITLE, '<div class="wrap"><h1>Please add your name.</h1><a href="javascript:history.back()">Back</a></div>'), 400);
  const now = new Date().toISOString(), cid = g('client_id', 80), phone = g('phone', 40), digits = phone.replace(/\D/g, '').slice(-10);
  // Same submission retried (client_id) or same founder again (phone): update their entry, no duplicate.
  let existing = cid ? await env.DB.prepare('SELECT id FROM responses WHERE client_id=? AND client_id<>\'\' LIMIT 1').bind(cid).first() : null;
  if (!existing && digits.length === 10) {
    const { results } = await env.DB.prepare('SELECT id, phone FROM responses ORDER BY id DESC').all();
    existing = results.find((r) => String(r.phone).replace(/\D/g, '').slice(-10) === digits) || null;
  }
  const vals = [g('filled_by'), name, phone, email.toLowerCase(), g('company'), JSON.stringify(data), cid];
  if (existing) await env.DB.prepare('UPDATE responses SET filled_by=?, name=?, phone=?, email=?, company=?, data=?, client_id=?, updated_at=? WHERE id=?').bind(...vals, now, existing.id).run();
  else await env.DB.prepare('INSERT INTO responses (filled_by, name, phone, email, company, data, client_id, created_at) VALUES (?,?,?,?,?,?,?,?)').bind(...vals, now).run();
  if ((req.headers.get('accept') || '').includes('json')) return Response.json({ ok: true });
  return Response.redirect(new URL(req.url).origin + '/', 303);
}

async function qrPage(origin) {
  const svg = await QRCode.toString(origin + '/', { type: 'svg', margin: 0, color: { dark: '#14140F', light: '#00000000' }, errorCorrectionLevel: 'M' });
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Scan to check in · The Founding Co</title><style>${FONTS}
@page{size:A4;margin:0}html,body{height:100%}
.sheet{width:210mm;min-height:297mm;margin:0 auto;padding:18mm 18mm 14mm;display:flex;flex-direction:column;align-items:center;text-align:center;background:var(--paper);position:relative;overflow:hidden}
.logo{height:9mm;margin-bottom:12mm}.eyebrow{font-size:4mm;letter-spacing:.18em;text-transform:uppercase;color:var(--teal);font-weight:500}
h1{font-family:Ortica,Georgia,serif;font-weight:300;font-size:21mm;line-height:1;margin:4mm 0 3mm;color:var(--teal)}.sub{font-size:6mm;margin:0 0 9mm}
.qr{width:112mm;padding:7mm;border:0.8mm solid var(--teal);border-radius:7mm;background:#FBF8F1}.qr svg{display:block;width:100%;height:auto}
.url{margin-top:6mm;font-size:5mm;color:var(--teal);font-weight:500}.ch{width:58mm;margin-top:auto;opacity:.95}
@media screen{body{background:#e9e3d6}.sheet{box-shadow:0 2px 30px rgba(0,0,0,.08);margin:16px auto}}
@media screen and (max-width:800px){.sheet{width:100%;min-height:auto;padding:28px 20px}}
@media print{body{background:var(--paper)}.sheet{margin:0}}
</style></head><body><div class="sheet"><img class="logo" src="/logo.svg" alt="The Founding Co"><div class="eyebrow">D2C Founders Meetup · 19 Dec 2026</div><h1>Scan to check in</h1><p class="sub">Point your phone camera here. About 90 seconds.</p><div class="qr">${svg}</div><div class="url">${esc(origin.replace(/^https?:\/\//, ''))}</div><img class="ch" src="/charminar.svg" alt="The Charminar"></div></body></html>`;
}

// ---------- admin ----------
function authed(req, env) {
  const h = req.headers.get('authorization') || '';
  if (!env.ADMIN_PASSWORD || !h.startsWith('Basic ')) return false;
  const [, pw] = atob(h.slice(6)).split(/:(.*)/s);
  return pw === env.ADMIN_PASSWORD;
}
const flat = (v) => (Array.isArray(v) ? v.join('; ') : v ?? '');
const csvCell = (v) => { const s = String(v ?? ''); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const csv = (rows) => rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
const csvResp = (body, name) => new Response('﻿' + body, { headers: { 'cache-control': 'no-store', 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="${name}"` } });

async function load(env) {
  const { results } = await env.DB.prepare('SELECT * FROM responses ORDER BY id DESC').all();
  return results.map((r) => ({ ...r, d: JSON.parse(r.data || '{}') }));
}
const catTag = (c) => String(c || '').replace(/^Other: /, '').trim();

function counts(rows) {
  const n = rows.length || 1, pct = (k) => Math.round((k / n) * 100) + '%';
  const tally = (id) => { const m = {}; rows.forEach((r) => [].concat(r.d[id] || []).forEach((v) => { m[v] = (m[v] || 0) + 1; })); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
  const has = (id, v) => rows.filter((r) => [].concat(r.d[id] || []).includes(v)).length;
  const raising = rows.filter((r) => /Raising now|next 6/.test(r.d.raising || '')).length;
  return { total: rows.length, raising: `${raising} (${pct(raising)})`, razorpay: pct(has('payments', 'Razorpay')), shopify: pct(rows.filter((r) => r.d.platform === 'Shopify').length),
    join: tally('join'), problems: tally('problems'), costs: tally('top_cost'), category: tally('category'), stage: tally('stage') };
}

function adminPage(rows, owner) {
  const c = counts(rows);
  const list = (t, arr) => `<div class="card"><p class="q">${t}</p>${arr.length ? arr.map(([k, v]) => `<div class="bar"><span>${esc(k)}</span><b>${v}</b></div>`).join('') : '<p class="hint">—</p>'}</div>`;
  const cols = ['created_at', 'filled_by', 'name', 'phone', 'email', 'company', ...FIELDS.map((f) => f.id)];
  const table = `<div class="tw"><table><thead><tr>${owner ? '<th></th>' : ''}${cols.map((k) => `<th>${esc(k)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${owner ? `<td><form method="post" action="/admin/delete" onsubmit="return confirm('Delete this response?')"><input type="hidden" name="id" value="${r.id}"><button title="Delete">×</button></form></td>` : ''}${cols.map((k) => `<td>${esc(k in r ? (k === 'created_at' ? new Date(r[k]).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) : r[k]) : flat(r.d[k]))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  return page('Admin · ' + TITLE, `<div class="wrap wide"><header><div class="eyebrow">${owner ? 'Admin' : 'Read only'} · live</div><h1>D2C Founders Meetup</h1>
<p class="sub"><a href="/admin/export.csv">Download all responses (CSV)</a> · <a href="/admin/people.csv">People of TFC import (CSV)</a> · <a href="/admin/export.json">JSON</a> · ${owner ? '<a href="/qr">QR page</a>' : '<a href="/cdn-cgi/access/logout">Sign out</a>'}</p></header>
<div class="big"><b>${c.total}</b><span>founders checked in</span><a href="/admin/count">Projector view ↗</a></div><div class="stats"><div class="stat"><b>${c.raising}</b><span>raising (now / 6 mo)</span></div><div class="stat"><b>${c.razorpay}</b><span>use Razorpay</span></div><div class="stat"><b>${c.shopify}</b><span>on Shopify</span></div></div>
<div class="grid">${list('Top bottlenecks right now', c.problems)}${list('Biggest monthly cost', c.costs)}${list('Join association?', c.join)}${list('Category', c.category)}${list('Annual revenue', c.stage)}</div>
${table}</div><script>setTimeout(()=>location.reload(),30000)</script>`,
  `.wide{max-width:1200px}.big{background:var(--teal);color:var(--paper);border-radius:18px;padding:22px 26px;margin:0 0 12px;display:flex;align-items:baseline;gap:16px;flex-wrap:wrap}.big b{font-family:Ortica,Georgia,serif;font-weight:300;font-size:88px;line-height:1}.big span{font-size:22px}.big a{margin-left:auto;color:var(--paper);font-size:14px}.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px}.stat{background:var(--teal);color:var(--paper);border-radius:12px;padding:14px}.stat b{display:block;font-size:24px}.stat span{font-size:12px;opacity:.8}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:0 12px}.bar{display:flex;justify-content:space-between;font-size:14px;padding:3px 0;border-bottom:1px dotted var(--line)}
.tw{overflow:auto;border:1px solid var(--line);border-radius:12px;background:#fffdf8;margin-top:12px}table{border-collapse:collapse;font-size:12px}th,td{padding:6px 8px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top;white-space:pre-wrap;min-width:120px;overflow-wrap:anywhere}th{position:sticky;top:0;background:#efe8d9}td button{border:0;background:none;color:#a33;cursor:pointer;font-size:16px}a{color:var(--teal)}`);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), p = url.pathname;
    if (p === '/' && req.method === 'GET') return html(formPage((url.searchParams.get('host') || '').slice(0, 60)));
    if (p === '/submit' && req.method === 'POST') return submit(req, env);
    if (p === '/qr') return html(await qrPage(url.origin));
    if (p.startsWith('/admin')) {
      if (!authed(req, env)) return new Response('Password required', { status: 401, headers: { 'www-authenticate': 'Basic realm="TFC D2C admin"' } });
      if (p === '/admin/delete' && req.method === 'POST') {
        const id = Number((await req.formData()).get('id'));
        await env.DB.prepare('DELETE FROM responses WHERE id=?').bind(id).run();
        return Response.redirect(url.origin + '/admin', 303);
      }
      return dashboard(p, env, true);
    }
    return new Response('Not found', { status: 404 });
  },
};

export async function dashboard(p, env, owner) {
  const rows = await load(env);
  if (p === '/admin') return html(adminPage(rows, owner));
  if (p === '/admin/count') return html(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${rows.length} checked in</title><style>${FONTS}body{background:var(--teal);color:var(--paper);height:100vh;margin:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}b{font-family:Ortica,Georgia,serif;font-weight:300;font-size:38vh;line-height:1}p{font-size:5vh;margin:2vh 0 0}small{font-size:2.4vh;opacity:.75;letter-spacing:.14em;text-transform:uppercase}</style></head><body><small>The Founding Co · D2C Founders Meetup</small><b>${rows.length}</b><p>founders checked in</p><script>setTimeout(()=>location.reload(),10000)</script></body></html>`);
  if (p === '/admin/export.csv' || p === '/admin/export.json') {
    if (p.endsWith('.json')) return Response.json(rows.map(({ d, data, ...r }) => ({ ...r, ...d })), { headers: { "cache-control": "no-store" } });
    const ids = FIELDS.map((f) => f.id);
    return csvResp(csv([['id', 'created_at', 'filled_by', 'name', 'phone', 'email', 'company', ...ids], ...rows.map((r) => [r.id, r.created_at, r.filled_by, r.name, r.phone, r.email, r.company, ...ids.map((k) => flat(r.d[k]))])]), 'd2c-meetup-responses.csv');
  }
  if (p === '/admin/people.csv') {
    // Shape for People of TFC: one row per founder, source + category tag.
    return csvResp(csv([['name', 'email', 'phone', 'organisation', 'role', 'source', 'tags', 'notes'], ...rows.map((r) => [r.name, r.email, r.phone, r.company, 'Founder',
      SOURCE, ['D2C', catTag(r.d.category), r.d.stage].filter(Boolean).join(', '), [r.d.raising && 'Raising: ' + r.d.raising, r.d.join && 'Association: ' + r.d.join, r.d.notes].filter(Boolean).join(' · ')])]), 'people-of-tfc-d2c-meetup.csv');
  }
  return new Response('Not found', { status: 404 });
}
