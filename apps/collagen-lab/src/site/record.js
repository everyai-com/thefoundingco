// Local drafts hold measurements and traceability notes. Never transmit trial
// inputs or place them in a link. Imported text is only assigned to form values.
;(() => {
  const el = id=>document.getElementById(id)
  const events = JSON.parse(el('trial-data').textContent)
  const sheet = el('logSheet')
  const field = (id,label,max=160)=>`<label class="sel" for="${id}">${label}<input type="text" id="${id}" autocomplete="off" maxlength="${max}"></label>`
  el('identity').innerHTML = `
    <div class="actions">
      <button id="save-local" type="button">Export trial JSON</button>
      <button id="load-local" type="button">Open local trial</button>
      <a class="blank-pdf" href="files/record.pdf" target="_blank" rel="noreferrer">View blank PDF ↗</a>
    </div>
    <p id="record-status" role="status" class="note">A draft is kept in memory only. Use the fillable PDF for signed records.</p>
    <h2 id="intake">Lot and intake</h2>
    <div class="fields">
      ${field('record-id','Trial reference')}${field('lot-id','Source lot / custody reference')}
      ${field('operator','Operator codes')}${field('reviewer','Independent review reference')}
    </div>`
  el('entries').insertAdjacentHTML('beforebegin','<h2 id="vials">Vials and review</h2>')
  el('entries').querySelectorAll('fieldset').forEach((box,i)=>{
    box.querySelector('.fields').insertAdjacentHTML('beforeend',field('code-'+i,'Vial code')+field('assay-'+i,'Assay reference'))
  })
  const notes = document.createElement('details')
  notes.id = 'actual-log'
  notes.innerHTML = `<summary>Activity log and deviations · ${events.length} planned handoffs</summary>
    <p>Optional observations for the fixed protocol. Enter the actual elapsed minute at the start of each activity, the product temperature and any deviations. Record overlapping activities separately. Original instrument files and signed records stay with the lab.</p>
    <p class="note" id="timing-note" role="status"></p>`
  for (const [i,event] of events.entries()) {
    const row = document.createElement('fieldset')
    row.innerHTML = `<legend></legend><p class="note"></p><div class="observation">
      <label class="sel" for="when-${i}">Elapsed min<input type="number" id="when-${i}" min="0" step="any" max="1000000" inputmode="decimal"></label>
      <label class="sel" for="temp-${i}">Product °C<input type="number" id="temp-${i}" step="any" min="-273.15" max="1000"></label>
      ${field('note-'+i,'Volumes, log reference or deviation',500)}</div>`
    row.querySelector('legend').textContent = event.start+' min · '+event.title
    row.querySelector('p').textContent = event.detail
    notes.append(row)
  }
  el('entries').after(notes)
  notes.insertAdjacentHTML('afterend',`<label for="further-notes" class="sel" id="trial-comments">Additional notes or shared quality holds
    <textarea id="further-notes" rows="3" maxlength="6000" autocomplete="off"></textarea></label>`)
  const local = document.createElement('input')
  local.type = 'file'
  local.accept = '.json,application/json'
  local.hidden = true
  document.body.append(local)
  const fields = [...sheet.querySelectorAll('input,textarea,select')]
  const get = ()=>Object.fromEntries(fields.map(f=>[f.id,f.value]))
  const blank = get()
  const status = msg=>{ el('record-status').textContent=msg }
  function checkTiming() {
    const actual = events.map((_,i)=>el('when-'+i).valueAsNumber)
    const known = actual.filter(Number.isFinite)
    let note = known.length+' of '+actual.length+' activity times entered. '
    if (known.some((value,i)=>i && value<known[i-1])) note += 'Check the order of the elapsed times. '
    if (Number.isFinite(actual.at(-1)) && el('minutes').value && actual.at(-1)!==el('minutes').valueAsNumber) {
      note += 'The end of the activity log differs from the recorded time to filling.'
    }
    el('timing-note').textContent = note
  }
  checkTiming()

  let saved = JSON.stringify(blank)
  const changed = ()=>JSON.stringify(get())!==saved
  const warn = event=>{
    if (changed()) {
      event.preventDefault()
      event.returnValue = true
    }
  }
  function refresh() {
    checkTiming()
    if (changed()) {
      status('Unsaved draft · Export the trial before leaving this tab.')
      window.addEventListener('beforeunload',warn)
    } else {
      status('No pending edits in this tab.')
      window.removeEventListener('beforeunload',warn)
    }
  }
  sheet.addEventListener('input',refresh)
  function fill(snapshot) {
    for (const node of fields) node.value = snapshot[node.id]
    saved = JSON.stringify(get())
    el('entries').dispatchEvent(new Event('input',{bubbles:true}))
  }
  // Intercept the original reset before it can clear a draft.
  el('clearLog').addEventListener('click',event=>{
    event.stopImmediatePropagation()
    if (!changed() || confirm('Clear unsaved trial entries from this tab?')) {
      fill(blank)
      status('Cleared this tab. Exported copies are unchanged.')
    }
  },true)
  const version = 'trial-record/1'
  el('save-local').onclick = () => {
    const bad = fields.find(node=>!node.checkValidity() || (node.type==='number' && Math.abs(node.valueAsNumber)>1e9))
    if (bad) {
      const panel = bad.closest('details')
      if (panel) panel.open = true
      bad.focus()
      bad.reportValidity()
      status('Check the highlighted field before exporting.')
      return
    }
    const entries = get()
    downloadLocal('trial-record.json',{version,kind:'Draft only. A signed independent review is required.',entries})
    saved = JSON.stringify(entries)
    refresh()
    status('Trial draft exported. The separate PDF and instrument files are unchanged.')
  }
  el('load-local').onclick = ()=>local.click()
  local.onchange = async () => {
    const [file] = local.files
    local.value = ''
    if (!file) return
    try {
      if (file.size>1000000) throw Error()
      const data = JSON.parse(await file.text())
      const entries = data?.entries
      if (data?.version!==version || !entries || Object.keys(entries).length!==fields.length) throw Error()
      for (const control of fields) {
        const value = entries[control.id]
        const probe = control.cloneNode(true)
        if (typeof value!=='string' || value.length>(probe.maxLength>0 ? probe.maxLength : 64)) throw Error()
        probe.value = value
        if (probe.value!==value || !probe.checkValidity() ||
          (probe.type==='number' && Math.abs(probe.valueAsNumber)>1e9)) throw Error()
      }
      if (changed() && !confirm('Replace the unsaved entries with this local draft?')) return
      fill(entries)
      status('Opened a local draft. Check each entry against the original records before use.')
    } catch {
      status('Could not open this file as a trial draft. Your current entries are unchanged.')
    }
  }
})()
