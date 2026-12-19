// The editable observations and the fixed regression checks are independent.
;(() => {
  const el = id => document.getElementById(id)
  const set = (id,value) => { el(id).textContent = value }
  const supplied = JSON.parse(el('audit-data').textContent)
  const {screens,reference} = supplied.trial
  const series = ['melt','signal']
  const digits = (v,d=4) => Number(v).toFixed(d)
  const fresh = () => Object.fromEntries(series.map(key=>[key,supplied[key].map(String)]))
  let active = 'melt', values = fresh(), current
  const chart = el('dot-chart')

  function graph() {
    if (!current) {
      chart.replaceChildren()
      chart.setAttribute('aria-label','Enter all values to plot the observations.')
      return
    }
    const {samples,mean,sd} = current
    const width = Math.max(290,Math.round(chart.clientWidth)), height = width<500 ? 245 : 290
    const left = 65, right = width-20, bottom = height-35
    const range = Math.max(.1,...samples.map(v=>Math.abs(v-mean)),sd)*1.15
    const x = i => left+i*(right-left)/(samples.length-1)
    const y = v => (18+bottom)/2-(v-mean)*(bottom-18)/(2*range)
    const label = active==='melt'?'Fitted midpoint in degrees Celsius':'CD signal in unconfirmed units'
    chart.setAttribute('viewBox','0 0 '+width+' '+height)
    chart.setAttribute('aria-label',label+' in supplied order. Mean '+digits(mean)+'. Values '+samples.join(', ')+'.')
    let svg = '<rect x="'+(left-10)+'" y="'+y(mean+sd)+'" width="'+(width-left)+'" height="'+(y(mean-sd)-y(mean+sd))+'" fill="var(--tint)"/>'
    for (const mark of [-1,-.5,0,.5,1]) {
      const value = mean+mark*range
      const yy = y(value)
      svg += `<path d="M${left-10} ${yy}H${width-10}" fill="none" stroke="var(${mark?'--line':'--main'})" stroke-dasharray="${mark?'none':'5 4'}"/>
        <text x="${left-17}" y="${yy+4}" text-anchor="end">${digits(value,range<5 ? 2 : 0)}</text>`
    }
    for (const [i,value] of samples.entries()) {
      svg += `<text x="${x(i)}" y="${bottom+23}" text-anchor="middle">${i+1}</text>
       <circle cx="${x(i)}" cy="${y(value)}" r="6.5" fill="var(--main)" stroke="var(--card)" stroke-width="2">
        <title>Observation ${i+1} · ${value}</title></circle>`
    }
    chart.innerHTML = svg
  }
  const rendered = () => [...el('entered').querySelectorAll('input')]
  function calculate() {
    const melt = active === 'melt'
    const inputs = rendered()
    values[active] = inputs.map(node=>node.value)
    const samples = inputs.map(node=>node.valueAsNumber)
    const rows = [...el('entered').rows]
    const valid = inputs.every(node=>node.validity.valid && Number.isFinite(node.valueAsNumber))
    const changed = samples.some((n,i)=>n!==supplied[active][i])
    set('basis',!valid?'Incomplete':changed?'Edited scenario':'As supplied')
    el('basis').classList.toggle('warn',changed)
    el('export-input').disabled = !valid
    if (!valid) {
      current = null
      set('interpret','Enter all nine numbers between −1,000 and 1,000 to recalculate.')
      set('arithmetic','Waiting for nine valid values.')
      for (const row of rows) row.cells[2].textContent = row.cells[3].textContent = '—'
      for (let i=0;i<4;i++) set('stat-'+i,'—')
      return graph()
    }
    const n = samples.length, sum = samples.reduce((s,v)=>s+v,0), mean = sum/n
    const ss = samples.reduce((s,v)=>s+(v-mean)**2,0)
    const sd = Math.sqrt(ss/(n-1)), cv = 100*sd/mean
    current = { samples, mean, sd }
    set('stat-0',digits(mean)+(melt?' °C':''))
    set('stat-1',digits(sd)+(melt?' °C':''))
    set('stat-2',mean>0 && Number.isFinite(cv) ? digits(cv)+'%' : '—')
    set('stat-3', Math.min(...samples)+' – '+Math.max(...samples))
    for (const [i,row] of rows.entries()) {
      const d = samples[i]-mean
      row.cells[2].textContent = digits(d)
      row.cells[3].textContent = digits(d*d)
    }
    set('interpret',changed ? 'This scenario uses edited values. Reset both series for the supplied summaries.' :
      melt ? 'The supplied mean and sample SD round to '+digits(mean,2)+' ± '+digits(sd,2)+' °C. The coefficient of variation rounds to '+digits(cv,2)+'%. This checks the summary arithmetic only.' :
      'CD refers to circular dichroism. Confirm the units, wavelength and normalization before interpreting this series. The signal cannot be read as a helix percentage.')
    set('arithmetic','Mean = '+digits(sum,5)+' ÷ '+n+' = '+digits(mean,5)+'. SD = √('+digits(ss,6)+' ÷ '+(n-1)+') = '+digits(sd,5)+'.')
    graph()
  }
  function show(key) {
    active = key
    for (const btn of document.querySelectorAll('[data-series]')) {
      btn.setAttribute('aria-pressed',btn.dataset.series===key)
    }
    const name = key==='melt' ? 'Melt °C' : 'CD signal'
    el('entered').innerHTML = values[key].map((v,i)=>`<tr><th scope="row">${i+1}</th>
      <td><input type="number" aria-label="${name}, observation ${i+1}" inputmode="decimal" step="any" min="-1000" max="1000" required autocomplete="off"></td><td></td><td></td></tr>`).join('')
    rendered().forEach((node,i)=>{node.value=values[key][i]})
    calculate()
  }
  for (const btn of document.querySelectorAll('[data-series]')) btn.onclick = ()=>show(btn.dataset.series)
  el('reset-input').onclick = () => { values=fresh(); show(active) }
  el('entered').oninput = calculate
  el('export-input').onclick = () => {
    if (!current) return
    const { samples, mean } = current
    const rows = samples.map((v,i)=>[i+1,supplied[active][i],v,v-mean,(v-mean)**2].join(','))
    downloadLocal(active+'-analysis.csv',['position,supplied,scenario,deviation,deviation_squared',...rows].join('\r\n'))
  }
  show(active)
  new ResizeObserver(graph).observe(chart.parentElement)

  const modal = el('large-figure'), frame = modal.querySelector('.zoom-window'), img = frame.querySelector('img')
  let scale
  function zoom(factor) {
    const [x,y] = [(frame.scrollLeft + frame.clientWidth/2)/frame.scrollWidth,(frame.scrollTop + frame.clientHeight/2)/frame.scrollHeight]
    scale = factor
    img.style.width = (factor*100)+'%'
    frame.scrollLeft = x*frame.scrollWidth-frame.clientWidth/2
    frame.scrollTop = y*frame.scrollHeight-frame.clientHeight/2
    set('scale',factor*100+'%')
    el('out').disabled = factor<=1
    el('in').disabled = factor>=4
  }
  for (const btn of document.querySelectorAll('[data-enlarge]')) btn.onclick = () => {
    const thumb = btn.querySelector('img')
    img.src = thumb.src
    img.alt = thumb.alt
    set('large-figure-title',thumb.alt)
    set('zoom-info',btn.closest('article').querySelector('p').textContent)
    modal.showModal()
    modal.scrollTop = 0
    zoom(1)
    frame.scrollTo(0,0)
  }
  el('out').onclick = ()=>zoom(scale-.5)
  el('in').onclick = ()=>zoom(scale+.5)

  const expected = supplied.modelChecks, run = el('run-checks'), save = el('save-checks')
  const near = (a,b) => Math.abs(a-b)<=1e-8
  const tick = () => new Promise(resolve=>setTimeout(resolve,0))
  let results
  function report(label,description,pass) {
    results.push({label,description,pass})
    const row = document.createElement('div')
    const title = document.createElement('strong'), detail = document.createElement('span'), state = document.createElement('span')
    title.textContent = label
    detail.textContent = description
    state.textContent = pass ? 'Match' : 'Review'
    state.className = 'pill'+(pass?'':' warn')
    row.append(title,detail,state)
    el('replay-list').append(row)
  }
  async function replayGrid() {
    const response = await fetch('files/grid.csv')
    if (!response.ok) throw Error()
    const rows = (await response.text()).trim().split(/\r?\n/).slice(1)
    const unique = new Set()
    let mismatches = 0, maxGap = 0, best = 0, onTime = 0, atTarget = 0
    // Fixed schema. Entries are numeric and the four flags use True / False.
    for (const [i,line] of rows.entries()) {
      const items = line.split(',').map(cell=>cell==='True'?1:cell==='False'?0:cell.trim()?Number(cell):NaN)
      const [t,second,bath] = items, v = items.slice(3,7)
      if (items.length!==29 || items.some(v=>!Number.isFinite(v)) || t<30 || t>120 || t%5 ||
        second!==150-t || bath<0 || bath>6 || bath%1 || v.some(a=>![1,2,4].includes(a))) throw Error()
      unique.add([t,bath,...v].join())
      const x = simulate({...recipe,t,bath,v})
      const {end} = x.time
      const out = [end,x.mg,x.screenMg,x.gross,x.qualified,Number(end<=expected.deadline),
        ...x.cuts.flatMap(c=>[c.fill,c.c,c.purity,Number(c.check)])]
      if (out.some((value,j)=>!near(value,items[j+7]))) mismatches++
      const gap = Math.abs(x.access - x.residue - x.preLoss - x.qc - x.gross)
      maxGap = Math.max(maxGap,gap)
      if (end<=expected.deadline) {
        best = Math.max(best,x.qualified)
        onTime++
        if (x.qualified>=expected.goal) atTarget++
      }
      if (i%1200===0) {
        set('replay-output','Replaying '+i.toLocaleString()+' of '+rows.length.toLocaleString()+' schedules…')
        await tick()
      }
    }
    const complete = rows.length===expected.tested && unique.size===rows.length
    report('Schedule table',unique.size.toLocaleString()+' unique schedules · '+mismatches+' rows with differences',complete&&!mismatches)
    report('Type I balance','Largest absolute gap '+maxGap.toExponential(2)+' g/kg across all schedules',complete&&near(maxGap,0))
    const ranked = search(recipe)
    report('Six-hour filter',onTime.toLocaleString()+' fit the clock · '+atTarget+' also reach the mass target',
      complete && ranked.tested===expected.tested && onTime===expected.eligible && atTarget===expected.reach &&
      ranked.eligible===onTime && ranked.reach===atTarget)
    report('Best passing mass',digits(best)+' g/kg across schedules meeting the deadline',
      complete && near(best,ranked.best?.y) && near(+digits(best),expected.best))
  }
  run.onclick = async () => {
    run.disabled = save.disabled = true
    results = []
    set('replay-output','Checking the first run…')
    el('replay-list').replaceChildren()
    try {
      const x = simulate(recipe)
      const {end,serial,saving} = x.time
      report('Activity overlap',end+' min to fill · '+serial+' min in sequence · '+saving+' min saved',
        end===expected.minutes && serial===expected.serial && end+saving===serial)
      report('Vial screens',digits(x.mg,2)+' mg filled · '+digits(x.screenMg,2)+' mg passing · '+digits(x.qualified,2)+' g/kg extrapolated',
        near(x.mg,expected.mg) && near(x.screenMg,expected.screen) && near(x.qualified,expected.qualified) &&
        x.cuts.every((c,i)=>c.check===expected.passing[i] && c.check===(c.c>=screens.c && c.purity>=screens.share)))
      const [high,low] = reference.take.map(take=>simulate({...recipe,...reference,take}).qualified)
      report('Filter sensitivity',digits(high,2)+' g/kg at '+reference.take[0]+'% · '+digits(low,2)+' g/kg at '+reference.take[1]+'% per step',
        near(high,expected.high) && near(low,expected.low))
      await replayGrid()
      set('replay-output',results.filter(r=>r.pass).length+' of '+results.length+' model checks matched. Laboratory results remain unverified.')
    } catch {
      report('Replay incomplete','Could not check every row. Retry or use the independent calculation package.',false)
      set('replay-output','Incomplete check')
    } finally {
      run.disabled = save.disabled = false
    }
  }
  save.onclick = ()=>downloadLocal('model-checks.json',{scope:'Numerical checks only',inputs:recipe,results})
})()
