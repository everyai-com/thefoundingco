import QRCode from 'qrcode';
import { QUESTIONS, FIELDS } from './questions.js';

const TITLE = 'The Founding Co · D2C Founders Meetup';
const SOURCE = 'D2C Founders Meetup · 19 Dec 2026';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const html = (body, status = 200) => new Response(body, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });

const CSS = `
:root{--paper:#F6F1E7;--ink:#14140F;--teal:#102F3C;--line:#d9d1c0;--muted:#6b675c}
*{box-sizing:border-box}html,body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Inter,sans-serif}
.wrap{max-width:560px;margin:0 auto;padding:20px 16px 48px}
header .eyebrow{font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--teal);font-weight:600}
h1{font-family:Georgia,"Times New Roman",serif;font-weight:400;font-size:28px;line-height:1.15;margin:6px 0 6px}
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
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><meta name="theme-color" content="#102F3C"><style>${CSS}${extra}</style></head><body>${body}</body></html>`;
}

function fieldHtml(f) {
  const show = f.showIf ? ` data-showif="${esc(f.showIf[0])}" data-vals="${esc(f.showIf[1].join('|'))}"` : '';
  let h = `<div class="field${f.showIf ? ' hide' : ''}"${show}>`;
  if (f.label) h += `<div class="lbl">${esc(f.label)}</div>`;
  if (f.type === 'single' || f.type === 'multi') {
    const t = f.type === 'single' ? 'radio' : 'checkbox';
    const opts = f.other ? [...f.options, 'Other'] : f.options;
    h += `<div class="chips"${f.max ? ` data-max="${f.max}"` : ''}>` + opts.map((o) => `<label class="chip"><input type="${t}" name="${f.id}" value="${esc(o)}"><span>${esc(o)}</span></label>`).join('') + '</div>';
    if (f.other) h += `<input class="other" type="text" name="${f.id}_other" placeholder="Other…" data-for="${f.id}">`;
  } else if (f.type === 'textarea') h += `<textarea name="${f.id}" placeholder="${esc(f.placeholder || '')}"></textarea>`;
  else h += `<input type="text" inputmode="text" name="${f.id}" placeholder="${esc(f.placeholder || '')}">`;
  return h + '</div>';
}

function formPage(host) {
  const qs = QUESTIONS.map((q) => `<section class="card"><p class="q"><span class="num">${q.n}</span>${esc(q.title)}</p>${q.hint ? `<p class="hint">${esc(q.hint)}</p>` : ''}${q.fields.map(fieldHtml).join('')}</section>`).join('');
  return page(TITLE, `<div class="wrap"><header><div class="eyebrow">The Founding Co · Hyderabad</div><h1>D2C Founders Meetup</h1><p class="sub">19 Dec 2026 · Check in and tell us about your brand. About 2 minutes, mostly taps.</p></header>
${host ? `<div class="host">Filled in by TFC host: <b>${esc(host)}</b></div>` : ''}
<form method="post" action="/submit">
<input type="hidden" name="filled_by" value="${esc(host)}">
<section class="card contact"><p class="q">Check in</p>
<label>Full name <span class="req">*</span></label><input type="text" name="name" required autocomplete="name">
<label>Phone <span class="req">*</span></label><input type="tel" name="phone" required autocomplete="tel" inputmode="tel">
<label>Email</label><input type="email" name="email" autocomplete="email">
<label>Company / brand <span class="req">*</span></label><input type="text" name="company" required autocomplete="organization">
</section>${qs}
<button class="btn" type="submit">Submit &amp; check in</button></form></div>
<script>
const f=document.querySelector('form');
function sync(){
 document.querySelectorAll('.other').forEach(o=>{const on=[...f.querySelectorAll('input[name="'+o.dataset.for+'"]')].some(i=>i.checked&&i.value==='Other');o.classList.toggle('on',on)});
 document.querySelectorAll('[data-showif]').forEach(d=>{const v=(f.querySelector('input[name="'+d.dataset.showif+'"]:checked')||{}).value;d.classList.toggle('hide',!d.dataset.vals.split('|').includes(v))});
}
f.addEventListener('change',e=>{const c=e.target.closest('[data-max]');if(c&&e.target.checked&&c.querySelectorAll('input:checked').length>+c.dataset.max)e.target.checked=false;sync()});
f.addEventListener('submit',()=>{f.querySelector('button').disabled=true;f.querySelector('button').textContent='Saving…'});
</script>`);
}

