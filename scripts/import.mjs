// Reads the raw CSVs in data/ (never committed) and writes data/seed.sql.
// Usage: node scripts/import.mjs [dataDir]
import fs from 'node:fs';
import path from 'node:path';

const dir = process.argv[2] || 'data';
const files = fs.readdirSync(dir);
const find = (prefix) => {
  const f = files.find((x) => x.startsWith(prefix) && x.endsWith('.csv'));
  if (!f) { console.warn('missing source:', prefix); return []; }
  return parseCsv(fs.readFileSync(path.join(dir, f), 'utf8').replace(/^﻿/, ''));
};

function parseCsv(text) {
  const rows = []; let row = []; let cell = ''; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const header = rows.shift().map((h) => h.trim());
  return rows.filter((r) => r.some((x) => x.trim())).map((r) => {
    const o = {}; header.forEach((h, i) => { if (h) o[h] = (r[i] || '').trim(); }); o._raw = r; return o;
  });
}

const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();
const normEmail = (e) => { e = clean(e).toLowerCase(); return /@/.test(e) ? e : ''; };
const normPhone = (p) => { const d = (p || '').replace(/\D/g, ''); return d.length >= 10 ? d.slice(-10) : ''; };
const normName = (n) => clean(n).toLowerCase().replace(/^(mr|mrs|ms|dr|ca)\.?\s+/, '').replace(/[^a-z ]/g, '');
const nullish = (s) => (/^(n\/?a|na|none|no|-|n\/w)$/i.test(clean(s)) ? '' : clean(s));
const titleCase = (s) => clean(s).replace(/\b\w/g, (c) => c.toUpperCase());

// ---- records -----------------------------------------------------------
const recs = []; // {name,email,phone,org,linkedin,location,cats:[],source,event,status,detail}
const add = (r) => { if (clean(r.name) || normEmail(r.email)) recs.push(r); };

const EVENTS = {
  launch: { name: 'TFC Launch (invite-only)', date: '' },
  angels: { name: 'Angels Meet-up @ TFC', date: '2026-11' },
  bits: { name: 'BITSians in Startups (HYD)', date: '2026-11' },
};

