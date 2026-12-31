// Run: node --test tests/transition-and-contact.test.cjs
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
const modalScript = html.match(/<dialog class="transition-pop"[\s\S]*?<\/dialog>\s*<script>\s*([\s\S]*?)<\/script>/)[1];
const formScript = html.match(/<form id="mrc-contact-form"[\s\S]*?<\/form>\s*<script>\s*([\s\S]*?)<\/script>/)[1];

class Element {
  constructor() { this.listeners = {}; this.attrs = {}; this.isConnected = true; this.hidden = false; this.dataset = {}; }
  addEventListener(name, fn) { (this.listeners[name] ||= []).push(fn); }
  dispatch(name, detail = {}) { return Promise.all((this.listeners[name] || []).map(fn => fn({target: this, ...detail}))); }
  dispatchEvent(event) { this.dispatch(event.type); return true; }
  setAttribute(name, value) { this.attrs[name] = value; }
  removeAttribute(name) { delete this.attrs[name]; }
  focus() { this.focused = true; }
}
function modalHarness({seen=false, blockedStorage=false, noNativeDialog=false, openThrows=false}={}) {
  const modal = new Element(), close = new Element(), story = new Element(), header = new Element(), heading = new Element();
  modal.hidden=true;
  modal.open=false;
  if (!noNativeDialog) modal.showModal = () => { if(openThrows)throw new Error('not supported'); modal.open=true; };
  modal.close = () => { modal.open=false; modal.dispatch('close'); };
  modal.getBoundingClientRect = () => ({left:20,right:300,top:20,bottom:500});
  const history = {querySelector: selector => selector === 'h2' ? heading : null};
  const classSet = new Set();
  const classes = {add: c=>classSet.add(c),remove:c=>classSet.delete(c),contains:c=>classSet.has(c)};
  const map={transitionPop:modal,transitionClose:close,transitionStory:story,histoire:history};
  const storage = new Map(seen ? [['mrcTransitionSeenV2','1']] : []);
  const sessionStorage={getItem:k=>{if(blockedStorage)throw Error('denied');return storage.get(k)},setItem:(k,v)=>{if(blockedStorage)throw Error('denied'); storage.set(k,v)}};
  const document={getElementById:id=>map[id],body:{classList:classes},activeElement:header,readyState:'complete'};
  vm.runInNewContext(modalScript,{document,sessionStorage,HTMLElement:Element,setTimeout:fn=>fn(),requestAnimationFrame:fn=>fn(),window:{}});
  return {modal,close,story,header,heading,storage,classes};
}

