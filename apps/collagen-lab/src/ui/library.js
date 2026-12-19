import { icon, text, groupLink, head } from './shell.js'

export function library({studies,sources,downloads,archiveNotice}) {
  return head('Research library','Studies, sources and data',
    'Start with the evidence behind a claim or open a working model. The earlier memos are kept separately to show what changed.',
    `<button class="btn" data-search>${icon('search',16)} Search all</button>
     <a href="#downloads" class="btn primary">${icon('download',16)} Data files</a>`)+`
  <div class="jump-row"><a href="#studies">Studies</a><a href="#sources">Source register</a>
    <a href="#downloads">Downloads</a><a href="#archive">Earlier diligence</a></div>
  <div class="subheading"><div><h2 id="studies">Research and models</h2>
    <p>These studies compare different starting materials, clocks and definitions of yield. Keep the units attached to every comparison.</p></div></div>
  <section class="study-grid">${studies.map(({id,icon:glyph,title,summary,type,tags}) =>
    `<a href="${id}.html" class="study card">
      <div class="study-top"><span class="box-icon">${icon(glyph,22)}</span><span class="label">${text(type)}</span>${icon('arrow-up-right',17)}</div>
      <h3>${text(title)}</h3><p>${text(summary)}</p><span>${text(tags)}</span>
    </a>`).join('')}</section>
  <div class="subheading"><h2>Quick access</h2></div>
  <div class="quick">
  ${[
    ['comparison.html#lab','orbit','Paired 3D viewer','Rotate both structures together'],
    ['comparison.html#calc','calculator','India cost ledger','Calculate cost per accepted gram'],
    ['comparison.html#comparison','rows-3','Method table','Compare 18 approaches'],
    ['trays.html#search','list-filter','Rank the tray designs','Explore the time and yield tradeoff'],
    ['record.html#qa','clipboard-check','Quality review','Check the assay and release criteria'],
    ['yield.html#request','mail','Unsent draft','Records request for the founder']
  ].map(row=>groupLink(...row)).join('')}</div>
  <div class="subheading"><div><h2 id="sources">Source register</h2>
    <p>Each citation links to its source and the section that used it. Some publishers restrict full text. The register covers links in the studies and evidence review.</p></div>
    <a class="btn" href="files/references.csv" download>${icon('download',16)} All references</a>
  </div>
  <section class="card register">
    <div class="ref-filter"><label class="search-box">${icon('search',17)}<input type="search" id="ref-query" placeholder="Author, domain, claim or DOI" aria-label="Filter sources"></label>
    <select aria-label="Filter by chapter" id="ref-chapter"><option value="">All chapters</option></select></div>
    <p class="help" role="status" id="ref-count"></p>
    <div id="ref-list"></div>
    <div class="ref-footer"><button class="btn" id="ref-less">Previous</button><span class="mono"></span><button class="btn" id="ref-more">Next</button></div>
  </section>
  <div class="subheading"><div><h2 id="downloads">Download the underlying work</h2>
    <p>Private copies include research notes. The file checks compare bytes with this edition. They cannot verify an experimental claim.</p></div></div>
  <div class="file-grid">${downloads.map(([file,title,note,glyph])=>
    groupLink('files/'+file,glyph,title,note,'download').replace('<a ', '<a download ')).join('')}</div>
  <details class="checksum"><summary>File sizes and SHA-256 checksums</summary>
    <p class="help">Use Verify files to fetch and check the downloadable copies in this browser.</p>
    <button class="btn" id="check-files">${icon('file-check-2',16)} Verify files</button>
    <p id="file-status" role="status" class="help"></p><div id="hashes"></div>
  </details>
  <div class="subheading"><h2 id="archive">Earlier diligence</h2></div>
  <div class="caution-box">${text(archiveNotice)} <a href="decision.html#correction">Read the correction</a></div>
  <div class="quick">${sources.map(([type,name],i)=>groupLink('archive-'+i+'.html','history',name,type)).join('')}</div>`
}
