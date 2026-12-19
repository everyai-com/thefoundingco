import test from 'node:test'
import assert from 'node:assert/strict'
import worker from '../src/worker.js'
import { readFileSync } from 'node:fs'

const host = 'https://lab.invalid/'
const key = 'test-key-'.repeat(6)
const closed = { INVITE:key, ASSETS:{fetch() { assert.fail('Request reached asset storage') }} }
const get = (path,env=closed,options)=>worker.fetch(new Request(host+path,options),env)
const privateHeaders = response=>{
  assert.equal(response.headers.get('referrer-policy'),'no-referrer')
  assert.match(response.headers.get('cache-control'),/no-store/)
  assert.match(response.headers.get('x-robots-tag'),/noindex/)
  assert.match(response.headers.get('content-security-policy'),/connect-src 'self'/)
  assert.equal(response.headers.get('x-frame-options'),'DENY')
}

test('only Worker-controlled requests can access assets', () => {
  const config = readFileSync('wrangler.toml','utf8')
  assert.match(config,/^run_worker_first = true$/m)
  assert.match(config,/^html_handling = "none"$/m)
  assert.match(config,/^preview_urls = false$/m)
})

test('no access without a configured, valid invitation', async () => {
  for (const value of [undefined,'','short','x'.repeat(300),'*'.repeat(60)]) {
    const resp = await get(String(value)+'/files/dataset.zip',{...closed,INVITE:value})
    assert.equal(resp.status,404)
    privateHeaders(resp)
  }
  for (const path of ['','index.html','files/dataset.zip','assets/dm.woff2',key+'x/',key.slice(1)+'/',
    key+'/.dev.vars',key+'//example.com',key+'/files/%2fhidden',key+'/%2e%2e/index.html',key+'/files/']) {
    const resp = await get(path)
    assert.equal(resp.status,404,path)
    privateHeaders(resp)
    assert.ok(!(await resp.text()).includes(key))
  }
  for (const method of ['POST','OPTIONS','PUT','DELETE']) {
    assert.equal((await get(key+'/',closed,{method})).status,404)
  }
})

test('only a valid invitation without the trailing slash gets a relative redirect',async ()=>{
  const resp = await get(key+'?q=never-forward')
  assert.equal(resp.status,302)
  assert.equal(resp.headers.get('location'),'/'+key+'/')
  privateHeaders(resp)
})

test('every page, model and download goes through the same gate',async ()=>{
  for (const [path,mime] of [['','text/html'],['files/record.pdf','application/pdf'],
    ['files/sample.pdf','application/pdf'],
    ['files/grid.csv','text/csv'],['files/example.zip','application/zip'],['src.js','application/javascript']]) {
    for (const method of ['GET','HEAD']) {
      const env = { INVITE:key, ASSETS:{fetch(request) {
        assert.equal(request.url,host+(path || 'index.html'))
        assert.equal(request.method,method)
        assert.equal(request.headers.get('cookie'),null)
        assert.equal(request.headers.get('referer'),null)
        return new Response(method==='GET' ? 'fixture' : null, {
          headers:{'Content-Type':mime,'Cache-Control':'public', 'Referrer-Policy':'unsafe-url'}
        })
      }}}
      const result = await get(key+'/'+path+'?discard=1',env,{
        method,headers:{referer:host+key+'/',cookie:'foo=bar'}
      })
      assert.equal(result.status,200)
      assert.equal(result.headers.get('content-type'),mime)
      if (path.endsWith('.pdf')) assert.equal(result.headers.get('content-disposition'),
        path==='files/record.pdf' ? 'inline; filename="trial-record.pdf"' : 'inline; filename="sample.pdf"')
      if (/\.(csv|zip)$/.test(path)) assert.match(result.headers.get('content-disposition'),/attachment/)
      privateHeaders(result)
      assert.equal(await result.text(),method==='GET' ? 'fixture' : '')
    }
  }
})

test('asset redirects and errors are never relayed', async()=>{
  for (const status of [301,302,400,404,500]) {
    const env = {INVITE:key,ASSETS:{fetch(){return new Response('storage detail',{status,headers:{location:'/elsewhere'}})}}}
    const result = await get(key+'/missing',env)
    assert.equal(result.status,404)
    assert.ok(!(await result.text()).includes('storage detail'))
    assert.equal(result.headers.get('location'),null)
  }
})