test('Markup preserves the approved copy, exact source artwork and story destination',()=>{
 assert.match(html,/<h2 id="transitionTitle">Maryse Racine Coiffure devient MRC Salon<\/h2>/);
 assert.match(html,/<p id="transitionDescription">Même équipe, même savoir-faire et le même accueil chaleureux, avec une nouvelle identité\.<\/p>/);
 assert.match(html,/<image href="assets\/img\/maryse-racine-logo\.webp"[^>]*filter="url\(#mrcLegacyAlpha\)"/);
 assert.match(html,/<img class="new-logo" src="assets\/img\/mrc-logo-black\.png"/);
 assert.match(html,/<a[^>]*id="transitionStory" href="#histoire">/);
 assert.match(html,/<section[^>]*id="histoire"/);
 const actions=html.match(/<div class="transition-actions">([\s\S]*?)<\/div>/)[1];
 assert(actions.indexOf('id="transitionStory"')<actions.indexOf('id="transitionClose"'));
 assert.match(actions,/Voir notre histoire/);
 assert.match(actions,/Fermer/);
 assert.match(actions,/See our story/);
 assert.match(actions,/>Close</);
});
test('Luminance matrix yields a genuinely transparent white background and opaque black lettering',()=>{
 const matrix=html.match(/<feColorMatrix[^>]*values="([^"]+)"/)[1].trim().split(/\s+/).map(Number);
 assert.equal(matrix.length,20);
 const alpha=(r,g,b,a)=>matrix[15]*r+matrix[16]*g+matrix[17]*b+matrix[18]*a+matrix[19];
 assert(Math.abs(alpha(1,1,1,1))<1e-9);
 assert.equal(alpha(0,0,0,1),1);
 assert(Math.abs(alpha(.5,.5,.5,1)-.5)<1e-9);
});
test('Dialog opens once a session; Fermer dismisses, remembers and restores focus',async()=>{
 const h=modalHarness();assert.equal(h.modal.open,true);assert.equal(h.classes.contains('mrc-transition-open'),true);
 await h.close.dispatch('click');assert.equal(h.modal.open,false);assert.equal(h.modal.hidden,true);assert.equal(h.storage.get('mrcTransitionSeenV2'),'1');assert.equal(h.header.focused,true);assert.equal(h.classes.contains('mrc-transition-open'),false);
 const same=modalHarness({seen:true});assert.equal(same.modal.open,false);assert.equal(same.modal.hidden,true);
});
test('Voir notre histoire dismisses and focuses the real section heading',async()=>{
 const h=modalHarness();await h.story.dispatch('click');assert.equal(h.modal.open,false);assert.equal(h.heading.attrs.tabindex,'-1');assert.equal(h.heading.focused,true);assert.equal(h.header.focused,undefined);
});
test('Native dismissal (Escape) and outside backdrop clean up; inside click does not close',async()=>{
 const h=modalHarness();await h.modal.dispatch('click',{clientX:50,clientY:50});assert.equal(h.modal.open,true);
 await h.modal.dispatch('click',{clientX:2,clientY:2});assert.equal(h.modal.open,false);assert.equal(h.modal.hidden,true);
 const e=modalHarness();e.modal.close();assert.equal(e.modal.hidden,true);assert.equal(e.classes.contains('mrc-transition-open'),false);
});
test('Storage failure, missing dialog API and open failure do not block the site',async()=>{
 const h=modalHarness({blockedStorage:true});await h.close.dispatch('click');assert.equal(h.modal.hidden,true);
 assert.equal(modalHarness({noNativeDialog:true}).modal.hidden,true);
 const no=modalHarness({openThrows:true});assert.equal(no.modal.hidden,true);assert.equal(no.classes.contains('mrc-transition-open'),false);
});
test('Responsive layout provides no horizontal overflow by design, scroll limit, two 44px+ controls, bilingual CSS and reduced motion',()=>{
 const css=html.match(/<style id="mrc-transition-v2">([\s\S]*?)<\/style>/)[1];
 assert.match(css,/width:min\(600px,calc\(100vw - 28px\)\)/);
 assert.match(css,/max-height:calc\(100dvh - 28px\)/);
 assert.match(css,/overflow-y:auto/);
 assert.match(css,/grid-template-columns:1fr 1fr/);
 assert.match(css,/min-height:48px/);
 assert.match(css,/html\[lang\^="en"\] #transitionPop \.transition-en\{display:inline\}/);
 assert.match(css,/prefers-reduced-motion:reduce/);
});

function contactHarness({outcome=200,language='fr',honey='',valid=true,delay=false}={}){
 const form=new Element(), status=new Element(), button=new Element(), service=new Element();
 form.reportValidity=()=>valid; form.querySelector=s=>s==='#service'?service:button;form.reset=()=>{form.resetCount=(form.resetCount||0)+1};
 const payload={name:'Test synthétique',email:'test@example.invalid',phone:'5145550100',service:'Coupe homme',message:'Données fictives',_honey:honey};
 let calls=[];let resolveFetch;
 const perform=()=>{if(outcome==='network')throw Error('network');return {status:outcome,ok:outcome===200,json:async()=>({success:true,code:'accepted'})}};
 const fetch=async(url,init)=>{calls.push({url,init});if(delay)await new Promise(r=>resolveFetch=r);return perform()};
 const document={getElementById:id=>id==='mrc-contact-form'?form:status,documentElement:{lang:language}};
 class F {constructor(){return Object.entries(payload)}}
 const window={fetch,AbortController,setTimeout:()=>1,clearTimeout:()=>{}};
 vm.runInNewContext(formScript,{document,window,fetch,FormData:F,AbortController,Event:class {constructor(type){this.type=type}}});
 form.submit=()=>form.dispatch('submit',{preventDefault:()=>{}});
 return {form,status,button,calls,release:()=>resolveFetch?.()};
}
test('WHC transport success is mocked; endpoint is same-origin and form resets only after acceptance',async()=>{
 const h=contactHarness();await h.form.submit();assert.equal(h.calls.length,1);assert.equal(h.calls[0].url,'/mrc-contact.php');assert.equal(h.status.dataset.state,'success');assert.equal(h.form.resetCount,1);assert.equal(h.button.disabled,false);
});
test('WHC mocked 503 retains entered message, resets busy state, and allows retry',async()=>{
 const h=contactHarness({outcome:503});await h.form.submit();assert.equal(h.status.dataset.state,'error');assert.equal(h.form.resetCount,undefined);assert.equal(h.button.disabled,false);assert.match(h.status.textContent,/message est conservé/);assert.equal(h.form.attrs['aria-busy'],undefined);
});
test('Contact form validates, rejects populated honeypot, and prevents duplicate submissions',async()=>{
 const bad=contactHarness({valid:false});await bad.form.submit();assert.equal(bad.calls.length,0);
 const robot=contactHarness({honey:'bot'});await robot.form.submit();assert.equal(robot.calls.length,0);
 const h=contactHarness({delay:true});const first=h.form.submit();await h.form.submit();assert.equal(h.calls.length,1);h.release();await first;assert.equal(h.form.resetCount,1);
});
test('English contact failure is shown honestly; direct fallback and native form action remain',async()=>{
 const h=contactHarness({outcome:'network',language:'en'});await h.form.submit();assert.match(h.status.textContent,/could not confirm sending/);assert.match(html,/mailto:mrcsalon\.inc@gmail\.com/);assert.match(html,/<form id="mrc-contact-form" action="\/mrc-contact\.php"/);
});

test('Server duplicate and rate limits retain content with clear FR/EN feedback',async()=>{
  const d=contactHarness({outcome:409});await d.form.submit();assert.equal(d.status.dataset.state,'duplicate');assert.equal(d.form.resetCount,undefined);
  const r=contactHarness({outcome:429,language:'en'});await r.form.submit();assert.equal(r.status.dataset.state,'rate');assert.match(r.status.textContent,/Please wait/);assert.equal(r.form.resetCount,undefined);
});
