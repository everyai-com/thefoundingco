// One-question-per-screen form (client-rendered from QUESTIONS).
import { QUESTIONS, EMAIL } from './questions.js';

export const FONTS = `
@font-face{font-family:Ortica;src:url(/f/ortica-300.woff2) format("woff2");font-weight:300;font-display:swap}
@font-face{font-family:Apfel;src:url(/f/apfel-400.woff2) format("woff2");font-weight:400;font-display:swap}
@font-face{font-family:Apfel;src:url(/f/apfel-500.woff2) format("woff2");font-weight:500 700;font-display:swap}
:root{--paper:#F6F1E7;--ink:#14140F;--teal:#102F3C;--line:rgba(20,20,15,.14);--muted:rgba(20,20,15,.72)}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html,body{margin:0;background:var(--paper);color:var(--ink);font:17px/1.45 Apfel,"Helvetica Neue",Arial,sans-serif}
.serif{font-family:Ortica,Georgia,serif;font-weight:300;letter-spacing:-.01em}
`;

const CSS = `
body{min-height:100dvh}
.app{max-width:560px;margin:0 auto;min-height:100dvh;display:flex;flex-direction:column;padding:0 20px}
.top{position:sticky;top:0;background:var(--paper);padding:14px 0 10px;z-index:2}
.bar{display:flex;align-items:center;gap:12px}
.logo{height:18px;display:block}
.prog{height:3px;background:var(--line);border-radius:3px;margin-top:12px;overflow:hidden}
.prog i{display:block;height:100%;background:var(--teal);width:0;transition:width .3s ease}
.back{border:0;background:none;font:inherit;color:var(--teal);padding:8px 0;cursor:pointer;font-size:15px;visibility:hidden}
.back.on{visibility:visible}
.count{margin-left:auto;font-size:13px;color:var(--muted)}
.screen{flex:1;padding:18px 0 120px;animation:in .28s ease}
@keyframes in{from{transform:translateY(8px)}to{transform:none}}
.eyebrow{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:var(--teal);font-weight:500}
h1{font-family:Ortica,Georgia,serif;font-weight:300;font-size:36px;line-height:1.08;margin:10px 0 12px;letter-spacing:-.01em}
h2{font-family:Ortica,Georgia,serif;font-weight:300;font-size:30px;line-height:1.12;margin:6px 0 6px}
.hint{color:var(--muted);font-size:15px;margin:0 0 6px}
.lbl{font-size:14px;color:var(--muted);margin:22px 0 10px;font-weight:500}
.opts{display:flex;flex-wrap:wrap;gap:10px}
.opt{min-height:48px;padding:12px 16px;border:1.5px solid var(--line);border-radius:14px;background:#FBF8F1;font:inherit;font-size:16px;color:var(--ink);cursor:pointer;text-align:left;transition:all .12s}
.opt:active{transform:scale(.97)}
.opt.on{background:var(--teal);border-color:var(--teal);color:var(--paper)}
.opt.on::before{content:"✓  "}
input.t,textarea.t{width:100%;min-height:54px;padding:14px 16px;border:1.5px solid var(--line);border-radius:14px;background:#FBF8F1;font:inherit;font-size:17px;color:var(--ink);margin-top:8px}
input.t:focus,textarea.t:focus{outline:none;border-color:var(--teal)}
textarea.t{min-height:130px}
.f{margin-bottom:6px}.f label{display:block;font-size:14px;color:var(--muted);margin:16px 0 0;font-weight:500}
.foot{position:fixed;left:0;right:0;bottom:0;background:linear-gradient(transparent,var(--paper) 30%);padding:24px 20px calc(16px + env(safe-area-inset-bottom))}
.foot div{max-width:560px;margin:0 auto}
.next{width:100%;min-height:56px;border:0;border-radius:16px;background:var(--teal);color:var(--paper);font:500 17px Apfel,Arial,sans-serif;cursor:pointer}
.next:disabled{opacity:.35}
.host{display:inline-block;margin-top:10px;font-size:13px;color:var(--teal);border:1px solid var(--teal);border-radius:99px;padding:4px 12px}
.err{color:#9b2c2c;font-size:14px;min-height:20px;margin-top:10px}
.opt:focus-visible,.next:focus-visible,.back:focus-visible,a:focus-visible{outline:3px solid var(--teal);outline-offset:3px}
.next:focus-visible{outline-color:var(--ink)}
.greet{font-size:15px;color:var(--teal);background:rgba(16,47,60,.07);border-radius:12px;padding:10px 14px;margin:0 0 14px}
.meta{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0 6px}.meta span{font-size:13px;border:1px solid var(--line);border-radius:99px;padding:5px 12px;color:var(--ink)}
.priv{font-size:13px;color:var(--muted);margin-top:14px}
.next-up{margin:22px auto 0;max-width:420px;text-align:left;background:#FBF8F1;border:1px solid var(--line);border-radius:14px;padding:14px 16px;font-size:15px}.next-up b{display:block;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--teal);margin-bottom:4px}
.queued{color:var(--teal);font-size:14px;margin-top:12px}
@media (prefers-reduced-motion:reduce){.screen{animation:none}*{transition:none!important}}
.welcome .head{display:flex;align-items:flex-end;justify-content:space-between;gap:10px;margin:6px 0 4svh}.welcome .charminar{width:96px;display:block}
.app:has(.welcome) .top{display:none}
.welcome{padding-top:clamp(12px,5svh,60px);padding-bottom:100px}
@media(max-height:700px){.welcome{padding-top:10px}}
.welcome h1{font-size:clamp(30px,9.5vw,44px);line-height:1.12;text-wrap:balance;color:var(--teal);margin:16px 0 20px}
.welcome .hint{font-size:16px;line-height:1.55}
.welcome .meta{margin:22px 0}
.welcome .priv{line-height:1.55;max-width:44ch}
@media(max-height:700px){.welcome .charminar{width:64px}.welcome h1{font-size:29px;margin:10px 0}.welcome .meta{margin:12px 0}.welcome .hint{font-size:14px}}
.thanks{text-align:center;padding-top:30px}.thanks .charminar{width:200px;margin:0 auto 10px;display:block}
.thanks a{color:var(--teal)}
.small{font-size:14px;color:var(--muted)}
`;

