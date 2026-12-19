import { readFileSync } from 'node:fs'

export const text = value => String(value).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[c])

// Inline only the icons actually used. All fonts, scripts and illustrations are local.
export function icon(name, size = 18) {
  const source = readFileSync('node_modules/lucide-static/icons/' + name + '.svg', 'utf8')
  return source.slice(source.indexOf('<svg')).trim()
    .replace('<svg', '<svg aria-hidden="true"')
    .replace(/(width|height)="24"/g, '$1="' + size + '"')
    .replace('stroke-width="2"', 'stroke-width="1.7"')
}

const nav = [
  ['index', 'Method', 'layers'],
  ['simulation', 'Simulator', 'sliders-horizontal'],
  ['verify', 'Verify', 'scan-line'],
  ['record', 'Records', 'clipboard-check'],
  ['library', 'Research', 'book-open']
]

export const symbol = `<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 40 40" fill="none">
  <rect width="40" height="40" rx="12" fill="#07594f"/>
  <g stroke-width="2.8" stroke-linecap="round">
    <path d="M9 14c8 0 13 12 22 12" stroke="#8be6c6"/>
    <path d="M9 8c9 0 13 12 22 12" stroke="#e3fff1"/>
    <path d="M9 20c8 0 13 12 22 12" stroke="#4ebda9"/>
    <path d="M9 28C17 28 22 12 31 12" stroke="#fff"/>
  </g></svg>`

function masthead(active, tabs) {
  const links = [...nav]
  links.splice(2,0,...tabs.map(study => [study.id,study.tab,study.icon]))
  return `<a class="skip-content" href="#lab-main">Skip to content</a>
  <header class="mast"><div class="frame mast-row">
    <a class="brand" aria-label="Collagen Lab home" href="./">${symbol}<span>Collagen Lab</span></a>
    <nav class="tabs" aria-label="Main">${links.map(([id, label, glyph]) =>
      `<a href="${id === 'index' ? './' : id + '.html'}" ${active === id ? 'aria-current="page"' : ''}>
         ${icon(glyph, 16)}<span>${text(label)}</span></a>`).join('')}
    </nav>
    <div class="right-tools">
      <button class="finder" data-search aria-label="Search across the research" aria-keyshortcuts="Control+K Meta+K /">${icon('search',17)}<span>Search</span><kbd>/</kbd></button>
      <button class="plain lock" data-share aria-label="Share this private view" title="Share private link">${icon('share-2',18)}</button>
    </div>
  </div></header>`
}

const close = `<button class="plain" data-close aria-label="Close dialog">${icon('x')}</button>`
export function dialog(name, title, body, cls = '') {
  return `<dialog class="pop ${cls}" id="${name}" aria-labelledby="${name}-title">
    <div class="pop-head"><h2 id="${name}-title">${title}</h2>${close}</div>${body}
  </dialog>`
}

export function layout({name, title, active = name, body, script = [], styles = [], preload = '', tabs = []}) {
  return `<!doctype html><html lang="en"><head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${text(title)} · Collagen Lab</title>
  <meta name="referrer" content="no-referrer"><meta name="robots" content="noindex,nofollow">
  <link rel="icon" href="mark.svg">
  <link rel="preload" href="assets/dm.woff2" as="font" type="font/woff2" crossorigin>
  ${preload ? '<link rel="preload" href="'+preload+'" as="image">' : ''}
  <link rel="stylesheet" href="core.css">
  ${styles.map(css=>`<link rel="stylesheet" href="${css}">`).join('\n')}
  <script type="module" src="global.js"></script>
  ${script.map(js=>`<script defer src="${js}"></script>`).join('\n')}
  </head><body class="pg-${name}">
  ${masthead(active,tabs)}
  <main id="lab-main" class="frame">${body}</main>
  <footer class="foot"><div class="frame"><span>${icon('lock-keyhole',15)} Private review &nbsp; / &nbsp; Research use only</span>
    <a href="library.html#sources">Sources</a><a href="library.html#downloads">Downloads</a><a href="#lab-main">Top ${icon('arrow-up',14)}</a></div></footer>
  ${dialog('finder', 'Search the research',`
    <label class="search-box">${icon('search')}<input type="search" placeholder="Try a study, measurement or process step" autocomplete="off" aria-label="Search query"></label>
    <div class="search-results"></div><div class="pop-footer" role="status"></div>`)}
  ${dialog('sharing','Share this view',`
    <p>This link gives anyone who has it access to the entire review, including private investment notes and downloads. Share it only with intended reviewers.</p>
    <p class="muted">The link includes the current section. Trial entries stay on this device.</p>
    <button type="button" class="btn primary" data-copy>${icon('link-2')} Copy private link</button>
    <p role="status"></p>`)}
  <div id="notice" role="status"></div>
  </body></html>`
}

export const head = (label, title, sub, tools = '') => `<div class="intro"><div>
  <div class="eyebrow">${label}</div><h1>${title}</h1><p class="sub">${sub}</p>
  </div><div class="actions-top">${tools}</div></div>`

export const recordButton = `<a class="btn" href="files/record.pdf" download="Collagen-trial.pdf">${icon('download',16)} Trial PDF</a>`
export const printButton = `<button class="btn" data-print>${icon('printer',16)} Print</button>`

export function groupLink(href, glyph, title, note, last = 'arrow-up-right') {
  return `<a class="group-link" href="${href}"><span class="box-icon">${icon(glyph,20)}</span>
    <span><strong>${text(title)}</strong><small>${text(note)}</small></span>${icon(last,17)}</a>`
}
