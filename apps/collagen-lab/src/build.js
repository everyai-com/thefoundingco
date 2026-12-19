// Build with a trusted private export unpacked into .research/. Only the listed
// inputs belong in the portable package. Never copy the project or its env files.
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, readdirSync, existsSync, renameSync } from 'node:fs'
import { zipSync } from 'fflate'
import { layout, symbol } from './ui/shell.js'
import { reader, extract, indexPage, archive } from './ui/reader.js'
import { library } from './ui/library.js'
import { method } from './ui/method.js'
import { verify } from './ui/verify.js'

const src = '.research/'
const dst = '.cache/staging/'
const read = file => readFileSync(src + file, 'utf8')
const write = (file, data) => writeFileSync(dst + file, data)
const json = file => JSON.parse(read(file))
if (!existsSync(src + 'book.json')) {
  throw new Error('Missing private inputs. Extract the research workspace ZIP into .research/ before building.')
}
const book = json('book.json')
const tabs = book.studies.filter(study => study.tab)
const run = json('run.json')
const observations = json('observations.json')
const catalog = [], sources = new Map()
const portable = {}
const portableFile = file => {
  const bytes = readFileSync(src + file)
  portable[file] = bytes
  return bytes
}
const fileName = name => {
  if (!/^[a-zA-Z0-9_-]+\.[a-z0-9]+$/.test(name)) throw new Error('Invalid input filename')
  return name
}
rmSync(dst, {force:true, recursive:true})
cpSync('src/site', dst, {recursive:true})
for (const dir of ['assets','art','files','figures','chapters']) mkdirSync(dst + dir)
for (const name of ['book.json','run.json','observations.json']) portableFile(name)
for (const file of ['bench-model.js','record.pdf','scores.csv','coordinates.zip','grid.csv','trays.csv','trials.zip','studies.zip']) {
  write('files/' + file, portableFile('files/' + file))
}
// A study can ship its own data or drawings. Reserve the generated files,
// and never walk the workspace for additional downloads.
for (const [name] of book.downloads) {
  const path = 'files/' + fileName(name)
  if (Object.hasOwn(portable,path) || ['workspace.zip','observations.csv','references.csv'].includes(name)) continue
  if (!/\.(csv|pdf|zip)$/.test(name)) throw new Error('Unsupported download format')
  write(path,portableFile(path))
}
for (const [dir, ext] of [['art','webp'],['figures','png']]) {
  for (const name of readdirSync(src + dir).sort()) {
    if (!name.endsWith('.' + ext)) continue
    const file = dir + '/' + fileName(name)
    write(file, portableFile(file))
  }
}

for (const [pkg, font, name] of [
  ['@fontsource-variable/dm-sans','dm-sans-latin-wght-normal','dm'],
  ['@fontsource-variable/newsreader','newsreader-latin-wght-normal','serif'],
  ['@fontsource/ibm-plex-mono','ibm-plex-mono-latin-400-normal','mono']
]) {
  const path = 'node_modules/' + pkg + '/'
  write('assets/'+name+'.woff2',readFileSync(path+'files/'+font+'.woff2'))
  write('assets/'+name+'-license.txt',readFileSync(path+'LICENSE'))
}
write('assets/icons-license.txt',readFileSync('node_modules/lucide-static/LICENSE'))
write('mark.svg',symbol)

function page(name, title, body, options = {}) {
  const html = layout({ name, title, body, tabs, ...options })
  write(name+'.html',html)
  indexPage({html, title, name}, catalog, sources)
}
const model = 'files/bench-model.js'
page('index',run.title,method(run),{
  styles:['method.css'], script:[model,'method.js'], preload:'art/press.webp'
})
for (const element of [...run.stages,...run.events]) {
  const {title, start, body, detail, note, details = [], metrics = [], scene} = element
  catalog.push({
    url:'index.html'+(start<0?'#viewer':'?min='+start),
    page:'Method', title, body:[body, detail, note, ...metrics.flat(), ...details.flat(),
      ...run.illustrations[scene][1].flatMap(([part,,,,,desc])=>[part,desc])].filter(Boolean).join(' ')
  })
}
page('verify','Verify the evidence',verify(observations),{styles:['verify.css'],script:[model,'files.js','verify.js']})
page('library','Research library',library(book),{styles:['library.css'],script:['library.js']})