export function formPage(host) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Check in · The Founding Co · D2C Founders Meetup</title><meta name="theme-color" content="#F6F1E7">
<link rel="preload" href="/f/ortica-300.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/f/apfel-400.woff2" as="font" type="font/woff2" crossorigin><link rel="icon" href="https://www.thefounding.co/favicon.png">
<style>${FONTS}${CSS}</style></head><body><div class="app"><div class="top"><div class="bar"><button class="back" id="back" type="button">← Back</button><span class="count" id="count"></span></div><div class="prog"><i id="prog"></i></div></div><main id="main"></main></div>
<div class="foot" id="foot"><div><button class="next" id="next" type="button">Next</button><div class="err" id="err"></div></div></div>
<script>
const Q=${JSON.stringify(QUESTIONS)};const HOST=${JSON.stringify(host)};
const validEmail=()=>${EMAIL}.test((S.a.email||'').trim());
const KEY='tfc-d2c-v1'+(HOST?':'+HOST:'');
let S={};try{S=JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){}
S.a=S.a||{};S.step=S.step||0;
if(S.step>1&&!validEmail())S.step=1;
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const steps=['welcome','contact',...Q.map((_,i)=>i),'review'];
const $=s=>document.querySelector(s);const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const visible=f=>{if(f.showIf&&!f.showIf[1].includes(S.a[f.showIf[0]]))return false;if(f.hideIf){const v=[].concat(S.a[f.hideIf[0]]||[]);if(v.length&&v.every(x=>f.hideIf[1].includes(x)))return false}return true};
const first=()=>esc((S.a.name||'').trim().split(/\\s+/)[0]);const brand=()=>esc((S.a.company||'').trim());
const buzz=()=>{try{navigator.vibrate&&navigator.vibrate(8)}catch(e){}};
function render(){
 const st=steps[S.step];const m=$('#main');$('#err').textContent='';
 $('#back').classList.toggle('on',S.step>0);
 const total=Q.length+1, idx=Math.max(0,Math.min(S.step-1,total));
 $('#prog').style.width=(S.step===0?0:Math.round(idx/total*100))+'%';
 $('#count').textContent=st==='contact'?'Check in':typeof st==='number'?(st+1)+' of '+Q.length:'';
 let h='';
 if(st==='welcome'){h='<div class="screen welcome"><div class="head"><img class="logo" src="/logo.svg" alt="The Founding Co" style="height:22px;margin-bottom:6px"><img class="charminar" src="/charminar.svg" alt=""></div><div class="eyebrow">Hyderabad · 19 Dec 2026</div><h1>Welcome to The Founding Co · D2C Founders Meetup</h1><p class="hint">Check in and tell us about your brand. Your answers shape the TFC D2C association and its partner deals.</p><div class="meta"><span>10 quick questions, mostly taps</span></div><p class="priv">Only the TFC team sees your answers. We share insights in aggregate, never individual responses.</p>'+(HOST?'<span class="host">Host: '+esc(HOST)+'</span>':'')+'</div>';$('#next').textContent=Object.keys(S.a).length?'Continue':'Start';}
 else if(st==='contact'){const c=S.a;h='<div class="screen"><div class="eyebrow">Check in</div><h2>Who are you?</h2>'+
  [['name','Full name','text','name'],['phone','Phone','tel','tel'],['email','Email (required)','email','email'],['company','Company / brand','text','organization']].map(([k,l,t,ac])=>'<div class="f"><label for="c_'+k+'">'+l+'</label><input class="t" id="c_'+k+'" data-k="'+k+'" type="'+t+'" autocomplete="'+ac+'"'+(t==='tel'?' inputmode="tel"':'')+(t==='email'?' required inputmode="email"':'')+' value="'+esc(c[k]||'')+'"></div>').join('')+'</div>';$('#next').textContent='Next';}
 else if(st==='review'){h='<div class="screen"><div class="eyebrow">All set</div><h2>Ready to check in, '+esc((S.a.name||'').split(' ')[0])+'?</h2><p class="hint">Tap below to check in'+(brand()?' '+brand():'')+'. You can go back to change anything.</p></div>';$('#next').textContent='Submit & check in';}
 else{const q=Q[st];h='<div class="screen"><div class="eyebrow">Question '+q.n+(st>0&&brand()?' · '+brand():'')+'</div>'+(st===0&&first()?'<p class="greet">Thanks '+first()+'. A few quick ones about '+(brand()||'your brand')+'.</p>':'')+'<h2>'+esc(q.title)+'</h2>'+(q.hint?'<p class="hint">'+esc(q.hint)+'</p>':'')+q.fields.filter(visible).map(field).join('')+'</div>';
  $('#next').textContent=st===Q.length-1&&!S.a.notes?'Skip':'Next';}
 m.innerHTML=h;window.scrollTo(0,0);update();
}
function field(f){const v=S.a[f.id];let h='<div class="f" data-f="'+f.id+'">';if(f.label)h+='<div class="lbl">'+esc(f.label)+'</div>';
 if(f.type==='single'||f.type==='multi'){const opts=f.other&&!f.options.includes('Other')?[...f.options,'Other']:f.options;h+='<div class="opts">'+opts.map(o=>{const on=f.type==='multi'?(v||[]).includes(o):v===o;return '<button type="button" class="opt'+(on?' on':'')+'" data-id="'+f.id+'" data-v="'+esc(o)+'">'+esc(o)+'</button>'}).join('')+'</div>';
  const oo=f.type==='multi'?(v||[]).includes('Other'):v==='Other';if(f.other)h+='<input class="t" data-k="'+f.id+'_other" placeholder="Other: type it" value="'+esc(S.a[f.id+'_other']||'')+'" style="display:'+(oo?'block':'none')+'">';}
 else if(f.type==='textarea')h+='<textarea class="t" data-k="'+f.id+'" placeholder="'+esc(f.placeholder||'')+'">'+esc(v||'')+'</textarea>';
 else h+='<input class="t" data-k="'+f.id+'" value="'+esc(v||'')+'">';return h+'</div>';}
