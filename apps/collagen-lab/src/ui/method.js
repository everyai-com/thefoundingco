import { icon, dialog, text, head, groupLink } from './shell.js'

const digits = n => String(n).padStart(2,'0')
const stamp = n => digits(Math.floor(n/60))+':'+digits(n%60)

export function method(data) {
  const { stages, title, series, purpose, limit, clocks, total } = data
  const tools = `<a class="btn" href="bench.html#run">${icon('book-open-text',17)} Full protocol</a>
    <button class="btn primary" id="present">${icon('presentation',17)} Present</button>`
  return head(`<span class="badge-dot"></span> ${text(series)} <span class="pill warn">Simulation only</span>`,
    text(title), text(purpose), tools) + `
  <section id="viewer" class="card" aria-label="Process walkthrough">
    <div class="showbar"><span class="eyebrow">Collagen Lab &nbsp; / &nbsp; Simulation</span>
      <b>${text(title)}</b>
      <button class="btn small" id="end-show">${icon('minimize',15)} Exit</button></div>
    <div class="instrument">
      <nav class="steps" aria-label="Stages">
        <h2 class="label">Process steps</h2>
        ${stages.map(({label,start,icon:glyph},i)=>`
          <button data-stage="${i}" ${!i ? 'aria-current="step"' : ''}>
            <span class="step-icon">${icon(glyph,17)}</span>
            <span>${text(label)}</span>${i?`<time class="mono">${stamp(start)}</time>`:''}
          </button>`).join('')}
      </nav>
      <figure class="diagram" id="equipment">
        <div class="figure-head">
          <span class="label" id="figure-no"></span>
          <button class="plain" id="magnify" aria-label="Enlarge the illustration" title="Enlarge">${icon('expand',16)}</button>
        </div>
        <div class="drawing" id="drawing">
          <img id="render" alt="" src="art/press.webp" fetchpriority="high" draggable="false">
          <div id="parts"></div>
        </div>
        <div class="angles">
          <button id="turn-left" aria-label="Rotate counterclockwise" title="Rotate left">${icon('rotate-ccw',16)}</button>
          <button id="turn-center" aria-label="Reset rotation and labels">Drag to rotate</button>
          <button id="turn-right" aria-label="Rotate clockwise" title="Rotate right">${icon('rotate-cw',16)}</button>
        </div>
        <div id="alternate"></div>
        <figcaption id="pin-note" hidden><button class="plain" aria-label="Close component information">${icon('x',16)}</button><strong></strong><p></p></figcaption>
      </figure>
      <aside class="inspector">
        <div id="stage-caption" class="eyebrow"></div>
        <h2 id="stage-title"></h2><p id="stage-intro"></p>
        <dl id="metrics"></dl>
        <div id="now" hidden><b></b><p></p></div>
        <p id="stage-note"></p>
        <button id="inspect" class="back"><span>Inspect this step</span>${icon('arrow-up-right',17)}</button>
      </aside>
    </div>
    <div class="timer">
      <div class="transport">
        <div class="buttons">
          <button class="plain" id="prev" title="Previous stage" aria-label="Previous stage">${icon('skip-back',16)}</button>
          <button id="play" class="round" aria-label="Play walkthrough" title="Play walkthrough">${icon('play',19)}${icon('pause',19)}</button>
          <button class="plain" id="next" title="Next stage" aria-label="Next stage">${icon('skip-forward',16)}</button>
        </div>
        <div class="clock-display" aria-label="Elapsed time">
          <b id="elapsed">00:00</b> <span>/ ${stamp(total)}</span>
        </div>
        <label class="rate"><select id="rate" aria-label="Playback speed">
          <option value="1">1 min/s</option><option value="5" selected>5 min/s</option>
          <option value="10">10 min/s</option><option value="20">20 min/s</option></select></label>
      </div>
      <div class="timeline">
        <div class="lane axis"><span>Elapsed</span><div>
        ${Array.from({length:7},(_,h)=>`<span style="left:${h*100/6}%">${h}h</span>`).join('')}</div></div>
        ${clocks.map(({name,blocks})=>`<div class="lane"><span>${name}</span><div class="track">
          ${blocks.map(([a,b,label,group])=>`<button class="${group}" data-minute="${a}" title="${label} · ${a}–${b} min" aria-label="${label} from minute ${a} to ${b}" style="left:${a*100/limit}%;width:${(b-a)*100/limit}%">
            <span>${b-a>=45 ? label : b-a >= 20 ? label.replace('Exchange ','E').replace(' (A)','').replace(' (B)','').replace('Clarify A','A').replace('Clarify B','B') : ''}</span>
          </button>`).join('')}
        </div></div>`).join('')}
        <div class="seek">
          <input type="range" id="minute" min="0" max="${total}" step="1" value="0" aria-label="Elapsed minutes" style="width:${100*total/limit}%">
          <i id="pointer"></i>
        </div>
      </div>
    </div>
  </section>
  <div class="viewer-foot">
    <span>${icon('info',15)} Planned times. Filled samples require separate quality review.</span>
    <button id="clock-list" class="back">${icon('list-ordered',16)} Minute-by-minute log</button>
  </div>
  <section id="results">
    <div class="subheading"><div><h2>What reaches the vials?</h2>
      <p>${text(data.results.screens)}</p></div>
      <a class="back" href="simulation.html">Change assumptions ${icon('arrow-right',16)}</a>
    </div>
    <div class="card yield">
      <div id="vial-summary"></div>
      <div class="result-block"><span class="label">${text(data.results.summary)}</span>
        <div class="big-value" id="sample-mass"></div>
        <p class="muted">On the assumed tissue weights, that projects to <b id="per-kg"></b> of wet feet. ${text(data.results.comparison)}</p>
        <a class="back" href="yield.html#yield">Check the yield basis ${icon('arrow-up-right',16)}</a>
      </div>
    </div>
  </section>
  <div class="subheading"><h2>Inspect the evidence</h2></div>
  <div class="link-grid">
    ${groupLink('bench.html#fixture','ruler','Equipment and procedure','Dimensions, liquids and the full run sheet')}
    ${groupLink('verify.html','scan-line','Check the claims','Thermal values, lab figures and model checks')}
    ${groupLink('library.html','library','Explore the research','Methods, costs, structures and source files')}
  </div>
  <p class="help boundary">${text(data.disclaimer)}</p>
  ${dialog('detail','Stage details','<div id="detail-body"></div>','wide-dialog')}
  ${dialog('event-list','Planned handoffs',`<p class="help">Jump to a change in activity. The windows are time allowances. A single minute inside a window does not imply a measured intermediate.</p>
    <div class="events">${data.events.map(e=>`
       <button data-minute="${e.start}"><span class="mono">${stamp(e.start)}${e.end!==e.start?'–'+stamp(e.end):''}</span>
       <span><strong>${text(e.title)}</strong><small>${text(e.detail)}</small></span>${icon('arrow-right',14)}</button>`).join('')}</div>`, 'wide-dialog')}
  ${dialog('enlarged','Apparatus',`<div class="enlarged-image"><img alt=""></div>
    <div class="enlarged-actions">
       <button class="btn" id="less">${icon('zoom-out')}<span>Zoom out</span></button>
       <button class="btn" id="more">${icon('zoom-in')}<span>Zoom in</span></button>
    </div>`,'photo-dialog')}
  <script type="application/json" id="timing">${JSON.stringify(data).replaceAll('<','\\u003c')}</script>`
}
