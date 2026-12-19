import test from 'node:test'
import { strict as assert } from 'node:assert'
import { load } from 'cheerio'
import { extract, indexPage, archive, reader } from '../src/ui/reader.js'
import { layout, text } from '../src/ui/shell.js'

const raw = `<!doctype html><html><head><style>:root{--ink:navy}
  p, body{color:var(--ink)}
  @media(max-width:600px){.viz th,.viz td{display:block}}</style></head>
  <body><header>Standalone export</header><main><h1>Test &amp; review</h1>
  <h2 id="section">Findings</h2><p>Source <a href="https://example.org/one">Study 1</a></p>
  <details><summary>Methods</summary><p>Hidden details and <a href="https://example.org/one">a reference</a></p>
  <textarea>ignore worksheet</textarea></details>
  <script>const code = 'ignore data'</script></main></body></html>`
const meta = {id:'chapter',title:'Test reader',tags:'Fixture',type:'Test'}

test('the chapter reader keeps standalone styles and scripts separate from the shell',()=>{
  const page = extract(raw)
  assert.doesNotMatch(page.body,/<(script|style|main|header)>/)
  assert.match(page.js,/const code/)
  assert.match(page.styles,/\.paper p, \.paper/)
  assert.match(page.styles,/@container paper \(max-width:600px\)/)
  assert.match(page.styles,/\.paper \.viz th,\.paper \.viz td/)
  assert.deepEqual(page.toc,[['part-1','Overview'],['section','Findings']])
  assert.match(page.body,/rel="noopener noreferrer"/)
})

test('the catalog resolves deep links, consolidates references and ignores form text',()=>{
  const html = layout({name:meta.id,title:meta.title,body:reader(meta,extract(raw))})
  const rows = [], sources = new Map()
  indexPage({html,name:meta.id,title:meta.title},rows,sources)
  const $ = load(html)
  for (const item of rows) {
    if (item.url.includes('#')) assert.equal($('#'+item.url.split('#')[1]).length,1)
    assert.doesNotMatch(item.body,/ignore|Skip to content/)
  }
  assert.ok(rows.some(r=>r.url==='chapter.html#expand-1' && r.body.includes('Hidden details')))
  assert.equal(sources.size,1)
  assert.deepEqual([...sources.values()][0].refs.map(r=>r.url),['chapter.html#section','chapter.html#expand-1'])
  assert.equal(text('a & b <"3">'),'a &amp; b &lt;&quot;3&quot;&gt;')
})

test('historical material keeps a correction, links to local chapters and cannot inject scripts',()=>{
  const book = {base:'https://example.org/',sources:[['Background','Memo','memo.md']],archiveNotice:'Updated assessment'}
  const page = archive('# History\n\n[See memo](memo.md) [Bad](javascript:alert)\n\n<script>bad</script>',book,'memo.md')
  const $ = load(page.body)
  assert.match($('.old-note').text(),/Updated assessment/)
  assert.equal($('a[href="archive-0.html"]').length,1)
  assert.equal($('a[href^="javascript:"]').length,0)
  assert.equal(page.js,'')
})
