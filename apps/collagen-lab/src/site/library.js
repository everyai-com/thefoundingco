;(() => {
  const byId = id => document.getElementById(id)
  const node = (tag, label) => Object.assign(document.createElement(tag),{ textContent:label })
  const query = byId('ref-query'), chapter = byId('ref-chapter')
  const list = byId('ref-list'), count = byId('ref-count')
  const prev = byId('ref-less'), next = byId('ref-more')
  let sources = [], page = 0
  const size = 10
  const normalize = s => s.normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'')
  function display() {
    const parts = normalize(query.value).trim().split(/\s+/)
    const hits = sources.filter(item => (!chapter.value || item.refs.some(r=>r.chapter===chapter.value)) &&
      parts.every(w=>item.str.includes(w)))
    const pages = Math.max(1,Math.ceil(hits.length/size))
    count.textContent = hits.length ? hits.length+' of '+sources.length+' unique links' : 'No matches. Try another chapter or fewer words.'
    document.querySelector('.ref-footer span').textContent = 'Page '+(page+1)+' of '+pages
    prev.disabled = page===0
    next.disabled = page+1>=pages
    list.replaceChildren()
    for (const ref of hits.slice(page*size,(page+1)*size)) {
      const row = document.createElement('div')
      const target = node('a',ref.label+' ↗')
      target.href = ref.href
      target.rel = 'noopener noreferrer'
      target.target = '_blank'
      const address = node('span',ref.href)
      const links = document.createElement('div')
      for (const {title,url,chapter:name} of ref.refs) {
        if (chapter.value && chapter.value!==name) continue
        const a = node('a',name+' · '+title)
        a.href = url
        links.append(a)
      }
      const left = document.createElement('div')
      left.append(node('small',ref.domain),target,address)
      row.append(left,links)
      list.append(row)
    }
  }
  fetch('sources.json').then(r=>r.json()).then(rows => {
    sources = rows.map(ref=>({...ref,str:normalize(JSON.stringify(ref))}))
    const chapters = new Set(sources.flatMap(item=>item.refs.map(r=>r.chapter)))
    for (const text of [...chapters].sort()) chapter.add(new Option(text,text))
    display()
  }).catch(()=>{ count.textContent='Could not load the register. The full references are available as a CSV.' })
  query.oninput = chapter.onchange = () => { page=0;display() }
  prev.onclick = next.onclick = e => {
    page += e.target===next ? 1 : -1
    display()
    byId('sources').scrollIntoView()
  }

  const run = byId('check-files'), status = byId('file-status')
  const hex = buf=>Array.from(new Uint8Array(buf),b=>b.toString(16).padStart(2,'0')).join('')
  run.disabled = true
  fetch('hashes.json').then(r=>r.json()).then(entries=>{
    for (const {file,bytes,hash} of entries) {
      const row = node('div','')
      row.append(node('b',file+' · '+bytes.toLocaleString()+' bytes'),node('code',hash))
      byId('hashes').append(row)
    }
    run.disabled = false
    run.onclick = async () => {
      run.disabled = true
      let matched = 0
      for (const [i,entry] of entries.entries()) {
        const out = byId('hashes').children[i]
        status.textContent = 'Checking '+entry.file+'…'
        try {
          const response = await fetch('files/'+entry.file,{cache:'no-store'})
          const bytes = await response.arrayBuffer()
          const hash = hex(await crypto.subtle.digest('SHA-256',bytes))
          if (!response.ok || hash !== entry.hash) throw Error()
          matched++
          out.dataset.result = 'Match'
        } catch {
          out.dataset.result = 'Check failed'
        }
      }
      run.disabled = false
      status.textContent = matched+' of '+entries.length+' verified against this build.'
    }
  }).catch(()=>{status.textContent = 'Could not retrieve file summaries.'})
})()