function thanks(name, host) {
  return page('Thank you · ' + TITLE, `<div class="wrap"><header><div class="eyebrow">The Founding Co · D2C Founders Meetup</div><h1>Thank you${name ? ', ' + esc(name.split(' ')[0]) : ''}.</h1><p class="sub">You're checked in. We'll share what we learn and the D2C association deals with everyone here.</p></header>
<a class="btn" style="text-align:center;text-decoration:none" href="/${host ? '?host=' + encodeURIComponent(host) : ''}">${host ? 'Check in the next founder' : 'Back'}</a></div>`);
}

async function submit(req, env) {
  const fd = await req.formData();
  const data = {};
  for (const f of FIELDS) {
    const vals = fd.getAll(f.id).map((v) => String(v).trim()).filter(Boolean);
    let v = f.type === 'multi' ? vals.slice(0, f.max || 99) : (vals[0] || '');
    const other = String(fd.get(f.id + '_other') || '').trim();
    if (other) v = Array.isArray(v) ? v.map((x) => (x === 'Other' ? 'Other: ' + other : x)) : (v === 'Other' ? 'Other: ' + other : v);
    data[f.id] = v;
  }
  const g = (k, n = 200) => String(fd.get(k) || '').trim().slice(0, n);
  const name = g('name');
  if (!name) return html(page(TITLE, '<div class="wrap"><h1>Please add your name.</h1><a href="javascript:history.back()">Back</a></div>'), 400);
  await env.DB.prepare('INSERT INTO responses (created_at, filled_by, name, phone, email, company, data) VALUES (?,?,?,?,?,?,?)')
    .bind(new Date().toISOString(), g('filled_by'), name, g('phone', 40), g('email').toLowerCase(), g('company'), JSON.stringify(data)).run();
  return html(thanks(name, g('filled_by')));
}