const chapters = [
  {id:'simulation',title:'Trial simulator',type:'Model',tags:'Bench scale · Four vials'},
  {id:'record',title:'Trial records',type:'Worksheet',tags:'Local entries · Independent review'},
  ...book.studies
]
for (const chapter of chapters) {
  const {id, title} = chapter
  const content = portableFile('studies/'+fileName(id+'.html')).toString('utf8')
  const article = extract(content)
  const script = [], styles = []
  const module = 'chapters/' + id
  if (['simulation','record'].includes(id)) {
    const config = id==='simulation' ? observations.trial : run.events
    const data = JSON.stringify(config).replaceAll('<','\\u003c')
    article.body += '<script type="application/json" id="trial-data">'+data+'</script>'
    // Some navigation targets are created by the calculators on load.
    // Index their labels explicitly, without any field values.
    for (const [anchor,label] of article.toc) {
      if (['model-trace','actual-log','intake','vials'].includes(anchor)) {
        catalog.push({url:id+'.html#'+anchor,page:title,title:label,body:label})
      }
    }
  }
  if (article.styles) {
    write(module+'.css', article.styles)
    styles.push(module+'.css')
  }
  const app = id === 'record' || id === 'simulation'
  if (app) script.push(model,'files.js')
  if (id === 'simulation') script.push('simulation.js')
  if (article.js) {
    write(module+'.js',article.js)
    script.push(module+'.js')
  }
  if (id === 'record') script.push('record.js')
  // Standalone tools can use the entire reading area while keeping the same
  // scoped styles, navigation, search and source links as regular chapters.
  if (chapter.tab) {
    const preload = chapter.illustration ? 'art/' + fileName(chapter.illustration) : ''
    page(id, title, `<div class="full-study"><article class="paper">${article.body}</article></div>`,
      { styles, script, preload })
    continue
  }
  page(id, title, reader(chapter,article), {
    active:app ? id : 'library', styles:[...styles,'reader.css'], script
  })
}

for (const [i,[type,title,file]] of book.sources.entries()) {
  const id = 'archive-'+i
  const raw = portableFile('archive/'+fileName(file)).toString('utf8')
  const article = archive(raw, book, file)
  page(id,title,reader({id,title,type,tags:'Historical notes'},article),{
    active:'library',styles:['reader.css']
  })
}

// Coalesce adjacent mentions of the same section without losing distinct steps.
const index = new Map()
for (const row of catalog) {
  if (!row.title || !row.body) continue
  const k = row.url+'|'+row.title
  if (!index.has(k)) index.set(k,row)
  else index.get(k).body += ' '+row.body
}
write('index.json', JSON.stringify([...index.values()]))
const register = [...sources.values()].sort((a,b)=>a.domain.localeCompare(b.domain))
write('sources.json', JSON.stringify(register))

function csv(rows) {
  return rows.map(row=>row.map(value => {
    let str = String(value)
    if (/^\s*[=+@-]/.test(str)) str = "'"+str
    return '"'+str.replaceAll('"','""')+'"'
  }).join(',')).join('\r\n')+'\r\n'
}
for (const [name,rows] of [
  ['references',[['Source URL','Reference text','Chapter','Section','Internal path'],
    ...register.flatMap(item => item.refs.map(r=>[item.href,r.label,r.chapter,r.title,r.url]))]],
  ['observations',[['Position in supplied list','Fitted melt (deg C)','CD signal (units unconfirmed)'],
    ...observations.melt.map((v,i)=>[i+1,v,observations.signal[i]])]]
]) {
  const file = 'files/'+name+'.csv'
  write(file, csv(rows))
  portable[file] = readFileSync(dst+file)
}

write('files/workspace.zip', zipSync(portable, {level:5, mtime:new Date('2000-01-01T00:00:00')}))
const hashes = book.downloads.map(([file])=>{
  const content = readFileSync(dst+'files/'+fileName(file))
  return {file,bytes:content.length,hash:createHash('sha256').update(content).digest('hex')}
})
write('hashes.json',JSON.stringify(hashes))
// Publish a complete tree to Wrangler so a rebuild cannot leave a partial
// asset manifest, even when it runs while the development server is watching.
rmSync('.dist',{recursive:true,force:true})
renameSync(dst,'.dist')
console.log('Built', index.size, 'sections,', register.length, 'linked sources and', hashes.length, 'downloads.')
