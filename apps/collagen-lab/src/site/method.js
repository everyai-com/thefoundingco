// The timelines describe the fixed first trial. The simulator has its own settings.
;(() => {
  const el = id => document.getElementById(id)
  const { stages, total, limit, events, illustrations, disclaimer } = JSON.parse(el('timing').textContent)
  const two = x => String(x).padStart(2,'0')
  const format = n => two(Math.floor(n/60)) + ':' + two(n%60)
  const place = n => Math.min(total,Math.max(0,Math.round(n)))
  const stageButtons = [...document.querySelectorAll('[data-stage]')]
  const figure = el('equipment')
  const drawing = el('drawing')
  const picture = el('render')
  const pin = el('pin-note')
  const views = {
    press:['closed','holes'], holes:['press','closed'], closed:['press','holes'],
    contact:['baths'], baths:['contact'], rotor:['clarify','filter'],
    clarify:['rotor','filter'], filter:['rotor','clarify']
  }
  const cache = new Map()
  function warm(src) {
    if (!cache.has(src)) {
      const img = new Image()
      img.src = src
      cache.set(src,img)
    }
    return cache.get(src)
  }

  let stage = -1, time = 0, event, scene, angle = 0, dragging, frame, playing = false
  const frameSrc = n => 'art/' + (n === 0 ? 'press' : 'spin'+two(n)) + '.webp'
  function preloadSpin() {
    for (let i=1;i<20;i++) warm(frameSrc(i))
  }
  function rotate(value) {
    if (scene!=='press') return
    preloadSpin()
    angle = (value % 20 + 20) % 20
    const img = warm(frameSrc(angle))
    const update = () => {
      if (scene !== 'press' || img !== cache.get(frameSrc(angle))) return
      picture.src = img.src
      el('parts').hidden = angle !== 0
      el('turn-center').textContent = angle ? 'Reset view' : 'Drag to rotate'
    }
    if (img.complete) update()
    else img.onload = update
    closePin()
  }

  drawing.addEventListener('pointerdown',e=>{
    if (scene !== 'press' || e.target.closest('button')) return
    preloadSpin()
    if (e.button !== 0) return
    drawing.setPointerCapture(e.pointerId)
    dragging = [angle,e.clientX]
  })
  drawing.addEventListener('pointermove',e=>{
    if (dragging) rotate(dragging[0] + Math.round((e.clientX-dragging[1])/17))
  })
  drawing.addEventListener('lostpointercapture',()=>{dragging = undefined})
  el('turn-left').onclick = () => rotate(angle-1)
  el('turn-right').onclick = () => rotate(angle+1)
  el('turn-center').onclick = () => rotate(0)
  function closePin() {
    pin.hidden = true
    el('parts').querySelectorAll('button').forEach(b=>b.setAttribute('aria-expanded','false'))
  }
  pin.querySelector('button').onclick = closePin

  function showView(name) {
    scene = name
    angle = 0
    closePin()
    const [label,points] = illustrations[name]
    picture.src = 'art/'+name+'.webp'
    picture.alt = label + '. Schematic. ' + points.map(p=>p[0]).join(', ')+'.'
    el('figure-no').textContent = label
    figure.dataset.view = name
    el('turn-center').textContent = 'Drag to rotate'
    el('parts').hidden = false
    el('parts').replaceChildren()
    for (const [part,x,y,side,offset,desc] of points) {
      const btn = document.createElement('button')
      btn.className = 'pin '+side
      btn.style.cssText = '--x:'+x+'%;--y:'+y+'%;--end:'+offset+'%'
      btn.setAttribute('aria-controls','pin-note')
      btn.setAttribute('aria-expanded','false')
      const target = side==='l' ? 17 : 83
      const mid = (x+target)/2
      btn.innerHTML = '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M'+target+' '+offset+' L'+mid+' '+offset+' L'+x+' '+y+'"></path></svg><i></i><span></span>'
      btn.querySelector('span').textContent = part
      btn.onclick = () => {
        pause()
        const opening = btn.getAttribute('aria-expanded') === 'false'
        closePin()
        if (!opening) return
        pin.hidden = false
        pin.classList.toggle('top',offset>56)
        pin.querySelector('strong').textContent = part
        pin.querySelector('p').textContent = desc
        btn.setAttribute('aria-expanded','true')
      }
      el('parts').append(btn)
    }
    const alt = el('alternate')
    alt.replaceChildren()
    if (stage===0 || stage===4 || stage===6 || name==='press') {
      addView(alt, name==='press' ? 'holes' : 'press', name==='press' ? 'Plate detail' : 'Exploded view')
    } else if (views[name]) {
      for (const key of views[name]) addView(alt,key,illustrations[key][0])
    }
  }

  function addView(box, key, label) {
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = label
    b.onclick = () => { pause(); showView(key) }
    box.append(b)
  }

  function renderStage(i) {
    const item = stages[i], end = stages[i+1]?.start ?? total
    stage = i
    stageButtons.forEach((b,j)=>{
      if (j===i) b.setAttribute('aria-current','step')
      else b.removeAttribute('aria-current')
    })
    const menu = stageButtons[i].parentElement
    if (menu.scrollWidth > menu.clientWidth) {
      const b = stageButtons[i].getBoundingClientRect()
      menu.scrollLeft += b.left + b.width/2 - menu.getBoundingClientRect().left - menu.clientWidth/2
    }
    el('stage-caption').textContent = i ? 'Step '+two(i)+'  /  '+item.start+'–'+end+' min' : 'How it works'
    el('stage-title').textContent = item.title
    el('stage-intro').textContent = item.body
    el('metrics').replaceChildren()
    for (const [label,value] of item.metrics) {
      const dt = document.createElement('dt'), dd = document.createElement('dd')
      dt.textContent = label
      dd.textContent = value
      el('metrics').append(dt,dd)
    }
    el('stage-note').textContent = item.note
    el('stage-note').hidden = i!==0
    el('now').hidden = !i
    el('inspect').querySelector('span').textContent = i ? 'Step details & checks' : 'Inspect the design'
    el('prev').disabled = !i
    el('next').disabled = i===stages.length-1 && time===total
  }

  function seek(n,force = false) {
    time = place(n)
    const i = n<0 ? 0 : stages.findLastIndex(s=>s.start<=time)
    const item = i ? events.findLast(e=>e.start<=time) : null
    const moved = stage!==i
    if (moved) renderStage(i)
    if (item !== event || moved || force) {
      event = item
      if (item) {
        el('now').querySelector('b').textContent = item.title
        el('now').querySelector('p').textContent = item.detail
      }
      const image = item?.scene || stages[i].scene
      if (image!==scene || moved || force) showView(image)
      const next = events[events.indexOf(event)+1]
      if (next) warm('art/'+next.scene+'.webp')
    }
    el('minute').value = time
    el('minute').setAttribute('aria-valuetext',time+' minutes, '+(item?.title||'overview'))
    el('elapsed').textContent = format(time)
    el('pointer').style.left = (time/limit*100)+'%'
    el('next').disabled = time===total
    if (time===total) pause()
    if (!playing) remember()
  }
  function remember() {
    const path = new URL(location.href)
    if (!stage) path.searchParams.delete('min')
    else path.searchParams.set('min',time)
    history.replaceState(null,'',path)
  }
  function jump(n) {
    pause()
    seek(n,true)
  }
  function pause() {
    if (!playing) return
    cancelAnimationFrame(frame)
    playing = false
    el('play').removeAttribute('data-live')
    el('play').title = 'Play walkthrough'
    el('play').setAttribute('aria-label',el('play').title)
    remember()
  }
  function togglePlay() {
    if (playing) return pause()
    if (stage===0 || time>=total) seek(0,true)
    else seek(time,true)
    playing = true
    el('play').dataset.live = 'true'
    el('play').title = 'Pause walkthrough'
    el('play').setAttribute('aria-label',el('play').title)
    let prev = performance.now(), t = time
    function step(now) {
      t += Math.min(250,now-prev) * Number(el('rate').value)/1000
      prev = now
      if (Math.floor(t)!==time) seek(Math.floor(t))
      if (playing) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
  }
  el('play').onclick = togglePlay
  el('prev').onclick = () => jump(stages[Math.max(0,stage-1)].start)
  el('next').onclick = () => jump(stages[stage+1]?.start ?? total)
  stageButtons.forEach((b,i)=>{b.onclick = ()=>jump(stages[i].start)})
  document.querySelectorAll('[data-minute]').forEach(b=>b.onclick = () => {
    b.closest('dialog')?.close()
    jump(Number(b.dataset.minute))
  })
  el('minute').oninput = e=>jump(Number(e.target.value))
  el('clock-list').onclick = () => { pause(); el('event-list').showModal() }
  el('inspect').onclick = () => {
    pause()
    const item = stages[stage]
    const log = el('detail-body')
    el('detail-title').textContent = item.label
    log.replaceChildren()
    const part = (tag,msg) => {
      const node = document.createElement(tag)
      node.textContent = msg
      log.append(node)
      return node
    }
    part('p',item.note).className = 'tip'
    for (const [label,description] of item.details) {
      part('h3',label)
      part('p',description)
    }
    const actions = part('div','')
    actions.className = 'actions-top'
    actions.innerHTML = '<a class="btn primary" href="'+item.link+'">Read full section</a><a class="btn" href="files/record.pdf" download>Trial PDF</a>'
    part('p',disclaimer).className = 'help'
    el('detail').showModal()
    el('detail').scrollTop = 0
  }
  const modal = el('enlarged')
  const large = modal.querySelector('img')
  let zoom
  function magnify(value) {
    const frame = large.parentElement
    const centerX = (frame.scrollLeft + frame.clientWidth/2) / frame.scrollWidth
    const centerY = (frame.scrollTop + frame.clientHeight/2) / frame.scrollHeight
    zoom = value
    large.style.width = zoom*100+'%'
    frame.scrollLeft = centerX*frame.scrollWidth - frame.clientWidth/2
    frame.scrollTop = centerY*frame.scrollHeight - frame.clientHeight/2
    el('less').disabled = value===1
    el('more').disabled = value===3
  }
  el('magnify').onclick = () => {
    pause()
    el('enlarged-title').textContent = illustrations[scene][0]+' · Schematic'
    large.src = picture.src
    large.alt = picture.alt
    modal.showModal()
    magnify(1)
  }
  el('less').onclick = () => magnify(zoom-.5)
  el('more').onclick = () => magnify(zoom+.5)
  const player = el('viewer')
  async function present(full) {
    player.classList.toggle('presenting',full)
    if (full) {
      try { await document.documentElement.requestFullscreen() } catch { /* CSS projection also works in webviews. */ }
      el('end-show').focus({preventScroll:true})
    } else {
      if (document.fullscreenElement) await document.exitFullscreen()
      el('present').focus({preventScroll:true})
    }
  }
  el('present').onclick = () => present(true)
  el('end-show').onclick = () => present(false)
  document.addEventListener('fullscreenchange',()=>{
    if (!document.fullscreenElement) player.classList.remove('presenting')
  })
  document.addEventListener('visibilitychange',()=>{ if(document.hidden) pause() })
  document.addEventListener('click', e => {
    if (e.target.closest('[data-share],[data-search]')) pause()
  },true)
  document.addEventListener('keydown',e=>{
    if (document.querySelector('dialog[open]')) return pause()
    if (e.key==='Escape') {
      if (!pin.hidden) closePin()
      else if (player.classList.contains('presenting')) present(false)
    }
    if (e.target.closest('select, input, textarea') || e.metaKey || e.ctrlKey || e.altKey) return
    if (e.code==='Space' && !e.target.closest('a,button')) { e.preventDefault(); togglePlay() }
    if (e.key==='ArrowLeft' || e.key==='ArrowRight') {
      e.preventDefault()
      const up = e.key === 'ArrowRight'
      if (e.shiftKey) jump(place(time+(up?1:-1)))
      else el(up ? 'next' : 'prev').click()
    }
  })

  const x = simulate(recipe)
  el('vial-summary').innerHTML = x.cuts.map((c,i)=>`<a class="vial-line" href="simulation.html?draw=${i}#model-trace">
      <b>${tracks[i]}</b>
      <span class="meter"><i class="${i>1?'other':''}" style="width:${100*c.fill/Math.max(...x.cuts.map(c=>c.fill))}%"></i></span>
      <strong>${c.fill.toFixed(2)} mg</strong>
      <span>${c.c.toFixed(2)} mg/mL</span>
      <span>${c.purity.toFixed(1)}%</span><small class="pill ${c.check?'':'warn'}">${c.check?'Pass':'Below'}</small>
    </a>`).join('')
  el('sample-mass').textContent = x.screenMg.toFixed(2) + ' mg'
  el('per-kg').textContent = x.qualified.toFixed(2)+' g/kg'
  const input = new URL(location).searchParams.get('min')
  seek(input && /^\d+$/.test(input) ? Number(input) : -1)
})()
