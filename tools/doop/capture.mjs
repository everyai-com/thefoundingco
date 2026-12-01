// Capture thefounding.co pages as self-contained DOM snapshots (+ PNG) at a given width.
// usage: node capture.mjs <outdir> <width> <url>...
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import fs from 'node:fs';
const [outdir, width, ...urls] = process.argv.slice(2);
const W = Number(width);
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: W, height: 900 }, deviceScaleFactor: 1,
  isMobile: W < 600, hasTouch: W < 600,
  userAgent: W < 600 ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' : undefined });
// pre-dismiss cookie banner
await ctx.addInitScript(() => { try { localStorage.setItem('cookie-consent', 'essential'); } catch {} });
for (const url of urls) {
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {});
  // scroll through to trigger reveal animations / lazy images
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 400) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(1500);
  // hide cookie banner / floating widgets
  await page.evaluate(() => {
    for (const el of document.querySelectorAll('*')) {
      const t = (el.textContent || '').trim();
      if (/^A note about cookies/.test(t) && el.getBoundingClientRect().height < 400) { const cs = getComputedStyle(el); if (cs.position === 'fixed') el.remove(); else { let p = el; while (p && getComputedStyle(p).position !== 'fixed') p = p.parentElement; if (p) p.remove(); } break; }
    }
  });
  const html = await page.evaluate(async () => {
    const abs = (u, base) => { try { return new URL(u, base).href; } catch { return u; } };
    let css = '';
    for (const sh of document.styleSheets) {
      try { const base = sh.href || location.href; css += [...sh.cssRules].map(r => r.cssText).join('\n').replace(/url\((['"]?)([^'")]+)\1\)/g, (m, q, u) => u.startsWith('data:') ? m : `url("${abs(u, base)}")`) + '\n'; } catch {}
    }
    // freeze reveal state: copy computed opacity/transform of hidden elements
    for (const el of document.body.querySelectorAll('*')) {
      const cs = getComputedStyle(el);
      if (cs.opacity === '0' && el.getBoundingClientRect().height > 0 && !/skyline--fort|partner/.test(el.className)) {
        // Reveal-on-scroll content: CSS animations outrank inline styles, so force with !important.
        el.style.setProperty('opacity', '1', 'important');
        el.style.setProperty('animation', 'none', 'important');
        el.style.setProperty('transform', 'none', 'important');
      }
    }
    const doc = document.documentElement.cloneNode(true);
    doc.querySelectorAll('script,noscript,iframe,link[rel=preload],link[rel=stylesheet],style,link[rel=prefetch]').forEach(e => e.remove());
    doc.querySelectorAll('[src],[href],[srcset],[poster]').forEach(e => {
      for (const a of ['src', 'href', 'poster']) if (e.getAttribute(a)) e.setAttribute(a, abs(e.getAttribute(a), location.href));
      if (e.getAttribute('srcset')) e.setAttribute('srcset', e.getAttribute('srcset').split(',').map(s => { const [u, d] = s.trim().split(/\s+/); return abs(u, location.href) + (d ? ' ' + d : ''); }).join(', '));
    });
    doc.querySelectorAll('img[loading]').forEach(e => e.removeAttribute('loading'));
    const st = document.createElement('style'); st.textContent = css; doc.querySelector('head').appendChild(st);
    // Freeze viewport units to the capture viewport so a full-height frame doesn't stretch them.
    const VH = window.innerHeight / 100, VW = window.innerWidth / 100;
    const fix = t => t.replace(/(-?\d*\.?\d+)(d|s|l)?v(h|w|min|max)\b/g, (m, n, _p, u) => (parseFloat(n) * (u === 'h' ? VH : u === 'w' ? VW : u === 'min' ? Math.min(VH, VW) : Math.max(VH, VW))).toFixed(2) + 'px');
    doc.querySelectorAll('style').forEach(e => e.textContent = fix(e.textContent));
    doc.querySelectorAll('[style]').forEach(e => e.setAttribute('style', fix(e.getAttribute('style'))));
    return '<!doctype html>\n' + doc.outerHTML;
  });
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  const slug = (new URL(url).pathname.replace(/^\/|\/$/g, '').replace(/\//g, '_') || 'home') + '.' + W;
  fs.writeFileSync(`${outdir}/${slug}.html`, html);
  await page.screenshot({ path: `${outdir}/${slug}.png`, fullPage: true });
  fs.writeFileSync(`${outdir}/${slug}.json`, JSON.stringify({ url, width: W, height: h, title: await page.title() }));
  console.log(slug, h, (html.length / 1024 | 0) + 'KB');
  await page.close();
}
await browser.close();