// TFC invites (Sheet1): invited guests from partner orgs
for (const r of find('[main] TFC Invites with Contact Numbers - Sheet1')) {
  const status = clean(r._raw[4] || '') || clean(r._raw[6] || '');
  add({ name: r.Name, phone: r.Mobile, org: r.Organisation, cats: ['Partners/Orgs'],
    source: 'TFC Invites', event: 'launch', status: status || 'invited', detail: { POC: r.POC, Status: r.Status, Note: clean(r._raw[6]) } });
}
// TFC attended list
for (const r of find('[main] TFC Invites with Contact Numbers - Atteneded List')) {
  add({ name: r.Name, org: r.Organisation, cats: ['Partners/Orgs', 'Event attendees'],
    source: 'Attended', event: 'launch', status: 'attended', detail: { POC: r.POC, Attendance: r.Attendenance } });
}
// Residency applications (+ cofounders)
for (const r of find('TheResidency_HYD_Cohort#2')) {
  const org = nullish(r['entity list']).split(/[,(]/)[0] || '';
  const name = `${r['first name']} ${r['last name']}`;
  add({ name, email: r.email, org, linkedin: nullish(r.linkedin), location: clean(r['where do you live currently?']),
    cats: ['Residency applicants', 'Founders'], source: 'Residency Cohort 2', status: r.status,
    detail: { Pitch: r.pitch, Details: r.details, 'How far': r['how far'], Accomplishments: r.accomplishments,
      'Project link': r['project link'], Users: r['user count'], Fundraising: r['is fundraising'], 'Has revenue': r['has revenue'],
      Vision: r["what's the ultimate vision you"] || '', Submitted: r.submitted, 'How heard': r['how heard'] } });
  for (const k of ['1', '2']) {
    const cn = `${r[`cofounder ${k} first name`] || ''} ${r[`cofounder ${k} last name`] || ''}`;
    if (clean(cn) || normEmail(r[`cofounder ${k} email`])) add({ name: titleCase(cn), email: r[`cofounder ${k} email`], org,
      cats: ['Residency applicants', 'Founders'], source: 'Residency Cohort 2', status: `co-founder of ${clean(name)}`,
      detail: { Accomplishments: r[`cofounder ${k} accomplishments`], 'Co-founder of': clean(name) } });
  }
}
// Luma events
for (const [prefix, ev, baseCats, srcName] of [['Angels Meet-up @ TFC', 'angels', ['Angels/Investors'], 'Angels Meet-up'], ['BITSians in Startups', 'bits', ['BITSians'], 'BITSians in Startups']]) {
  for (const r of find(prefix)) {
    const cats = [...baseCats];
    const ident = r['How do you identify yourself ?'] || '';
    if (/founder/i.test(ident) && !/wannabe/i.test(ident)) cats.push('Founders');
    if (/angel|investor|vc/i.test(ident)) cats.push('Angels/Investors');
    const st = r.checked_in_at ? 'checked in' : r.approval_status;
    if (/approved|checked/.test(st)) cats.push('Event attendees');
    add({ name: r.name, email: r.email, phone: r.phone_number, linkedin: nullish(r['What is your LinkedIn profile?']), cats,
      source: srcName, event: ev, status: st,
      detail: { 'BITS ID': nullish(r['Whats your BITS ID ?']), Identifies: ident, X: nullish(r['What is your X (Twitter) handle?']),
        Instagram: nullish(r['What is your Instagram username?']), Registered: (r.created_at || '').slice(0, 10) } });
  }
}
// Social Media Circle: two side-by-side lists (name, x id, followers, who'll nudge)
for (const r of find('TFC Social Media Circle')) {
  for (const o of [0, 5]) {
    const x = r._raw; const name = clean(x[o]);
    if (!name || name === '-' || /^\d+\s/.test(name)) continue;
    const handle = clean(x[o + 1]).replace(/^@$/, '');
    add({ name: titleCase(name), cats: [], source: 'Social Media Circle', status: 'can push on X',
      detail: { X: handle, Followers: clean(x[o + 2]), "Who'll nudge": nullish(x[o + 3]) } });
  }
}
// MSR contacts: founders presented to MSR (Demo Day)
for (const r of find('MSR Contacts for TFC Founders')) {
  const contact = r['Email/Phone Number'] || '';
  const email = (contact.match(/[\w.+-]+@[\w.-]+\.\w+/) || [''])[0];
  const phone = contact.split('|').map((x) => x.trim()).find((x) => normPhone(x) && !/@/.test(x)) || '';
  const links = (r['Website/ One Pager Link'] || '').split('|').map(clean);
  add({ name: titleCase(r['Founder Name']), email, phone, org: clean(r['Name of Startup']), cats: ['Founders'], source: 'MSR Contacts', status: 'demo day founder',
    detail: { Sector: r['Sector of Startup'], 'One-liner': r['Startup one liner'], Website: links[0], 'One pager': links[1], 'Demo Day comments': r['Comments during Demo Day'], Remarks: r['Comments/Remarks'] } });
}
// Angel meet-up invite list
for (const r of find('Angel Meet-up Invites')) {
  const att = /^y/i.test(r.Attended);
  add({ name: r.Name, phone: r.Contact, email: /@/.test(r.Contact) ? r.Contact : '', org: r.Org, cats: ['Angels/Investors'].concat(att ? ['Event attendees'] : []),
    source: 'Angel Meet-up Invites', event: 'angels', status: att ? 'invited · attended' : 'invited', detail: { 'Investor type': r['Investor Type'], POC: r.POC, Attended: r.Attended } });
}
// Waitlist
for (const r of find('waitlist-july12-signups')) {
  add({ name: r['name (read from email)'], email: r.email, org: nullish(r.company), cats: ['Waitlist'], source: 'Waitlist Jul 12',
    status: 'signed up', detail: { Website: r.website, 'Gets customers via': r['how they get customers today'], 'Signed up': r['signed up'] } });
}

// ---- dedupe (union-find on email / phone / name) ------------------------
const parent = recs.map((_, i) => i);
const root = (i) => (parent[i] === i ? i : (parent[i] = root(parent[i])));
const seen = new Map();
recs.forEach((r, i) => {
  const n = normName(r.name);
  const keys = [normEmail(r.email) && 'e:' + normEmail(r.email), normPhone(r.phone) && 'p:' + normPhone(r.phone),
    n.includes(' ') && n.length > 5 && 'n:' + n, n && !n.includes(' ') && clean(r.org) && 'no:' + n + '|' + clean(r.org).toLowerCase()].filter(Boolean);
  for (const k of keys) { if (seen.has(k)) parent[root(i)] = root(seen.get(k)); else seen.set(k, i); }
});
const groups = new Map();
recs.forEach((r, i) => { const g = root(i); if (!groups.has(g)) groups.set(g, []); groups.get(g).push(r); });

const q = (v) => (v === null || v === undefined || v === '' ? 'NULL' : `'${String(v).replace(/'/g, "''")}'`);
const pick = (rs, f) => rs.map((r) => clean(r[f])).find(Boolean) || '';
// Everything people edit in the app survives re-imports by identity (email/phone/name), since ids are
// reassigned: notes, tags, custom column values, LinkedIn candidate, roles, and (for edited rows) the core fields.
// People added by hand (manual=1, ids >= 1000000) are never touched.
const KEEP = "p.deleted_at, p.notes, p.tags, p.extra, p.li_candidate, p.edited, p.name, p.email, p.phone, p.org, p.linkedin, p.location, (SELECT group_concat(category,'|') FROM person_categories c WHERE c.person_id=p.id) cats";
const out = ['DROP TABLE IF EXISTS keep_notes;',
  `CREATE TABLE keep_notes AS SELECT i.kind, i.value, ${KEEP} FROM person_identifiers i JOIN people p ON p.id = i.person_id WHERE p.manual = 0;`,
  'DELETE FROM appearances WHERE person_id < 1000000;', 'DELETE FROM person_categories WHERE person_id < 1000000;', 'DELETE FROM events;',
  'DELETE FROM person_identifiers WHERE person_id < 1000000;', 'DELETE FROM people WHERE manual = 0;'];
Object.entries(EVENTS).forEach(([k, e], i) => { e.id = i + 1; out.push(`INSERT INTO events (id,name,date) VALUES (${e.id},${q(e.name)},${q(e.date)});`); });
let pid = 0; const counts = {};
for (const rs of groups.values()) {
  pid++;
  const name = rs.map((r) => clean(r.name)).sort((a, b) => b.length - a.length)[0] || pick(rs, 'email');
  const phone = rs.map((r) => r.phone).find(normPhone);
  out.push(`INSERT INTO people (id,name,email,phone,org,linkedin,location) VALUES (${pid},${q(name)},${q(rs.map((r) => normEmail(r.email)).find(Boolean))},${q(phone ? '+91 ' + normPhone(phone) : '')},${q(pick(rs, 'org'))},${q(pick(rs, 'linkedin'))},${q(pick(rs, 'location'))});`);
  const ids = new Set();
  for (const r of rs) { if (normEmail(r.email)) ids.add('email|' + normEmail(r.email)); if (normPhone(r.phone)) ids.add('phone|' + normPhone(r.phone)); if (normName(r.name)) ids.add('name|' + normName(r.name)); }
  for (const k of ids) { const [kind, v] = k.split('|'); out.push(`INSERT OR IGNORE INTO person_identifiers VALUES (${pid},${q(kind)},${q(v)});`); }
  for (const c of new Set(rs.flatMap((r) => r.cats))) { out.push(`INSERT OR IGNORE INTO person_categories VALUES (${pid},COALESCE((SELECT new FROM role_alias WHERE old=${q(c)}),${q(c)}));`); counts[c] = (counts[c] || 0) + 1; }
  for (const r of rs) {
    const d = Object.fromEntries(Object.entries(r.detail || {}).filter(([, v]) => clean(v)));
    out.push(`INSERT INTO appearances (person_id,source,event_id,status,detail) VALUES (${pid},${q(r.source)},${r.event ? EVENTS[r.event].id : 'NULL'},${q(r.status)},${q(JSON.stringify(d))});`);
  }
}
const kn = (f) => `(SELECT k.${f} FROM keep_notes k JOIN person_identifiers i ON i.kind = k.kind AND i.value = k.value WHERE i.person_id = people.id ORDER BY CASE k.kind WHEN 'email' THEN 0 WHEN 'phone' THEN 1 ELSE 2 END LIMIT 1)`;
const sets = ['notes', 'tags', 'extra', 'li_candidate'].map((f) => `${f} = COALESCE(${kn(f)}, ${f})`)
  .concat(['name', 'email', 'phone', 'org', 'linkedin', 'location'].map((f) => `${f} = CASE WHEN ${kn('edited')} = 1 THEN ${kn(f)} ELSE ${f} END`));
out.push(`UPDATE people SET ${sets.join(', ')}, edited = COALESCE(${kn('edited')}, 0);`,
  // roles: assignments made in the app (or renamed roles) come back
  `INSERT OR IGNORE INTO person_categories SELECT p.id, j.value FROM people p, keep_notes k JOIN person_identifiers i ON i.kind = k.kind AND i.value = k.value AND i.person_id = p.id, json_each('["' || replace(replace(COALESCE(k.cats,''),'"',''),'|','","') || '"]') j WHERE j.value <> '' AND p.manual = 0;`,
  // soft-deleted people stay in Trash; people deleted permanently are dropped again
  `UPDATE people SET deleted_at = (SELECT MAX(k.deleted_at) FROM keep_notes k JOIN person_identifiers i ON i.kind = k.kind AND i.value = k.value WHERE i.person_id = people.id) WHERE manual = 0;`,
  'CREATE TABLE IF NOT EXISTS deleted_identities (kind TEXT NOT NULL, value TEXT NOT NULL, at TEXT, PRIMARY KEY (kind, value));',
  'DROP TABLE IF EXISTS purge_ids;',
  "CREATE TABLE purge_ids AS SELECT DISTINCT i.person_id id FROM person_identifiers i JOIN deleted_identities d ON d.kind = i.kind AND d.value = i.value WHERE i.person_id < 1000000;",
  ...['appearances', 'person_categories', 'person_identifiers'].map((t) => `DELETE FROM ${t} WHERE person_id IN (SELECT id FROM purge_ids);`),
  'DELETE FROM people WHERE id IN (SELECT id FROM purge_ids);', 'DROP TABLE purge_ids;',
  'DROP TABLE keep_notes;');
fs.writeFileSync(path.join(dir, 'seed.sql'), out.join('\n') + '\n');
console.log(`records ${recs.length} -> people ${pid}`);
const sc = {}; recs.forEach((r) => { sc[r.source] = (sc[r.source] || 0) + 1; }); console.log(counts); console.log('rows per sheet', sc);
