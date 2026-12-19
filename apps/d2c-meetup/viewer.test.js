import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPair, exportJWK, SignJWT } from 'jose';
import viewer from './src/viewer.js';
import owner from './src/worker.js';

const origin = 'https://tfc-d2c-results.everyai-com.workers.dev';
const iss = 'https://example.cloudflareaccess.com';
const env = { ACCESS_TEAM: 'example', ACCESS_AUD: 'results', ADMIN_PASSWORD: 'fixture' };
const basic = 'Basic ' + btoa('owner:fixture');
const row = { id: 1, created_at: '2026-12-19T06:00:00Z', name: 'Sample Founder', company: 'Example Foods',
  email: 'sample@example.org', data: JSON.stringify({ category: 'Food', stage: 'Idea', payments: ['Razorpay'], problems: ['Hiring','Inventory'], notes: 'Synthetic answer' }) };

test('Access viewer boundary and owner compatibility', async (t) => {
  const { publicKey, privateKey } = await generateKeyPair('RS256');
  const jwk = await exportJWK(publicKey);
  t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(String(url), iss + '/cdn-cgi/access/certs');
    return Response.json({ keys: [jwk] });
  });
  const sign = (claims = {}, key = privateKey) => new SignJWT({
    iss, aud: 'results', type: 'app', sub: 'user', exp: Math.floor(Date.now()/1000)+300,
    email: 'abhi@thefounding.co', ...claims,
  }).setProtectedHeader({ alg: 'RS256' }).sign(key);
  const get = (token, path = '/', method = 'GET', host = origin) => viewer.fetch(new Request(host + path, {
    method, headers: { 'Cf-Access-Jwt-Assertion': token, 'Cf-Access-Authenticated-User-Email': 'abhi@thefounding.co', authorization: basic },
  }), env);
  const token = await sign();
  for (const invalid of ['', 'bad', await sign({ exp: 1 }), await sign({ iss: 'other' }),
    await sign({ aud: 'other' }), await sign({ email: 'other@thefounding.co' }),
    await sign({}, (await generateKeyPair('RS256')).privateKey)]) {
    assert.equal((await get(invalid, '/admin/export.json')).status, 403);
  }
  for (const path of ['/admin/delete', '/submit', '/admin']) assert.equal((await get(token, path, 'POST')).status, 403);
  assert.equal((await get(token, '/', 'GET', 'https://preview.example')).status, 403);
  assert.equal((await owner.fetch(new Request(origin + '/admin'), env)).status, 401);
  env.DB = { prepare(sql) {
    assert.match(sql, /^SELECT/);
    return { all: async () => ({ results: [row] }) };
  } };
  for (const path of ['/', '/admin', '/admin/count', '/admin/export.csv', '/admin/export.json', '/admin/people.csv']) {
    const response = await get(token, path);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    const body = await response.text();
    assert.doesNotMatch(body, /admin\/delete/);
    if (!path.endsWith('count')) assert.match(body, /Synthetic answer/);
  }
  assert.equal((await get(await sign({ email: 'phanindra@thefounding.co' }))).status, 200);
  const admin = await owner.fetch(new Request(origin + '/admin', { headers: { authorization: basic } }), env);
  assert.match(await admin.text(), /admin\/delete/);
});
