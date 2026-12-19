import { icon, text, dialog, head, groupLink, printButton } from './shell.js'

export function verify(data) {
  const {name, source, base, figures, evidence, attribution, melt, signal, modelChecks, trial} = data
  const tableRow = ([key,tag,note,link,action])=>
    `<div><div><h3>${text(key)}</h3><span>${text(tag)}</span></div>
    <p>${text(note)}</p><a class="back" href="${text(link)}">${text(action)} ${icon('arrow-up-right',15)}</a></div>`
  return head('Evidence review','What can we reproduce?',
    'Separate reported measurements from the independent design. Check the arithmetic, examine the figures and identify the records needed for replication.',
    printButton + `<a class="btn primary" href="#checks">${icon('list-checks',17)} Model checks</a>`) +
  `<nav class="jump-row"><a href="#claims">Claims</a><a href="#batches">Nine batches</a>
    <a href="#figures">Original figures</a><a href="#checks">Model checks</a><a href="#pending">Missing evidence</a></nav>
  <h2 class="subheading" id="claims">Claim by claim</h2>
  <section class="card claim-list">${evidence.map(tableRow).join('')}</section>
  <div class="subheading"><div><h2 id="batches">Recalculate the nine reported results</h2>
    <p>${text(attribution)} <a href="${text(source)}">Company evidence ↗</a></p></div>
    <a class="btn" href="files/observations.csv" download>${icon('download',16)} Reported values</a>
  </div>
  <section class="card audit">
    <div class="audit-top">
      <div class="picker" aria-label="Reported variable">
        <button class="btn" data-series="melt" aria-pressed="true">Fitted melt</button>
        <button class="btn" data-series="signal" aria-pressed="false">CD signal</button>
      </div>
      <span class="pill" id="basis" role="status">As supplied</span>
    </div>
    <div class="audit-layout">
      <div class="stats-view">
        <div class="stats" aria-live="polite">
          ${['Mean','Sample SD','CV','Range'].map((title,i)=>`<div><span class="label">${title}</span><strong id="stat-${i}">—</strong></div>`).join('')}
        </div>
        <svg id="dot-chart" role="img" aria-label="Individual observations and the mean"></svg>
        <div class="plot-legend"><span>Value</span><span>Mean</span><span>Mean ± one sample SD</span></div>
        <p id="interpret" class="help"></p>
      </div>
      <div class="data-entry">
        <p class="help">Edit a value to test its influence. Changes stay in this tab.</p>
        <table><thead><tr><th>No.</th><th>Value</th><th>Δ mean</th><th>Δ²</th></tr></thead>
          <tbody id="entered"></tbody></table>
        <div class="audit-top"><button id="reset-input" class="back">${icon('rotate-ccw',14)} Reset both</button>
          <button id="export-input" class="back">${icon('download',14)} Export CSV</button></div>
      </div>
    </div>
    <details id="statistics"><summary>Show the calculation and interpretation limits</summary>
      <p id="arithmetic" class="mono"></p>
      <p>Subtract the mean from each value to obtain its deviation, Δ. Sum the squared deviations, divide by eight and take the square root for the sample standard deviation. The coefficient of variation is 100 × SD ÷ mean for a positive average. Calculations use unrounded intermediates. Displayed values are rounded.</p>
      <p>The spread of nine fitted values measures variation in the listed summaries. It cannot establish independent batches, fit quality, comparable thermal behaviour or an acceptance limit. The coefficient calculated on °C follows the company convention and changes with the temperature scale.</p>
      <a href="decision.html#correction">Read the update to the earlier diligence</a>
    </details>
  </section>
  <div class="subheading"><div><h2 id="figures">Original laboratory figures</h2>
    <p>Images from <a href="${text(source)}">${text(name)}’s evidence page ↗</a>. Select a figure to enlarge the published image. The original instrument data and authenticated lot files were unavailable.</p></div></div>
  <section class="gallery">
    ${figures.map(([id,title,tag,caption,limits],i)=>`
      <article class="figure card">
        <button data-enlarge="${i}" aria-label="Enlarge ${text(title)}"><img loading="lazy" alt="${text(title)}" src="figures/${id}.png"><span>${icon('expand',17)}</span></button>
        <div><span class="label">${text(tag)}</span><h3 id="figure-${i}">${text(title)}</h3>
          <p>${text(caption)}</p>
          <details><summary>How to verify</summary><p>${text(limits)}</p></details>
          <a class="back" href="${text(base+id)}.png">Published ${text(title)} ${icon('arrow-up-right',14)}</a></div>
      </article>`).join('')}
  </section>
  <div class="subheading"><div><h2 id="checks">Replay the bench calculations</h2>
    <p>The browser rebuilds each of the ${modelChecks.tested.toLocaleString('en-US')} starting schedules and compares it with the downloadable table. It also checks the time, mass balance and screening rules. These tests verify the software. No laboratory run is implied.</p></div>
    <button class="btn primary" id="run-checks">${icon('play',15)} Run checks</button>
  </div>
  <section class="card replay">
    <div id="replay-output" role="status">Ready to run locally. The schedule file is about 3.6 MB.</div>
    <div id="replay-list"></div>
    <div class="actions-top">
      <a class="btn" href="files/grid.csv" download>${icon('table-2',15)} Schedules</a>
      <a class="btn" href="files/trials.zip" download>${icon('file-code-2',15)} Independent calculation</a>
      <button class="btn" id="save-checks" disabled>${icon('download',15)} Check results</button>
    </div>
    <p class="help">The separate Python calculation uses a matrix exponential to check the release model. Its saved transcript also covers 350 stress cases. The browser uses the JavaScript model and compares numbers to within 10⁻⁸ in their stated units. <a href="simulation.html#equations">Equations</a> · <a href="library.html#downloads">File checksums</a></p>
  </section>
  <div class="subheading"><h2 id="pending">What would establish replication?</h2></div>
  <div class="verify-links">
    ${groupLink('yield.html#request','mail','Request original records','Unsent draft for the founder')}
    ${groupLink('yield.html#plan','layers','Compare matching lots','Test the same material and endpoint')}
    ${groupLink('record.html#checks','clipboard-check','Review the results','Identity, structure, safety and release')}
  </div>
  ${dialog('large-figure','Evidence figure',`
    <div class="zoom-window"><img alt=""></div>
    <div class="audit-top"><button class="btn" id="out">${icon('zoom-out',16)} Zoom out</button>
      <span class="mono" id="scale"></span>
      <button class="btn" id="in">${icon('zoom-in',16)} Zoom in</button></div>
    <p id="zoom-info" class="help"></p>`,'evidence-dialog')}
  <script type="application/json" id="audit-data">${JSON.stringify({melt,signal,modelChecks,trial}).replaceAll('<','\\u003c')}</script>`
}
