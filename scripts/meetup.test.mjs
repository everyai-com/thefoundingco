import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { meetup } from '../src/meetup.js';

function database(dir) {
  const db = new DatabaseSync(':memory:');
  for (const f of readdirSync(dir).sort()) db.exec(readFileSync(dir+'/'+f,'utf8'));
  return {
    db,
    prepare(sql) {
      const stmt = db.prepare(sql);
      return {
        all: () => ({ results: stmt.all() }),
        bind: (...args) => ({ all: () => stmt.run(...args) })
      };
    },
    batch: statements => statements.map(s => s.all())
  };
}
const DB = database('migrations'), MEETUP = database('apps/d2c-meetup/migrations');
const env = {DB,MEETUP};
DB.db.exec(`INSERT INTO people(id,name,email,phone,tags) VALUES
 (1,'Trusted','one@example.org','9876543210','VIP'),
 (2,'Other','two@example.org','9876543211','')`);
MEETUP.db.exec(`INSERT INTO responses(created_at,name,email,phone,data) VALUES
 ('today','Changed','ONE@example.org','+91 9876543210','{}'),
 ('today','New','new@example.org','','{"problems":["A","B"]}'),
 ('today','Conflict','one@example.org','9876543211','{}'),
 ('today','Repeat','new@example.org','','{}')`);
await meetup(env,true);
await meetup(env,true);
const rows = async () => (await meetup(env)).rows.reverse();
assert.deepEqual((await rows()).map(r=>r.person),[1,1000001,undefined,1000001]);
assert.equal((await rows())[2].review,true);
assert.deepEqual((await rows())[1].answers.problems,['A','B']);
assert.equal(DB.db.prepare('SELECT count(*) n FROM people').get().n,3);
assert.equal(DB.db.prepare("SELECT name||tags v FROM people WHERE id=1").get().v,'TrustedVIP');
MEETUP.db.exec(`UPDATE responses SET data='{"stage":"Updated"}' WHERE id=1;
 UPDATE responses SET email='two@example.org',phone='9876543211' WHERE id=2`);
DB.db.exec("UPDATE people SET deleted_at='today' WHERE id=1000001");
await meetup(env,true);
assert.equal((await rows())[0].answers.stage,'Updated');
assert.deepEqual((await rows()).map(r=>r.person),[1,undefined,undefined,undefined]);

// Load the Worker in Node with the two Wrangler HTML imports stubbed.
import { registerHooks } from 'node:module';
registerHooks({
  load(url, context, next) {
    if (url.endsWith('.html')) return { shortCircuit:true, format:'module', source:'export default ""' };
    return next(url, context);
  }
});
const worker = (await import('../src/worker.js')).default;
env.APP_PASSWORD = 'local-only';
const url = 'https://example.org/api/meetup';
assert.equal((await worker.fetch(new Request(url), env)).status,401);
const login = await worker.fetch(new Request('https://example.org/login',{
  method:'POST', body:new URLSearchParams({password:env.APP_PASSWORD})
}),env);
const response = await worker.fetch(new Request(url,{
  headers:{cookie:login.headers.get('set-cookie').split(';')[0]}
}),env);
assert.equal(response.status,200);
assert.match(response.headers.get('cache-control'),/no-store/);
assert.equal((await response.json()).rows.length,4);
MEETUP.db.exec(`INSERT INTO responses(created_at,name,email,phone) VALUES
 ('today','Shared','a@example.org','8765432109'),
 ('today','Shared','b@example.org','8765432109')`);
await worker.scheduled({},env);
assert.deepEqual((await rows()).slice(-2).map(r=>r.review),[true,true]);
assert.equal(DB.db.prepare('SELECT count(*) n FROM people').get().n,3);
