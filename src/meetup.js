import { QUESTIONS, EMAIL } from '../apps/d2c-meetup/src/questions.js';

const labels = Object.fromEntries(QUESTIONS.flatMap(q =>
  q.fields.map(f => [f.id, f.label || q.title])));
const email = value => String(value || '').trim().toLowerCase();
function phone(value) {
  const digits = String(value || '').replace(/\D/g, '').slice(-10);
  return digits.length === 10 ? digits : '';
}

export async function meetup({ DB, MEETUP }, sync = false) {
  const { results } = await MEETUP.prepare(
    'SELECT id,name,email,phone,company,filled_by,created_at,updated_at,data FROM responses ORDER BY id'
  ).all();
  const [people, aliases, deleted, imports] = (await DB.batch([
    'SELECT id,email,phone,deleted_at FROM people',
    "SELECT person_id,kind,value FROM person_identifiers WHERE kind!='name'",
    "SELECT kind,value FROM deleted_identities WHERE kind!='name'",
    'SELECT * FROM meetup_imports'
  ].map(sql => DB.prepare(sql)))).map(r => r.results);

  const history = new Map(imports.map(r => [r.response_id, r]));
  const contacts = new Map(people.map(p => [p.id, p]));
  const owners = new Map();
  function claim(key, id) {
    if (!key) return;
    owners.set(key, owners.has(key) && owners.get(key) !== id ? null : id);
  }
  function index(p) {
    claim(email(p.email), p.id);
    claim(phone(p.phone), p.id);
  }
  people.forEach(index);
  for (const a of [...aliases, ...deleted])
    claim(a.kind === 'phone' ? phone(a.value) : email(a.value), a.person_id || null);

  // Do not let submission order choose a winner for shared contact details.
  const pairs = new Map();
  function pair(key, other) {
    if (!owners.has(key) && pairs.has(key) && pairs.get(key) !== other) claim(key, null);
    pairs.set(key, other);
  }
  for (const row of results) {
    const e = email(row.email), t = phone(row.phone);
    if (EMAIL.test(e) && t) {
      pair(e,t);
      pair(t,e);
    }
  }

  let next = people.reduce((n,p) => Math.max(n,p.id), 1000000);
  const rows = [];
  let writes = [];
  for (const { data, ...r } of results) {
    const e = email(r.email), t = phone(r.phone), prior = history.get(r.id);
    const ids = new Set([e,t].filter(k => k && owners.has(k)).map(k => owners.get(k)));
    let person = contacts.get([...ids][0]);
    // Never follow a changed submission to a different identity or revive a deletion.
    const conflict = !EMAIL.test(e) || ids.size > 1 ||
      (prior && (prior.email !== e || prior.phone !== t || !ids.size)) ||
      (ids.size && (!person || person.deleted_at ||
        (person.email && email(person.email) !== e) ||
        (t && person.phone && phone(person.phone) !== t)));
    if (conflict) person = null;
    else if (sync && !prior) {
      // A concurrent run loses the unique response claim and rolls back its batch.
      writes.push(DB.prepare('INSERT INTO meetup_imports VALUES (?,?,?)').bind(r.id,e,t));
      if (!person) {
        person = { id: ++next, email:e, phone:t };
        contacts.set(person.id, person);
        index(person);
        writes.push(DB.prepare(
          'INSERT INTO people(id,name,email,phone,org,manual,edited) VALUES (?,?,?,?,?,1,1)'
        ).bind(person.id,r.name,e,r.phone,r.company));
        for (const [kind,value] of [['email',e],['phone',t]]) {
          if (value) writes.push(DB.prepare('INSERT INTO person_identifiers(person_id,kind,value) VALUES (?,?,?)')
            .bind(person.id,kind,value));
        }
      }
      if (writes.length >= 80) {
        await DB.batch(writes);
        writes = [];
      }
    }
    if (!sync) rows.push({ ...r, person:person?.id, review:!!conflict, answers:JSON.parse(data) });
  }
  if (writes.length) await DB.batch(writes);
  return { rows:rows.reverse(), labels };
}
