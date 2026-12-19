const one = selector => document.querySelector(selector)
const many = selector => [...document.querySelectorAll(selector)]

function followAnchor() {
  const id = location.hash.slice(1)
  const target = id && document.getElementById(id)
  if (!target) return
  for (let el = target; el; el = el.parentElement) {
    if (el.tagName === 'DETAILS') el.open = true
  }
  const panel = target.closest('.choices > div[hidden]')
  if (panel) many('[data-panel]').find(btn => btn.dataset.panel === panel.id)?.click()
  requestAnimationFrame(() => target.scrollIntoView({ block:'start' }))
}
addEventListener('hashchange',followAnchor)
addEventListener('load',followAnchor)
document.addEventListener('click',event => {
  const button = event.target.closest('[data-close]')
  if (button) button.closest('dialog').close()
  if (event.target.matches('dialog')) {
    const bounds = event.target.getBoundingClientRect()
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) event.target.close()
  }
  const link = event.target.closest('a[href]')
  if (!link) return
  if (link.origin !== location.origin) {
    link.target = '_blank'
    link.rel = 'noopener noreferrer'
    return
  }
  if (event.ctrlKey || event.metaKey || event.shiftKey) return
  if (link.hash && link.hash === location.hash && link.pathname === location.pathname) followAnchor()
  link.closest('dialog')?.close()
})

const sharing = one('#sharing')
one('[data-share]').addEventListener('click',() => {
  sharing.querySelector('[role=status]').replaceChildren()
  sharing.showModal()
})
one('[data-copy]').addEventListener('click',async () => {
  const status = sharing.querySelector('[role=status]')
  try {
    await navigator.clipboard.writeText(location.href)
    status.textContent = 'Private link copied'
  } catch {
    const input = document.createElement('input')
    input.value = location.href
    input.readOnly = true
    input.setAttribute('aria-label','Private link')
    status.replaceChildren(input)
    input.select()
  }
})

const sections = many('.paper details')
const expand = one('[data-details]')
expand?.addEventListener('click',() => {
  const value = sections.some(el => !el.open)
  sections.forEach(el => { el.open = value })
})
for (const item of sections) item.addEventListener('toggle',() => {
  if (expand) expand.querySelector('span').textContent =
    sections.every(el => el.open) ? 'Collapse details' : 'Expand details'
})

let beforePrint = []
addEventListener('beforeprint', () => {
  beforePrint = sections.filter(el => !el.open)
  beforePrint.forEach(el => { el.open = true })
})
addEventListener('afterprint', () => beforePrint.forEach(el => { el.open = false }))
one('[data-print]')?.addEventListener('click', () => print())

document.addEventListener('DOMContentLoaded',()=>{
  const contents = many('.book-rail nav a').map(a => [a, document.getElementById(a.hash.slice(1))])
  if (!contents.length) return
  let active
  function markHeading() {
    const current = (contents.findLast(([, section]) =>
      section && section.getClientRects().length && section.getBoundingClientRect().top < 145) ?? contents[0])[0]
    if (current === active) return
    active?.removeAttribute('aria-current')
    current.setAttribute('aria-current','location')
    active = current
    const nav = current.parentElement
    if (nav.scrollHeight <= nav.clientHeight) return
    const { top, bottom } = current.getBoundingClientRect()
    const bounds = nav.getBoundingClientRect()
    if (top < bounds.top || bottom > bounds.bottom) nav.scrollTop += top - bounds.top - nav.clientHeight/2
  }
  markHeading()
  addEventListener('scroll',markHeading,{passive:true})
})

export const normalize = value => value.normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'')
const finder = one('#finder')
const query = finder.querySelector('input')
const results = finder.querySelector('.search-results')
const foot = finder.querySelector('[role=status]')
let index
let request

function search() {
  const words = normalize(query.value).trim().split(/\s+/).filter(Boolean)
  if (!index) return
  const matches = index.map(item => {
    if (!words.length) return {item, rank:/[#?]/.test(item.url) ? 0 : 1}
    let rank = 1
    for (const word of words) {
      if (item.heading.includes(word)) rank += 7
      else if (!item.body.includes(word)) return {item,rank:0}
    }
    return {item,rank}
  }).filter(hit => hit.rank).sort((a,b)=>b.rank-a.rank)
  results.replaceChildren()
  for (const {item} of matches.slice(0,60)) {
    const a = document.createElement('a')
    a.href = item.url
    const small = document.createElement('small')
    small.textContent = item.page
    const title = document.createElement('strong')
    title.textContent = item.title
    const desc = document.createElement('span')
    const pos = words.map(word=>item.body.indexOf(word)).filter(p=>p>=0).sort((a,b)=>a-b)[0] || 0
    const start = Math.max(0,pos-55)
    desc.textContent = (start?'…':'') + item.copy.slice(start,start+165) + (item.copy.length>start+165?'…':'')
    a.append(small,title,desc)
    results.append(a)
  }
  results.scrollTop = 0
  foot.textContent = !matches.length ? 'No matching sections. Try fewer words.' :
    !words.length ? 'Browse all chapters' :
    (matches.length>60 ? 'First 60 of ' : '') + matches.length + ' matches · Enter opens the first result'
}

function openSearch() {
  if (one('dialog[open]')) return
  finder.showModal()
  query.focus()
  query.select()
  if (index) return search()
  foot.textContent = 'Loading the index…'
  request ??= fetch('index.json').then(r=>r.json()).then(entries => {
    index = entries.map(item => ({
      ...item, heading:normalize(item.title+' '+item.page), copy:item.body, body:normalize(item.body)
    }))
    search()
  }).catch(() => {
    request = undefined
    foot.textContent = 'Could not load the index. Close search and retry.'
  })
}
query.addEventListener('input',search)
many('[data-search]').forEach(btn=>btn.addEventListener('click',openSearch))
finder.addEventListener('keydown',event => {
  // Native search fields can consume Escape to clear the query instead.
  if (event.key === 'Escape') {
    event.preventDefault()
    return finder.close()
  }
  if (event.key === 'Enter' && event.target === query) return results.querySelector('a')?.click()
  if (!['ArrowUp','ArrowDown'].includes(event.key)) return
  event.preventDefault()
  const list = [query,...results.children]
  const ix = list.indexOf(document.activeElement)
  list[(ix + list.length + (event.key === 'ArrowDown' ? 1 : -1))%list.length].focus()
})

document.addEventListener('keydown',event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase()==='k' ||
    event.key==='/' && !event.target.closest('input,select,textarea,[contenteditable]')) {
    event.preventDefault()
    openSearch()
  }
})