async function qrPage(origin) {
  const svg = await QRCode.toString(origin + '/', { type: 'svg', margin: 1, color: { dark: '#14140F', light: '#F6F1E7' }, errorCorrectionLevel: 'M' });
  return page('QR · ' + TITLE, `<div class="qrp"><div class="eyebrow">The Founding Co · Hyderabad</div><h1>D2C Founders Meetup</h1><p class="sub">Scan to check in · 19 Dec 2026</p><div class="qr">${svg}</div><p class="url">${esc(origin.replace(/^https?:\/\//, ''))}</p></div>`,
    `.qrp{text-align:center;padding:40px 20px}.qrp .eyebrow{font-size:14px;letter-spacing:.14em;text-transform:uppercase;color:var(--teal);font-weight:600}.qrp h1{font-size:44px}.qrp .sub{font-size:20px}.qr{width:min(80vw,520px);margin:24px auto;padding:16px;border:3px solid var(--teal);border-radius:20px}.qr svg{display:block;width:100%;height:auto}.url{font-size:18px;color:var(--teal);font-weight:600}@media print{.qrp{padding-top:60px}}`);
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
const csvResp = (body, name) => new Response('﻿' + body, { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="${name}"` } });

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

function adminPage(rows) {
  const c = counts(rows);
  const list = (t, arr) => `<div class="card"><p class="q">${t}</p>${arr.length ? arr.map(([k, v]) => `<div class="bar"><span>${esc(k)}</span><b>${v}</b></div>`).join('') : '<p class="hint">—</p>'}</div>`;
  const cols = ['created_at', 'filled_by', 'name', 'phone', 'email', 'company', ...FIELDS.map((f) => f.id)];
  const table = `<div class="tw"><table><thead><tr><th></th>${cols.map((k) => `<th>${esc(k)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr><td><form method="post" action="/admin/delete" onsubmit="return confirm('Delete ${esc(r.name).replace(/'/g, '')}?')"><input type="hidden" name="id" value="${r.id}"><button title="Delete">×</button></form></td>${cols.map((k) => `<td>${esc(k in r ? (k === 'created_at' ? new Date(r[k]).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) : r[k]) : flat(r.d[k]))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  return page('Admin · ' + TITLE, `<div class="wrap wide"><header><div class="eyebrow">Admin · live</div><h1>D2C Founders Meetup</h1>
<p class="sub"><a href="/admin/export.csv">Download all responses (CSV)</a> · <a href="/admin/people.csv">People of TFC import (CSV)</a> · <a href="/qr">QR page</a></p></header>
<div class="stats"><div class="stat"><b>${c.total}</b><span>checked in</span></div><div class="stat"><b>${c.raising}</b><span>raising (now / 6 mo)</span></div><div class="stat"><b>${c.razorpay}</b><span>use Razorpay</span></div><div class="stat"><b>${c.shopify}</b><span>on Shopify</span></div></div>
<div class="grid">${list('Top problems', c.problems)}${list('Biggest monthly cost', c.costs)}${list('Join association?', c.join)}${list('Category', c.category)}${list('Stage', c.stage)}</div>
${table}</div><script>setTimeout(()=>location.reload(),30000)</script>`,
  `.wide{max-width:1200px}.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px}.stat{background:var(--teal);color:var(--paper);border-radius:12px;padding:14px}.stat b{display:block;font-size:24px}.stat span{font-size:12px;opacity:.8}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:0 12px}.bar{display:flex;justify-content:space-between;font-size:14px;padding:3px 0;border-bottom:1px dotted var(--line)}
.tw{overflow:auto;border:1px solid var(--line);border-radius:12px;background:#fffdf8;margin-top:12px}table{border-collapse:collapse;font-size:12px}th,td{padding:6px 8px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top;white-space:nowrap;max-width:260px;overflow:hidden;text-overflow:ellipsis}th{position:sticky;top:0;background:#efe8d9}td button{border:0;background:none;color:#a33;cursor:pointer;font-size:16px}a{color:var(--teal)}`);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), p = url.pathname;
    if (p === '/' && req.method === 'GET') return html(formPage((url.searchParams.get('host') || '').slice(0, 60)));
    if (p === '/submit' && req.method === 'POST') return submit(req, env);
    if (p === '/qr') return html(await qrPage(url.origin));
    if (p.startsWith('/admin')) {
      if (!authed(req, env)) return new Response('Password required', { status: 401, headers: { 'www-authenticate': 'Basic realm="TFC D2C admin"' } });
      const rows = await load(env);
      if (p === '/admin') return html(adminPage(rows));
      if (p === '/admin/delete' && req.method === 'POST') {
        const id = Number((await req.formData()).get('id'));
        await env.DB.prepare('DELETE FROM responses WHERE id=?').bind(id).run();
        return Response.redirect(url.origin + '/admin', 303);
      }
      if (p === '/admin/export.csv' || p === '/admin/export.json') {
        if (p.endsWith('.json')) return Response.json(rows.map(({ d, data, ...r }) => ({ ...r, ...d })));
        const ids = FIELDS.map((f) => f.id);
        return csvResp(csv([['id', 'created_at', 'filled_by', 'name', 'phone', 'email', 'company', ...ids], ...rows.map((r) => [r.id, r.created_at, r.filled_by, r.name, r.phone, r.email, r.company, ...ids.map((k) => flat(r.d[k]))])]), 'd2c-meetup-responses.csv');
      }
      if (p === '/admin/people.csv') {
        // Shape for People of TFC: one row per founder, source + category tag.
        return csvResp(csv([['name', 'email', 'phone', 'organisation', 'role', 'source', 'tags', 'notes'], ...rows.map((r) => [r.name, r.email, r.phone, r.company, 'Founder',
          SOURCE, ['D2C', catTag(r.d.category), r.d.stage].filter(Boolean).join(', '), [r.d.raising && 'Raising: ' + r.d.raising, r.d.join && 'Association: ' + r.d.join, r.d.notes].filter(Boolean).join(' · ')])]), 'people-of-tfc-d2c-meetup.csv');
      }
    }
    return new Response('Not found', { status: 404 });
  },
};
