import { createRemoteJWKSet, jwtVerify } from 'jose';
import { dashboard } from './worker.js';

const viewers = new Set(['abhi@thefounding.co', 'phanindra@thefounding.co']);
const routes = new Set(['/admin', '/admin/count', '/admin/export.csv', '/admin/export.json', '/admin/people.csv']);
let keys, issuer;

async function authorized(req, env) {
  const token = req.headers.get('Cf-Access-Jwt-Assertion');
  if (!token || !env.ACCESS_AUD || !/^[a-z0-9-]+$/.test(env.ACCESS_TEAM || '')) return false;
  const team = `https://${env.ACCESS_TEAM}.cloudflareaccess.com`;
  if (issuer !== team) {
    keys = createRemoteJWKSet(new URL('/cdn-cgi/access/certs', team));
    issuer = team;
  }
  try {
    const { payload } = await jwtVerify(token, keys, {
      issuer: team, audience: env.ACCESS_AUD, algorithms: ['RS256'],
      requiredClaims: ['exp', 'email', 'sub'],
    });
    return payload.type === 'app' && viewers.has(payload.email.toLowerCase());
  } catch {
    return false;
  }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname === '/' ? '/admin' : url.pathname;
    if (url.origin !== 'https://tfc-d2c-results.everyai-com.workers.dev' ||
        req.method !== 'GET' || !routes.has(path) || !(await authorized(req, env))) {
      return new Response('Access denied', { status: 403, headers: { 'cache-control': 'no-store' } });
    }
    return dashboard(path, env, false);
  },
};