function ok(){const st=steps[S.step];
 if(st==='contact'){const a=S.a;if(!(a.name||'').trim())return 'Please add your name.';if((a.phone||'').replace(/\\D/g,'').length<10)return 'Please add a 10-digit phone number.';if(!validEmail())return 'Please enter a valid email address.';if(!(a.company||'').trim())return 'Please add your company or brand.';}
 return '';}
function update(){const st=steps[S.step];$('#next').disabled=false;if(st==='contact'){
  $('#next').disabled=!!ok();
  $('#err').textContent=S.a.email&&!validEmail()?'Enter a valid email, like name@example.com.':'';
 }
 if(typeof st==='number'&&st<Q.length-1){const fs=Q[st].fields.filter(visible);if(fs.every(f=>f.optional)){
   $('#next').textContent=S.a.problems?.length?'Next':'Skip';
   return;
  }
  $('#next').disabled=!fs.filter(f=>!f.optional).some(f=>{const v=S.a[f.id];return Array.isArray(v)?v.length:v})}
 if(st===Q.length-1)$('#next').textContent=(S.a.notes||'').trim()?'Next':'Skip';}
function autoAdvance(){const st=steps[S.step];if(typeof st!=='number')return;const fs=Q[st].fields.filter(visible);
 if(fs.every(f=>f.type==='single'&&S.a[f.id]&&S.a[f.id]!=='Other'))setTimeout(()=>{if(steps[S.step]===st)go(1)},260);}
