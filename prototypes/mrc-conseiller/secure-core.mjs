// Security-first pure core. No network calls and no real secrets.
import {advise,catalog,respond} from './advisor.mjs';
import {createMockBooking} from './booking-mock.mjs';
import {normalizeClient,createMockCustomers,createCustomerResolver,createAbuseGuard,HANDOFF} from './client-guard.mjs';
export class ApiError extends Error{constructor(status,code){super(code);this.status=status;this.code=code;}}
const reject=(status,code)=>{throw new ApiError(status,code);};
const isObj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
const clean=(x,keys)=>{if(!isObj(x)||Object.keys(x).some(k=>!keys.includes(k)))reject(400,'INVALID_FIELDS');return x;};
const enums=(val,choices,required=false)=>{if(val===undefined&&!required)return; if(!choices.includes(val))reject(400,'INVALID_VALUE');};
const str=(x,max,pattern)=>typeof x==='string'&&x.length>0&&x.length<=max&&(!pattern||pattern.test(x));
const staff=['any','Concetta','Lola','Maryse','Émilie','Jennifer'];
const ids=catalog.map(x=>x.id);
const variantIds=[...new Set(catalog.flatMap(x=>x.variants.map(v=>v.id)))];
const pii=/[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:\+?1[ .()-]*)?(?:\(?\d{3}\)?[ .-]*)\d{3}[ .-]*\d{4}|\b(?:\d[ -]?){13,19}\b/i;
export function redact(value){return String(value??'').replace(new RegExp(pii.source,'gi'),'[REDACTED]').slice(0,500);}
export function readConfig(env={}){
 const mode=env.MRC_MODE||'mock';
 if(mode!=='mock')reject(503,'PRODUCTION_NOT_IMPLEMENTED');
 // Live secrets are deliberately not read/exposed or accepted by this mock server.
 if(['SQUARE_ACCESS_TOKEN','OPENAI_API_KEY','SQUARE_WEBHOOK_SIGNATURE_KEY'].some(k=>Boolean(env[k])))reject(503,'LIVE_SECRET_NOT_ALLOWED_IN_MOCK');
 const port=Number(env.MRC_PORT||8787);
 if(!Number.isInteger(port)||port<1024||port>65535)reject(503,'INVALID_PORT');
 const origin=env.MRC_ORIGIN||('http://127.0.0.1:'+port);
 if(origin!=='http://127.0.0.1:'+port)reject(503,'LOOPBACK_ONLY');
 return Object.freeze({mode,host:'127.0.0.1',port,origin,bodyLimit:4096,timeout:2500,rateMax:30,rateWindow:60000,sessionTtl:15*60000,maxSessions:256,fixtures:env.MRC_MOCK_FIXTURES==='1'});
}
export function enforceRequest({method,origin,host,contentType,config}){
 if(method!=='POST')reject(405,'METHOD_NOT_ALLOWED');
 if(origin!==config.origin||host!==new URL(config.origin).host)reject(403,'ORIGIN_REJECTED');
 if(!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(contentType||''))reject(415,'JSON_REQUIRED');
}
export function parseBody(raw,limit=4096,byteLength=x=>new TextEncoder().encode(x).length){
 if(typeof raw!=='string'||byteLength(raw)>limit)reject(413,'PAYLOAD_TOO_LARGE');
 try{const o=JSON.parse(raw);if(!isObj(o))reject(400,'INVALID_BODY');return o;}catch(e){if(e instanceof ApiError)throw e;reject(400,'INVALID_JSON');}
}
export function validateAdvice(body){
 clean(body,['lang','intent','service','category','staff','variant','age','hairLength','technique','message']);
 enums(body.lang,['fr','en'],true);
 if(body.message!==undefined){
   if(Object.keys(body).some(k=>!['lang','message'].includes(k))||!str(body.message,500)||pii.test(body.message))reject(400,'MESSAGE_REJECTED');
   return respond(body.message,body.lang);
 }
 enums(body.intent,['recommend','quote','availability','contact','technique','unknown-child-label','change-existing'],true);
 enums(body.service,ids);enums(body.category,['men','women','child','technique']);enums(body.staff,staff);enums(body.variant,variantIds);
 enums(body.hairLength,['above-shoulder','at-shoulder','below-shoulder','unspecified']);
 enums(body.technique,['perm','keratin','color','highlights','balayage','botox','other']);
 if(body.age!==undefined&&(!Number.isInteger(body.age)||body.age<0||body.age>12))reject(400,'INVALID_AGE');
 return advise(body);
}
function validateBookingBody(body,prepare=false){
 clean(body,prepare?['service','variant','staff','slotId','start','version']:['service','variant','staff']);
 enums(body.service,ids,true);enums(body.variant,variantIds,true);enums(body.staff,staff.slice(1),true);
 const item=catalog.find(x=>x.id===body.service);
 if(!item.staff.includes(body.staff)||!item.variants.some(v=>v.id===body.variant))reject(400,'SERVICE_STAFF_VARIANT_MISMATCH');
 if(prepare&&(!str(body.slotId,80,/^mock-[\w-]+$/)||!str(body.version,80,/^mock-[\w-]+$/)||!str(body.start,30,/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/)||!Number.isFinite(Date.parse(body.start))))reject(400,'INVALID_SLOT');
 return body;
}
export function makeLimiter({max=30,window=60000,now=Date.now,maxBuckets=256}={}){
 const buckets=new Map();
 return key=>{const t=now();for(const [k,v] of buckets)if(v.until<=t)buckets.delete(k);let b=buckets.get(key);if(!b){if(buckets.size>=maxBuckets)reject(429,'RATE_LIMIT');b={n:0,until:t+window};buckets.set(key,b);}if(++b.n>max)reject(429,'RATE_LIMIT');};
}
export async function withDeadline(work,ms){
 let timer;try{return await Promise.race([Promise.resolve().then(work),new Promise((_,rej)=>{timer=setTimeout(()=>rej(new ApiError(504,'TIMEOUT')),ms);})]);}finally{clearTimeout(timer);}
}
export function buildMockAdapter({fixtures=false}={}){
 const accepted=new Map();
 return {mode:'mock',async searchAvailability(q){
   if(!fixtures)return [];
   const x=catalog.find(s=>s.id===q.service),v=x?.variants.find(v=>v.id===q.variant);
   if(!v||!x.staff.includes(q.staff))return [];
   const slot={id:'mock-fixture-'+q.service+'-'+q.variant+'-'+q.staff.normalize('NFD').replace(/[\u0300-\u036f]/g,''),version:'mock-v1',service:q.service,variant:q.variant,staff:q.staff,start:'2030-01-02T15:00:00Z',minutes:v.minutes};
   if([...accepted.values()].some(r=>r.slot.staff===slot.staff&&r.slot.start===slot.start))return [];
   return [slot];
 },async book({slot,idempotencyKey,mock,customerId}){
   if(mock!==true||!slot.id.startsWith('mock-')||!idempotencyKey||!customerId)return {status:'rejected'};
   if(accepted.has(idempotencyKey))return accepted.get(idempotencyKey).result;
   if([...accepted.values()].some(r=>(r.slot.staff===slot.staff||r.customerId===customerId)&&r.slot.start===slot.start))return {status:'rejected'};
   const result={status:'accepted',id:'mock-rdv-'+(accepted.size+1),smsStatus:'unknown'};
   accepted.set(idempotencyKey,{result,customerId,slot:{...slot}});return result;
 }};
}
/** Session IDs and nonce generation injected by HTTP entrypoint using node:crypto. */
export function makeApi({config,random,now=Date.now,adapter=buildMockAdapter(),customers=createMockCustomers(),guardOptions={}}){
 if(config?.mode!=='mock'||typeof random!=='function'||adapter?.mode!=='mock')reject(503,'MOCK_ONLY');
 // The HTTP entrypoint never accepts an arbitrary adapter; injection is only for tests.
 const submissions=new Map();
 const sessions=new Map(),guard=createAbuseGuard({now,...guardOptions}),resolve=createCustomerResolver(customers);
 const token=()=>{const t=random();if(!str(t,128,/^[a-zA-Z0-9_-]{16,}$/))reject(503,'INVALID_RANDOM');return t;};
 const reap=()=>{const t=now();for(const [k,v] of sessions)if(v.expires<=t)sessions.delete(k);};
 const get=(sid)=>{reap();const s=sessions.get(sid);if(!s)reject(401,'SESSION_REQUIRED');return s;};
 return async function request({path,body,sessionId,ip='local'}){
   reap();
   if(path==='/api/session'){clean(body,['website']);const admitted=guard.admit({ip,start:true,bot:body.website!==undefined&&body.website!==''});if(!admitted.ok)return {data:admitted};if(sessions.size>=config.maxSessions)reject(429,'SESSION_LIMIT');const sid=token();sessions.set(sid,{expires:now()+config.sessionTtl,drafts:new Map(),draftKey:new Map(),booking:createMockBooking(adapter)});return {sessionId:sid,data:{mode:'mock',expiresIn:config.sessionTtl/1000}};}
   const session=get(sessionId),booking=session.booking;
   const admitted=guard.admit({ip,session:sessionId,input:new TextEncoder().encode(JSON.stringify(body)).length,output:path==='/api/advice'?400:0});
   if(!admitted.ok)return {data:admitted};
   try {
   if(path==='/api/advice')return {data:validateAdvice(body)};
   if(path==='/api/availability'){const q=validateBookingBody(body);return {data:{mode:'mock',slots:await withDeadline(()=>booking.search(q),config.timeout)}};}
   if(path==='/api/prepare'){
      const {client,...fields}=body;const normalized=normalizeClient(client);if(!normalized)reject(400,'SYNTHETIC_CLIENT_REQUIRED');
      const q=validateBookingBody(fields,true);
      // Session-bound fetch and exact revalidation. Return same nonce for identical request.
      const prepared=await withDeadline(()=>booking.prepare(q),config.timeout);
      if(!prepared)return {data:{mode:'mock',status:'unavailable'}};
      const draftKey=JSON.stringify([prepared.key,normalized.phone,normalized.name]);
      const existing=session.draftKey.get(draftKey);
      if(existing){const old=session.drafts.get(existing);if(old.expires>now()||old.result||old.pending)return {data:{...old.summary,nonce:existing,status:old.status}};}
      if(session.drafts.size>=16)reject(429,'DRAFT_LIMIT');
      const nonce=token(),{key,...summary}=prepared;
      session.drafts.set(nonce,{key,summary,status:'prepared',client:normalized,expires:now()+120000});session.draftKey.set(draftKey,nonce);
      return {data:{...summary,nonce,status:'prepared'}};
   }
   if(path==='/api/confirm'){
      clean(body,['nonce','consent']);if(!str(body.nonce,128,/^[a-zA-Z0-9_-]{16,}$/)||body.consent!==true)reject(400,'EXPLICIT_CONFIRMATION_REQUIRED');
      const draft=session.drafts.get(body.nonce);if(!draft)reject(404,'DRAFT_NOT_FOUND');
      if(draft.result)return {data:draft.result};
      if(draft.pending)return {data:await draft.pending};
      if(draft.expires<=now()){draft.client=null;draft.status='expired';return {data:{mock:true,status:'expired'}};}
      if(draft.status!=='prepared')return {data:{mock:true,status:'unknown-do-not-retry'}};
      draft.status='submitting';
      // Never retry a timed-out write: must reconcile first; no live write exists here.
      const deadline=now()+config.timeout;
      draft.pending=withDeadline(async()=>{const client=await resolve(draft.client);if(!client.id)return {...HANDOFF,mock:true};if(now()>=deadline||draft.status!=='submitting')return {mock:true,status:'unknown-do-not-retry'};const operation=JSON.stringify([client.id,draft.key]);if(submissions.has(operation))return submissions.get(operation);if(submissions.size>=4096)return {...HANDOFF,mock:true};const write=booking.confirm(draft.key,true,client.id);submissions.set(operation,write);return write;},config.timeout).then(r=>{draft.status=r.status;draft.result=r;draft.client=null;return r;},()=>{draft.status='unknown-do-not-retry';draft.result={mock:true,status:draft.status};draft.client=null;return draft.result;});
      return {data:await draft.pending};
   }
   reject(404,'NOT_FOUND');
   }finally{admitted.release();}
 };
}
