// An unlisted read-only room. The random invite is a revocable Worker secret.
// Keep all URLs in the site relative and never send an invitation as a referrer.
const security = {
  'Referrer-Policy': 'no-referrer',
  'X-Robots-Tag': 'noindex, nofollow, noarchive, nosnippet',
  'Cache-Control': 'private, no-store',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': [
    "default-src 'none'", "script-src 'self'", "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:", "font-src 'self'", "connect-src 'self'", "frame-ancestors 'none'",
    "object-src 'none'", "base-uri 'none'", "form-action 'none'"
  ].join('; ')
}

function deny() {
  return new Response('Private research. The complete invitation link is required.', {
    status: 404,
    headers: security
  })
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url)
    const [, invite, ...path] = pathname.split('/')
    if (
      !['GET', 'HEAD'].includes(request.method) ||
      !/^[a-zA-Z0-9_-]{32,96}$/.test(env.INVITE || '') ||
      invite !== env.INVITE
    ) return deny()

    // Only allow the portable filenames produced by the builder. Drop the
    // invite, query string and request headers before going to asset storage.
    if (!path.length) return new Response(null, {
      status: 302, headers: { ...security, Location: pathname + '/' }
    })
    const file = path.join('/') || 'index.html'
    if (!file.split('/').every(p => /^[a-zA-Z0-9_-][a-zA-Z0-9._-]*$/.test(p))) return deny()
    const url = new URL('/' + file, request.url)
    const asset = await env.ASSETS.fetch(new Request(url, { method: request.method }))
    if (!asset.ok) return deny()
    const headers = new Headers(asset.headers)
    for (const [key, value] of Object.entries(security)) headers.set(key, value)
    if (file.endsWith('.pdf')) {
      const name = file === 'files/record.pdf' ? 'trial-record.pdf' : path.at(-1)
      headers.set('Content-Disposition', 'inline; filename="' + name + '"')
    }
    if (/\.(zip|csv|py|cjs)$/.test(file)) headers.set('Content-Disposition', 'attachment')
    return new Response(asset.body, { status: asset.status, headers })
  }
}