document.addEventListener('click',e=>{const b=e.target.closest('.opt');if(!b)return;const id=b.dataset.id,v=b.dataset.v;const f=Q.flatMap(q=>q.fields).find(x=>x.id===id);
 if(f.type==='single')S.a[id]=f.optional&&S.a[id]===v?'':v;
 else{
  const a=S.a[id]||[];
  if(a.includes(v))S.a[id]=a.filter(x=>x!==v);
  else if(v===f.exclusive)S.a[id]=[v];
  else S.a[id]=[...a.filter(x=>x!==f.exclusive),v];
 }
 if(id==='content_by'&&S.a[id].includes(f.exclusive)){
  delete S.a.channels;
  delete S.a.channels_other;
  delete S.a.content_spend;
 }
 save();const st=steps[S.step];buzz();const hadShow=Q[st].fields.some(x=>x.showIf||x.hideIf);if(hadShow){render()}else{
 document.querySelectorAll('.opt[data-id="'+id+'"]').forEach(x=>x.classList.toggle('on',f.type==='multi'?S.a[id].includes(x.dataset.v):S.a[id]===x.dataset.v));
 const o=document.querySelector('[data-k="'+id+'_other"]');if(o){const on=f.type==='multi'?S.a[id].includes('Other'):S.a[id]==='Other';o.style.display=on?'block':'none';if(on&&!o.value)o.focus()}
 $('#err').textContent='';update();}
 autoAdvance();});
document.addEventListener('input',e=>{const k=e.target.dataset.k;if(!k)return;S.a[k]=e.target.value;save();update();});
document.addEventListener('keydown',e=>{if(e.key!=='Enter'||e.isComposing)return;if(e.target.tagName==='TEXTAREA'&&!(e.metaKey||e.ctrlKey))return;if(e.target.tagName==='BUTTON')return;
 if(e.target.tagName==='INPUT'){e.preventDefault();const ins=[...document.querySelectorAll('input.t')].filter(x=>x.offsetParent);const i=ins.indexOf(e.target);if(i>-1&&i<ins.length-1){ins[i+1].focus();return}}
 e.preventDefault();if(!$('#next').disabled)$('#next').click();});
