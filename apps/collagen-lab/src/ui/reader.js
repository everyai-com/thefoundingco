import { load } from 'cheerio'
import postcss from 'postcss'
import { Marked } from 'marked'
import { icon, text, recordButton, printButton } from './shell.js'

// The interactive studies are standalone HTML exports. Preserve their charts,
// native controls and calculation code, with styles scoped to the reading pane.
function stylesFor(css) {
  const sheet = postcss.parse(css)
  sheet.walkAtRules('media', rule => {
    if (/^\((max|min)-width:/.test(rule.params)) {
      rule.name = 'container'
      rule.params = 'paper ' + rule.params
      rule.raws.afterName = ' '
    }
  })
  sheet.walkRules(rule => {
    if (rule.parent.name === 'keyframes') return
    rule.selectors = rule.selectors.map(s => /^(:root|body|html)\b/.test(s)
      ? s.replace(/^(:root|body|html)\b/, '.paper')
      : '.paper ' + s)
  })
  return sheet.toString()
}

export function extract(html) {
  const $ = load(html)
  const styles = stylesFor($('style').text())
  const js = $('script').map((_, node) => $(node).html()).get().join('\n;\n')
  $('script,style,body > header,body > nav').remove()
  $('main').each((_, el) => $(el).replaceWith($(el).contents()))
  $('a[href^="https://"],a[href^="http://"]').attr({ target:'_blank', rel:'noopener noreferrer' })
  const toc = []
  $('h1,h2,h3').each((index, el) => {
    const heading = $(el)
    if (!heading.attr('id')) heading.attr('id', 'part-' + (index + 1))
    if (index && el.name === 'h1') {
      el.name = 'h2'
      heading.addClass('division')
    }
    const label = heading.text().trim()
    if (!heading.parents('details, [hidden], .choices').length && el.name !== 'h3') {
      toc.push([heading.attr('id'), index === 0 ? 'Overview' : label])
    }
  })
  $('details').each((i, el) => {
    if (!el.attribs.id) el.attribs.id = 'expand-' + (i + 1)
  })
  if ($('#model-trace').length) {
    toc.splice(1,0,['model-trace','Trace a draw'],['balance','Mass and liquid balances'],
      ['rank','Search schedules'],['equations','Equations and limits'])
  }
  if ($('#logSheet').length) {
    toc.splice(1,0,['intake','Lot and intake'],['vials','Vials and review'],['actual-log','Activity log'])
    toc.push(['checks','Release criteria'],['close','Close the balance'])
  }
  return { body:$('body').html(), styles, js, toc }
}

export function archive(markdown, book, file) {
  const html = new Marked({
    gfm:true, renderer: {
      html({text:source}) {
        return source.replace(/<[^>]*>/g, tag => /^<\/?(details|summary)>$/i.test(tag) ? tag : text(tag))
      }
    }
  }).parse(markdown)
  const $ = load(html)
  $('a[href]').each((_,node) => {
    const href = $(node).attr('href')
    const idx = book.sources.findIndex(([, , name]) => name === href)
    if (idx >= 0) $(node).attr('href','archive-'+idx+'.html')
    else if (!/^https?:\/\//.test(href)) $(node).removeAttr('href')
  })
  $('table').wrap('<div class="scroll-table"></div>')
  $('body').prepend(`<div class="old-note"><strong>Historical record</strong>
    <p>${text(book.archiveNotice)}</p><a href="decision.html#correction">View correction</a>
    ${file === 'directory.md' ? '' : ' · <a href="'+text(book.base+file)+'">Source document</a>'}
    </div>`)
  return extract($('body').html())
}

// Inputs, including query text and trial data, never enter a shared search index.
// Only static, authored text is indexed, grouped by its nearest section.
export function indexPage({html, title, name}, catalog, sources) {
  const $ = load(html)
  const location = name + '.html'
  const target = $('main')
  target.find('script, style, aside, nav, svg, textarea, template, dialog, .no-index').remove()
  const normalize = s => s.replace(/\s+/g, ' ').trim()
  let heading = title
  let hash = ''
  let row
  function next(anchor, label) {
    row = { page:title, title:label, url:location + (anchor ? '#' + anchor : ''), body:'' }
    catalog.push(row)
  }
  next(hash,title)
  target.find('h1,h2,h3,h4,summary,p,li,tr,figcaption,dt,dd,label,a[href]').each((_, el) => {
    const item = $(el)
    const copy = normalize(item.text())
    if (!copy) return
    const details = item.closest('details').attr('id')
    const anchor = item.attr('id') || details
    if (/^h[1-4]$/.test(el.name) && anchor && !details) {
      heading = copy
      hash = anchor
      next(anchor,copy)
    } else if (el.name === 'summary' && anchor) {
      next(anchor,copy)
    } else if (row.url !== location + (hash ? '#' + hash : '') && !details) {
      next(hash,heading)
    }
    if (el.name === 'a') {
      const href = item.attr('href')
      if (/^https?:\/\//.test(href)) {
        const source = sources.get(href) ?? { href, label:copy, domain:new URL(href).hostname.replace(/^www\./,''), refs:[] }
        if (!source.refs.some(r => r.url === row.url)) {
          source.refs.push({ url:row.url, chapter:title, title:row.title, label:copy })
        }
        sources.set(href,source)
      }
      if (item.parents('p,li,tr,dd,summary,figcaption').length) return
    }
    if (!row.body.includes(copy)) row.body += copy + ' '
  })
}

export function reader({id, title, type, tags}, article) {
  const sim = id === 'simulation'
  const trial = id === 'record'
  const buttons = sim ?
    `<button class="btn" data-save-run>${icon('download',16)} Export data</button>` :
    trial || id === 'bench' ? recordButton : ''
  return `<header class="document-title">
    <a class="back" href="library.html">${icon('arrow-left',16)} Research</a>
    <span class="slash">/</span><span>${text(title)}</span>
    <div class="right-tools">${buttons}${printButton}</div>
  </header>
  <div class="reading ${sim ? 'wide' : ''}">
    <aside class="book-rail">
      <div class="eyebrow">${text(type)}</div>
      <h2>${text(title)}</h2>
      <p class="muted">${text(tags)}</p>
      <nav aria-label="Sections in this study">
        ${article.toc.map(([id,label])=>`<a href="#${text(id)}">${text(label)}</a>`).join('')}
      </nav>
      <div class="rail-actions">
        ${article.body.includes('<details') ? `<button data-details>${icon('list-plus',15)}<span>Expand details</span></button>` : ''}
        <a href="library.html#sources">${icon('library',15)} All sources</a>
        <a href="library.html#downloads">${icon('folder-down',15)} Data files</a>
      </div>
    </aside>
    <div class="paper-box"><article class="paper">${article.body}</article>
      <div class="return">
        <a class="back" href="library.html">${icon('arrow-left',16)} Research library</a>
        <a class="back" href="#lab-main">Back to top ${icon('arrow-up',16)}</a>
      </div>
    </div>
  </div>`
}
