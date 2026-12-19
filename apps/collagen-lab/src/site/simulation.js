// Observe the original calculator. All values below come from its exact,
// unrounded state, including the material carried into a second draw.
;(() => {
  const el = id=>document.getElementById(id)
  const assumptions = JSON.parse(el('trial-data').textContent)
  const { load, charge, total, firstVolume, clarify, reserve, extra, volumeFactor, screens } = assumptions
  const trace = el('model-trace')
  const save = document.querySelector('[data-save-run]')
  const initial = simulate(recipe)
  let latest
  const url = new URL(location.href)
  const plan = url.searchParams.get('plan')
  const selected = url.searchParams.get('draw')
  let draw = /^[0-3]$/.test(selected ?? '') ? Number(selected) : 0
  let readPlan = false
  const keys = Object.keys(recipe).filter(k=>k!=='v')
  const order = [...keys,...tracks.map((t,i)=>'v'+i)]
  const fields = p => keys.map(k=>p[k]).concat(p.v)
  const equal = (a,b)=>String(fields(a))===String(fields(b))
  const fmt = n => n===0?'0':Math.abs(n)<.00005 ? n.toExponential(2) : Number(n.toFixed(4)).toString()
  const pct = n => fmt(n*100)+'%'
  const delta = n => (n>0?'+':'')+fmt(n)
  const titleCase = name => name.replace(/^./,c=>c.toUpperCase())
  const status = document.createElement('p')
  status.className = 'note'
  el('scenario').after(status)
  trace.innerHTML = `
    <h2 id="draw-math">Trace a draw</h2>
    <p>Follow the mass of soluble Type I from the tissue through each filter and into a vial. Change any setting above to recalculate every step.</p>
    <div class="actions" id="pick-draw" role="group" aria-label="Draw to trace">
      ${tracks.map((name,i)=>`<button type="button" data-draw="${i}">${name}</button>`).join('')}
    </div>
    <div class="trace-stats"></div>
    <p id="trace-note"></p>
    <table class="trace-table"><thead><tr><th>Step</th><th>Calculation</th><th>Type I, mg</th></tr></thead>
    <tbody id="trace-rows"></tbody></table>
    <div id="trace-terms"></div>
    <p class="note">The table rounds intermediate results. The simulator uses the full numbers. Export data includes the inputs, all four traces and the balance as JSON. The shared link reproduces the selected simulation.</p>`
  const buttons = [...trace.querySelectorAll('[data-draw]')]
  function breakdown(p,x,i) {
    const j = i>>1, k = i%2
    const u = x.tissue[j], c = x.cuts[i], pull = u.pulls[k], prev = u.pulls[k-1]
    const t = k ? total-p.t : p.t
    const tau = j ? p.deepHalf : p.skinHalf
    const start = prev ? prev.bound+prev.liquid : u.n
    const free0 = prev ? prev.liquid : 0
    const W = p.hold+charge-p.bath, z = 1+p.back/W, fraction = u.carry
    const factor = 2**(-t*z/tau), eq = start/z
    const free = pull.raw+pull.liquid
    const first = free*(1-p.hold/W), rinse = pull.raw-first
    const stages = [
      ['Available at entry',k ? fmt(prev.bound)+' bound + '+fmt(prev.liquid)+' in liquid' :
        load+' g × '+(j?p.deep:p.skin)+' mg/g',start],
      ['In liquid after '+t+' min',fmt(eq)+' + ('+fmt(free0)+' − '+fmt(eq)+') × '+fmt(factor),free],
      ['Left bound',fmt(start)+' − '+fmt(free),pull.bound],
      ['First drain',fmt(free)+' × (1 − '+fmt(p.hold)+' / '+fmt(W)+')',first],
      ['Reserved rinse',fmt(free-first)+' × '+p.rinse+'% × '+p.bath+' / '+fmt(p.hold+p.bath),Math.max(0,rinse)],
      ['Liquid in pocket',fmt(free)+' × '+fmt(fraction),pull.liquid],
      ['Total collected',fmt(free)+' × (1 − '+fmt(fraction)+')',c.raw],
      ['After clarification',fmt(c.raw)+' × '+pct(clarify),c.raw*clarify]
    ]
    let left = c.raw*clarify
    for (const step of ['Concentrate','Exchange 1','Exchange 2']) {
      stages.push([step,fmt(left)+' × '+p.take+'%',left*=p.take/100])
    }
    const halvings = Math.log2(firstVolume/c.v)
    if (halvings) stages.push(['Extra concentration',fmt(left)+' × '+pct(extra)+' for each of '+halvings+' halvings',c.conc])
    const filledVolume = p.split*(c.v-reserve)
    const small = pull.small*clarify*(c.v/volumeFactor)**(p.pass/100)
    stages.push(['Sampling and loss',fmt(c.conc)+' × '+reserve+' / '+c.v,c.qc],
      ['Available at fill',fmt(c.conc)+' − '+fmt(c.qc),c.fill])
    return { name:tracks[i], contactMinutes:t, timeFactor:factor, equilibriumMg:eq, boundMg:pull.bound,
      liquidLeftMg:pull.liquid, accessibleMg:start, holdFraction:fraction, bathMl:W, bindingFactor:z, filledVolume,
      smallResidualMg:small, otherBoundMg:c.conc*u.co, tissueWeight:u.w, steps:stages }
  }
  function paint() {
    if (!latest) return
    const {settings:p,outputs:x,traces} = latest
    const b = traces[draw], c = x.cuts[draw]
    const { steps, filledVolume, bindingFactor, timeFactor, equilibriumMg, tissueWeight, smallResidualMg, otherBoundMg } = b
    buttons.forEach((btn,i)=>btn.setAttribute('aria-pressed',draw===i))
    const tiles = [['Net fill',fmt(c.fill)+' mg'],['Liquid',fmt(filledVolume)+' mL'],['Type I',fmt(c.c)+' mg/mL'],['Protein share',fmt(c.purity)+'%']]
    trace.querySelector('.trace-stats').innerHTML = tiles.map(([label,value])=>`<div>${label}<b>${value}</b></div>`).join('')
    const misses = [c.c<screens.c?'concentration':'',c.purity<screens.share?'protein share':''].filter(Boolean)
    el('trace-note').textContent = b.name+' '+(c.check ? 'clears both preliminary screens.' : 'falls below the target for '+misses.join(' and ')+'.')+
      ' The calculation totals '+p.split+' device'+(p.split===1?'':'s')+'. All material remains on hold.'
    el('trace-rows').innerHTML = steps.map(([label,calc,value])=>
      '<tr><th scope="row">'+label+'</th><td>'+calc+'</td><td>'+fmt(value)+'</td></tr>').join('')
    el('trace-terms').innerHTML = `
      <p><b>Release.</b> Liquid volume W = ${p.hold} + ${charge} − ${p.bath} = ${fmt(b.bathMl)} mL.
        The binding factor Z = 1 + ${p.back} / ${fmt(b.bathMl)} = ${fmt(bindingFactor)}. The equilibrium liquid mass M/Z is
        ${fmt(equilibriumMg)} mg. The time factor 2<sup>−tZ/τ</sup> is ${fmt(timeFactor)}. The pocket retains
        ${pct(b.holdFraction)} of the dissolved mass. <a href="#equations">Full equations</a></p>
      <p><b>Protein share.</b> Before the sampling allowance, ${fmt(c.conc)} mg of Type I travels with
        ${fmt(otherBoundMg)} mg of co-retained protein and ${fmt(smallResidualMg)} mg of smaller protein.
        ${c.conc+c.other?'Dividing Type I by '+fmt(c.conc+c.other)+' mg of total protein gives '+fmt(c.purity)+'%.':'The empty fraction fails the protein screen.'}</p>
      <p><b>Scale.</b> ${fmt(c.fill)} mg × ${fmt(tissueWeight)} g of tissue per wet kg ÷ (${load} g loaded × 1,000 mg/g)
        gives ${fmt(c.g)} g/kg. Of that, ${fmt(c.eligible)} g/kg counts toward the screened projection.</p>`
    if (readPlan) {
      const link = new URL(location.href)
      if (draw || link.hash==='#model-trace') link.searchParams.set('draw',draw)
      else link.searchParams.delete('draw')
      if (equal(p,recipe)) link.searchParams.delete('plan')
      else link.searchParams.set('plan',fields(p).join(','))
      history.replaceState(null,'',link)
    }
    status.textContent = 'Change from the first run across all draws · '+delta(x.time.end-initial.time.end)+
      ' min · '+delta(x.screenMg-initial.screenMg)+' mg passing · '+delta(x.qualified-initial.qualified)+' g/kg passing'
  }
  window.addEventListener('simulation:result',event=>{
    const { settings, outputs } = event.detail
    const traces = tracks.map((_,i)=>breakdown(settings,outputs,i))
    latest = {settings,outputs,traces}
    paint()
  })
  buttons.forEach((btn,i)=>{btn.onclick = ()=>{draw=i; paint()}})
  save.addEventListener('click',()=> {
    if (!latest) return
    const labels = Object.fromEntries(order.map(key=>[key,
      titleCase(el(key).labels[0].firstChild.textContent.trim())]))
    downloadLocal('simulation.json',{kind:'Independent simulation, no physical measurements',labels,assumptions,
      units:{steps:'Type I mg',time:'min',filledVolume:'mL',mass:'mg',concentration:'mg/mL',projection:'g/kg wet input'},...latest})
  })

  // Restore only validated numeric controls. Trial entries are never in the URL.
  document.addEventListener('DOMContentLoaded',()=>{
    readPlan = true
    if (!plan) return
    const input = plan.split(',')
    if (input.length!==order.length || !input.every((value,i)=>{
      const copy = el(order[i]).cloneNode(true)
      copy.value = value
      return /^\d+(\.\d+)?$/.test(value) && copy.value===value && copy.checkValidity()
    })) {
      status.textContent = 'The shared settings are invalid. Showing the first run.'
      return
    }
    const options = Object.fromEntries(keys.map((key,i)=>[key,+input[i]]))
    options.v = input.slice(keys.length).map(Number)
    window.dispatchEvent(new CustomEvent('simulation:restore',{detail:options}))
  })
})()
