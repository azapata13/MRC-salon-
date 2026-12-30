// Synthetic-only V0.6. No live I/O. In production, these stores must be durable,
// distributed and protected. Never expose lookup results or contact values.
export const HANDOFF={status:'handoff',call:'tel:+14504422323'};
const nameKey=s=>s.normalize('NFKC').trim().replace(/\s+/g,' ').toLocaleLowerCase('fr-CA');
export function normalizeClient(input){
 if(!input||Object.getPrototypeOf(input)!==Object.prototype||Object.keys(input).some(k=>!['name','phone','consent'].includes(k))||input.consent!==true)return null;
 const {name,phone}=input;
 if(typeof name!=='string'||name.length>72||!/^\p{L}[\p{L}\p{M} .'-]*$/u.test(name.trim())||typeof phone!=='string'||phone.length>30||!/^[+\d(). -]+$/.test(phone))return null;
 let digits=phone.replace(/\D/g,'');if(digits.length===11&&digits.startsWith('1'))digits=digits.slice(1);
 // Strictly synthetic NANP 555-01xx numbers: do not accept real PII in pilot.
 if(!/^[2-9]\d{2}55501\d{2}$/.test(digits))return null;
 return {name:nameKey(name),phone:'+1'+digits};
}
export function createMockCustomers({seed=[]}={}){
 const records=seed.map(x=>({...x}));let next=records.length;
 return {mode:'mock',async exact(phone){return records.filter(x=>x.phone===phone).map(x=>({...x}));},async create(client,key){const existing=records.find(r=>r.key===key);if(existing)return {...existing};const r={id:'mock-customer-'+ ++next,...client,key};records.push(r);return {...r};},count:()=>records.length};
}
export function createCustomerResolver(adapter){
 if(adapter?.mode!=='mock'||typeof adapter.exact!=='function'||typeof adapter.create!=='function')throw Error('MOCK_CUSTOMERS_ONLY');
 const locks=new Map();
 return async(client)=>{
  const key=client.phone;
  // Serialize search+create by contact even across sessions; never merge/update.
  const prior=locks.get(key)||Promise.resolve();
  const work=prior.catch(()=>{}).then(async()=>{
   const found=await adapter.exact(key);
   if(!Array.isArray(found))return HANDOFF;
   if(found.length===0){const created=await adapter.create(client,key);return typeof created?.id==='string'?{id:created.id}:HANDOFF;}
   if(found.length!==1||found[0].phone!==key||found[0].name!==client.name||typeof found[0].id!=='string')return HANDOFF;
   return {id:found[0].id};
  });
  locks.set(key,work);
  try{return await work;}finally{if(locks.get(key)===work)locks.delete(key);}
 };
}
// Cost units are synthetic reservations, not a claim about a provider tariff.
// Charge the maximum estimated input+output before work, including failed calls.
// Hard caps include both absolute tokens and configured hypothetical cost.
export function createAbuseGuard({now=Date.now,window=60000,day=86400000,sessionTurns=20,ipTurns=120,ipStarts=30,globalTokens=1000000,sessionTokens=20000,globalMicros=1000000,sessionMicros=20000,inputMicroPerToken=1,outputMicroPerToken=2,maxInput=2000,maxOutput=400,maxConcurrent=16,maxBuckets=512}={}){
 const ips=new Map(),sessions=new Map();let period={until:now()+day,tokens:0,micros:0},active=0;
 const bucket=(map,key,t,ttl=window)=>{for(const[k,v]of map)if(v.until<=t&&v.cooldown<=t)map.delete(k);let b=map.get(key);if(!b){if(map.size>=maxBuckets)return null;b={until:t+ttl,turns:0,starts:0,tokens:0,micros:0,cooldown:0,strikes:0};map.set(key,b);}if(b.until<=t){b.until=t+window;b.turns=0;b.starts=0;}return b;};
 const deny=(reason)=>({...HANDOFF,reason});
 const penalize=(b,t)=>{b.strikes=Math.min(4,b.strikes+1);b.cooldown=t+Math.min(120000,5000*2**(b.strikes-1));};
 return {admit({ip,session,input=0,output=maxOutput,start=false,bot=false}){
  const t=now(),i=bucket(ips,ip,t);if(!i)return deny('capacity');
  if(i.cooldown>t)return deny('cooldown');
  // Ordinary NAT/shared IP gets a higher threshold than individual chats.
  if(bot){if(++i.strikes>=3)penalize(i,t);return deny('bot');}
  if(++i.turns>ipTurns||(start&&++i.starts>ipStarts)){penalize(i,t);return deny('rate');}
  if(start)return {ok:true};
  if(!session)return deny('session');
  if(!Number.isInteger(input)||input<0||input>maxInput||!Number.isInteger(output)||output<0||output>maxOutput)return deny('input-output-limit');
  const s=bucket(sessions,session,t,15*window);if(!s)return deny('capacity');
  const tokens=input+output,micros=input*inputMicroPerToken+output*outputMicroPerToken;
  if(t>=period.until)period={until:t+day,tokens:0,micros:0};
  if(s.turns>=sessionTurns||s.tokens+tokens>sessionTokens||s.micros+micros>sessionMicros)return deny('session-budget');
  if(period.tokens+tokens>globalTokens||period.micros+micros>globalMicros||active>=maxConcurrent)return deny('capacity');
  s.turns++;s.tokens+=tokens;s.micros+=micros;period.tokens+=tokens;period.micros+=micros;active++;let done=false;
  return {ok:true,release(){if(!done){done=true;active--;}}};
 },usage:()=>({...period,active})};
}
