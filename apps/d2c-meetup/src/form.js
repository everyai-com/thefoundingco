// One-question-per-screen form (client-rendered from QUESTIONS).
import { QUESTIONS } from './questions.js';

export const FONTS = `
@font-face{font-family:Ortica;src:url(/f/ortica-300.woff2) format("woff2");font-weight:300;font-display:swap}
@font-face{font-family:Apfel;src:url(/f/apfel-400.woff2) format("woff2");font-weight:400;font-display:swap}
@font-face{font-family:Apfel;src:url(/f/apfel-500.woff2) format("woff2");font-weight:500 700;font-display:swap}
:root{--paper:#F6F1E7;--ink:#14140F;--teal:#102F3C;--line:rgba(20,20,15,.14);--muted:rgba(20,20,15,.6)}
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
@keyframes in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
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
.welcome .head{display:flex;align-items:flex-end;justify-content:space-between;gap:10px;margin:6px 0 18px}.welcome .charminar{width:96px;display:block}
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
const KEY='tfc-d2c-v1'+(HOST?':'+HOST:'');
let S={};try{S=JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){}
S.a=S.a||{};S.step=S.step||0;
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const steps=['welcome','contact',...Q.map((_,i)=>i),'review'];
const $=s=>document.querySelector(s);const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const visible=f=>!f.showIf||f.showIf[1].includes(S.a[f.showIf[0]]);
function render(){
 const st=steps[S.step];const m=$('#main');$('#err').textContent='';
 $('#back').classList.toggle('on',S.step>0);
 const total=Q.length+1, idx=Math.max(0,Math.min(S.step-1,total));
 $('#prog').style.width=(S.step===0?0:Math.round(idx/total*100))+'%';
 $('#count').textContent=st==='contact'?'Check in':typeof st==='number'?(st+1)+' of '+Q.length:'';
 let h='';
 if(st==='welcome'){h='<div class="screen welcome"><div class="head"><img class="logo" src="/logo.svg" alt="The Founding Co" style="height:22px;margin-bottom:6px"><img class="charminar" src="/charminar.svg" alt=""></div><div class="eyebrow">Hyderabad · 19 Dec 2026</div><h1>Welcome to The Founding Co · D2C Founders Meetup</h1><p class="hint">Check in and tell us about your brand. Ten quick taps, about 90 seconds. Your answers shape the TFC D2C association and its partner deals.</p>'+(HOST?'<span class="host">Host: '+esc(HOST)+'</span>':'')+'</div>';$('#next').textContent=Object.keys(S.a).length?'Continue':'Start';}
 else if(st==='contact'){const c=S.a;h='<div class="screen"><div class="eyebrow">Check in</div><h2>Who are you?</h2>'+
  [['name','Full name','text','name'],['phone','Phone','tel','tel'],['email','Email (optional)','email','email'],['company','Company / brand','text','organization']].map(([k,l,t,ac])=>'<div class="f"><label for="c_'+k+'">'+l+'</label><input class="t" id="c_'+k+'" data-k="'+k+'" type="'+t+'" autocomplete="'+ac+'"'+(t==='tel'?' inputmode="tel"':'')+(t==='email'?' inputmode="email"':'')+' value="'+esc(c[k]||'')+'"></div>').join('')+'</div>';$('#next').textContent='Next';}
 else if(st==='review'){h='<div class="screen"><div class="eyebrow">All set</div><h2>Ready to check in, '+esc((S.a.name||'').split(' ')[0])+'?</h2><p class="hint">Tap below to submit. You can go back to change anything.</p></div>';$('#next').textContent='Submit & check in';}
 else{const q=Q[st];h='<div class="screen"><div class="eyebrow">Question '+q.n+'</div><h2>'+esc(q.title)+'</h2>'+(q.hint?'<p class="hint">'+esc(q.hint)+'</p>':'')+q.fields.filter(visible).map(field).join('')+'</div>';
  $('#next').textContent=st===Q.length-1&&!S.a.notes?'Skip':'Next';}
 m.innerHTML=h;window.scrollTo(0,0);update();
}
function field(f){const v=S.a[f.id];let h='<div class="f" data-f="'+f.id+'">';if(f.label)h+='<div class="lbl">'+esc(f.label)+'</div>';
 if(f.type==='single'||f.type==='multi'){const opts=f.other&&!f.options.includes('Other')?[...f.options,'Other']:f.options;h+='<div class="opts">'+opts.map(o=>{const on=f.type==='multi'?(v||[]).includes(o):v===o;return '<button type="button" class="opt'+(on?' on':'')+'" data-id="'+f.id+'" data-v="'+esc(o)+'">'+esc(o)+'</button>'}).join('')+'</div>';
  const oo=f.type==='multi'?(v||[]).includes('Other'):v==='Other';if(f.other)h+='<input class="t" data-k="'+f.id+'_other" placeholder="Other: type it" value="'+esc(S.a[f.id+'_other']||'')+'" style="display:'+(oo?'block':'none')+'">';}
 else if(f.type==='textarea')h+='<textarea class="t" data-k="'+f.id+'" placeholder="'+esc(f.placeholder||'')+'">'+esc(v||'')+'</textarea>';
 else h+='<input class="t" data-k="'+f.id+'" value="'+esc(v||'')+'">';return h+'</div>';}
function ok(){const st=steps[S.step];
 if(st==='contact'){const a=S.a;if(!(a.name||'').trim())return 'Please add your name.';if((a.phone||'').replace(/\\D/g,'').length<10)return 'Please add a 10-digit phone number.';if(!(a.company||'').trim())return 'Please add your company or brand.';}
 return '';}
function update(){const st=steps[S.step];$('#next').disabled=false;if(st==='contact')$('#next').disabled=!!ok();
 if(typeof st==='number'&&st<Q.length-1){const fs=Q[st].fields.filter(visible);$('#next').disabled=!fs.some(f=>{const v=S.a[f.id];return Array.isArray(v)?v.length:v})}
 if(st===Q.length-1)$('#next').textContent=(S.a.notes||'').trim()?'Next':'Skip';}
function autoAdvance(){const st=steps[S.step];if(typeof st!=='number')return;const fs=Q[st].fields.filter(visible);
 if(fs.every(f=>f.type==='single'&&S.a[f.id]&&S.a[f.id]!=='Other'))setTimeout(()=>{if(steps[S.step]===st)go(1)},260);}
document.addEventListener('click',e=>{const b=e.target.closest('.opt');if(!b)return;const id=b.dataset.id,v=b.dataset.v;const f=Q.flatMap(q=>q.fields).find(x=>x.id===id);
 if(f.type==='single'){S.a[id]=v;}else{let a=S.a[id]||[];if(a.includes(v))a=a.filter(x=>x!==v);else{if(f.max&&a.length>=f.max){$('#err').textContent='Pick up to '+f.max+'. Tap one to remove it.';return}a=[...a,v]}S.a[id]=a;}
 save();const st=steps[S.step];const hadShow=Q[st].fields.some(x=>x.showIf);if(hadShow){render()}else{
 document.querySelectorAll('.opt[data-id="'+id+'"]').forEach(x=>x.classList.toggle('on',f.type==='multi'?S.a[id].includes(x.dataset.v):S.a[id]===x.dataset.v));
 const o=document.querySelector('[data-k="'+id+'_other"]');if(o){const on=f.type==='multi'?S.a[id].includes('Other'):S.a[id]==='Other';o.style.display=on?'block':'none';if(on&&!o.value)o.focus()}
 $('#err').textContent='';update();}
 autoAdvance();});
document.addEventListener('input',e=>{const k=e.target.dataset.k;if(!k)return;S.a[k]=e.target.value;save();update();});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();const ins=[...document.querySelectorAll('input.t')];const i=ins.indexOf(e.target);if(i<ins.length-1&&ins[i+1].offsetParent)ins[i+1].focus();else $('#next').click();}});
function go(d){S.step=Math.max(0,Math.min(steps.length-1,S.step+d));save();render();}
$('#back').onclick=()=>go(-1);
$('#next').onclick=async()=>{const e=ok();if(e){$('#err').textContent=e;return}
 if(steps[S.step]!=='review')return go(1);
 const b=$('#next');b.disabled=true;b.textContent='Checking you in…';
 const fd=new FormData();fd.append('filled_by',HOST);for(const[k,v]of Object.entries(S.a)){if(Array.isArray(v))v.forEach(x=>fd.append(k,x));else fd.append(k,v)}
 try{const r=await fetch('/submit',{method:'POST',body:fd,headers:{accept:'application/json'}});if(!r.ok)throw new Error(await r.text());
  const name=S.a.name||'';localStorage.removeItem(KEY);S={a:{},step:0};thanks(name);}
 catch(err){b.disabled=false;b.textContent='Submit & check in';$('#err').textContent='Could not save. Check your connection and try again.';}};
function thanks(name){$('#foot').style.display='none';$('#back').classList.remove('on');$('#count').textContent='';$('#prog').style.width='100%';
 $('#main').innerHTML='<div class="screen thanks"><img class="charminar" src="/charminar.svg" alt="The Charminar"><div class="eyebrow">You\\'re checked in</div><h1>See you at the table'+(name?', '+esc(name.split(' ')[0]):'')+'.</h1><p class="hint">Thank you. We\\'ll share what we learn tonight and the D2C association deals with everyone here.</p><p style="margin-top:22px"><a href="https://www.thefounding.co">thefounding.co</a></p>'+(HOST?'<p style="margin-top:28px"><button class="next" onclick="location.reload()">Check in the next founder</button></p>':'')+'</div>';}
render();
</script></body></html>`;
}
