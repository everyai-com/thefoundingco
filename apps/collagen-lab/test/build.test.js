import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { unzipSync } from 'fflate'

// The public tests exercise publishing with synthetic input only. They run
// in a separate workspace so the private research and real output stay intact.
test('a fresh build includes only approved inputs and produces a restorable ZIP', t => {
  const root = mkdtempSync(join(tmpdir(),'lab-fixture-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const source = join(root,'.research')
  const site = join(root,'.dist')
  const put = (file,value)=>writeFileSync(join(source,file),typeof value==='string'?value:JSON.stringify(value))
  const read = file=>readFileSync(join(site,file))
  const build = ()=>execFileSync(process.execPath,[resolve('src/build.js')],{cwd:root})
  for (const dir of ['studies','files','art','figures','archive']) mkdirSync(join(source,dir),{recursive:true})
  cpSync('src/site',join(root,'src/site'),{recursive:true})
  symlinkSync(resolve('node_modules'),join(root,'node_modules'),'junction')
  put('book.json',{
    studies:[{id:'demo',type:'Test',tags:'Example',title:'Demo',summary:'Example study',icon:'layers'},
      {id:'viewer',type:'Test',tags:'Full width',title:'Viewer',summary:'Example tool',icon:'box',tab:'Viewer',illustration:'sample.webp'}],
    sources:[['Background','Fixture','sample.md']],
    downloads:[['workspace.zip','Package','Fixture','archive'],['references.csv','References','Fixture','link'],
      ['sample.pdf','Extra attachment','Fixture','file-text']],
    base:'https://example.org/',archiveNotice:'Fixture only'
  })
  put('run.json',{
    title:'Fixture',series:'Demo',purpose:'Test',limit:60,total:5,clocks:[],events:[],
    results:{summary:'Example',screens:'Example',comparison:'Example'},
    stages:[{start:0,title:'First',icon:'layers',label:'Start',scene:'press'}],
    illustrations:{press:['Plan',[]]},disclaimer:'Test'
  })
  put('observations.json',{
    melt:[1,2],signal:[3,4],name:'Fixture',figures:[],evidence:[],modelChecks:{tested:1},
    trial:{screens:{}},source:'https://example.org/info'
  })
  put('archive/sample.md','# Early notes\n\n[Record](https://example.org/record)')
  for (const chapter of ['simulation','record','demo']) {
    put('studies/'+chapter+'.html','<style>p{color:blue}</style><h1>Test</h1><p>Data</p><script>void 0</script>')
  }
  for (const file of ['bench-model.js','record.pdf','scores.csv','coordinates.zip','grid.csv','trays.csv','trials.zip','studies.zip']) {
    put('files/'+file,'Fixture')
  }
  put('art/press.webp','Fixture image')
  put('art/sample.webp','Example image')
  put('studies/viewer.html','<style>h2{color:red}</style><h1>Example</h1><h2 id="caption">Illustration</h2><p><a href="https://example.org/item">Sample</a></p><script>void 1</script>')
  put('files/sample.pdf','Example attachment')
  put('files/other.json','Exclude this unrelated source')
  put('.env','Exclude configuration')
  writeFileSync(join(root,'.dev.vars'),'Exclude development settings')

  build()
  assert.ok(read('index.html').toString().includes('Fixture'))
  assert.ok(read('demo.html').toString().includes('chapters/demo.js'))
  assert.equal(read('chapters/demo.js').toString(),'void 0')
  assert.match(read('demo.html').toString(),/href="viewer.html"/)
  const tool = read('viewer.html').toString()
  assert.match(tool,/class="full-study"/)
  assert.match(tool,/href="viewer.html" aria-current="page"/)
  assert.match(tool,/rel="preload" href="art\/sample.webp"/)
  assert.match(read('chapters/viewer.css').toString(),/\.paper h2/)
  assert.equal(read('chapters/viewer.js').toString(),'void 1')
  assert.ok(JSON.parse(read('index.json')).some(row=>row.url==='viewer.html#caption'))
  assert.ok(read('files/references.csv').toString().includes('https://example.org/item'))
  assert.equal(read('files/sample.pdf').toString(),'Example attachment')
  assert.ok(read('files/references.csv').toString().includes('https://example.org/record'))
  for (const entry of JSON.parse(read('hashes.json'))) {
    const file = read('files/'+entry.file)
    assert.equal(file.length,entry.bytes)
    assert.equal(createHash('sha256').update(file).digest('hex'),entry.hash)
  }

  const original = read('files/workspace.zip')
  const contents = unzipSync(original)
  for (const name of ['files/other.json','.env','.dev.vars','files/workspace.zip']) assert.ok(!(name in contents))
  rmSync(source,{recursive:true})
  mkdirSync(source)
  for (const dir of ['files','art','figures','archive','studies']) mkdirSync(join(source,dir))
  for (const [name,bytes] of Object.entries(contents)) writeFileSync(join(source,name),bytes)
  build()
  assert.deepEqual(read('files/workspace.zip'),original)
})