function go(d){S.step=Math.max(0,Math.min(steps.length-1,S.step+d));save();render();}
$('#back').onclick=()=>go(-1);
const QKEY='tfc-d2c-queue';let sending=false;
const queue=()=>{try{return JSON.parse(localStorage.getItem(QKEY)||'[]')}catch(e){return[]}};
const setQueue=q=>{try{localStorage.setItem(QKEY,JSON.stringify(q))}catch(e){}};
async function send(item){const fd=new FormData();for(const[k,v]of item.f)fd.append(k,v);
 const ctl=new AbortController();const t=setTimeout(()=>ctl.abort(),20000);
 try{const r=await fetch('/submit',{method:'POST',body:fd,headers:{accept:'application/json'},signal:ctl.signal});return r.ok}catch(e){return false}finally{clearTimeout(t)}}
function validQueuedEmail(it){return ${EMAIL}.test((it.f.find(([k])=>k==='email')?.[1]||'').trim())}
async function flush(){if(sending)return;sending=true;try{for(const it of queue()){if(!validQueuedEmail(it))continue;if(await send(it)){setQueue(queue().filter(x=>x.id!==it.id));const q=document.querySelector('.queued[data-id="'+it.id+'"]');if(q)q.textContent='✓ Sent. You\\'re all checked in.'}else break}}finally{sending=false}}
setInterval(flush,6000);addEventListener('online',flush);flush();
$('#next').onclick=async()=>{const e=ok();if(e){$('#err').textContent=e;return}
 if(steps[S.step]!=='review')return go(1);
 const b=$('#next');if(b.dataset.busy)return;b.dataset.busy='1';b.disabled=true;b.textContent='Checking you in…';
 const hidden=new Set(Q.flatMap(q=>q.fields).filter(f=>!visible(f)).map(f=>f.id));
 const id=S.cid||(S.cid=(crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random().toString(36).slice(2)));save();
 const f=[['filled_by',HOST],['client_id',id]];for(const[k,v]of Object.entries(S.a)){if(hidden.has(k)||hidden.has(k.replace(/_other$/,'')))continue;if(Array.isArray(v))v.forEach(x=>f.push([k,x]));else f.push([k,v])}
 const item={id,f};setQueue([...queue().filter(x=>x.id!==id),item]);
 const okSent=await send(item);if(okSent)setQueue(queue().filter(x=>x.id!==id));
 const name=S.a.name||'';localStorage.removeItem(KEY);S={a:{},step:0};delete b.dataset.busy;buzz();thanks(name,okSent?'':id);};
function thanks(name,queuedId){$('#foot').style.display='none';$('#back').classList.remove('on');$('#count').textContent='';$('#prog').style.width='100%';
 $('#main').innerHTML='<div class="screen thanks"><img class="charminar" src="/charminar.svg" alt="The Charminar"><div class="eyebrow">You\\'re checked in</div><h1>See you at the table'+(name?', '+esc(name.split(' ')[0]):'')+'.</h1><p class="hint">Thank you for being here tonight.</p>'+(queuedId?'<p class="queued" data-id="'+queuedId+'">Saved on this phone. The connection is slow, so we\\'ll send it the moment it\\'s back. Please keep this page open.</p>':'')+'<div class="next-up"><b>What happens next</b>We\\'ll share the D2C landscape insights and the association\\'s partner deals with everyone who filled this in.</div><p style="margin-top:22px"><a href="https://www.thefounding.co">thefounding.co</a></p>'+(HOST?'<p style="margin-top:28px"><button class="next" onclick="location.reload()">Check in the next founder</button></p>':'')+'</div>';}
render();
</script></body></html>`;
}
