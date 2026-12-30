// V0.5: versioned data-driven staff and service certification registry.
// This is a pure module with no network or credentials. All input must be from
// a salon-admin approved source, not from the LLM or customer. IDs are opaque.
const id=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(x);
const whole=x=>Number.isSafeInteger(x)&&x>=0;
const nonempty=x=>typeof x==='string'&&x.trim().length>0&&x.length<=100;
const statuses=['pending','approved','revoked'];
const channels=['public','assisted','human-only'];
function checked(c){
 if(!c||!id(c.serviceId)||!id(c.variantId)||!statuses.includes(c.status)||!channels.includes(c.channel))throw Error('INVALID_CERTIFICATION');
 if(c.status==='approved'&&(!id(c.ruleVersion)||!id(c.squareVariationId)||!id(c.squareVariationVersion)||!whole(c.minutes)||c.minutes===0||!whole(c.priceCents)||c.squareVerified!==true))throw Error('UNVERIFIED_CERTIFICATION');
 return Object.freeze({...c});
}
export function createStaffRegistry({revision,staff}={}){
 if(!id(revision)||!Array.isArray(staff)||staff.length>200)throw Error('INVALID_REGISTRY');
 const map=new Map(),squareIds=new Set();
 for(const person of staff){
   if(!person||!id(person.id)||!nonempty(person.displayName)||!['pending','active','inactive'].includes(person.state)||!Array.isArray(person.certifications)||person.certifications.length>500||map.has(person.id))throw Error('INVALID_STAFF');
   if(person.state==='active'&&(!id(person.squareStaffId)||person.squareVerified!==true))throw Error('UNVERIFIED_STAFF');
   if(person.squareStaffId){if(!id(person.squareStaffId)||squareIds.has(person.squareStaffId))throw Error('DUPLICATE_SQUARE_STAFF');squareIds.add(person.squareStaffId);}
   const certs=new Map();
   for(const c0 of person.certifications){const c=checked(c0);const key=JSON.stringify([c.serviceId,c.variantId]);if(certs.has(key))throw Error('DUPLICATE_CERTIFICATION');certs.set(key,c);}
   map.set(person.id,{id:person.id,displayName:person.displayName,state:person.state,squareStaffId:person.squareStaffId,certs});
 }
 function eligible({serviceId,variantId,channel='public',preferredStaffId}={}){
   if(!id(serviceId)||!id(variantId)||!['public','assisted'].includes(channel)||preferredStaffId!==undefined&&!id(preferredStaffId))return [];
   const out=[];
   for(const p of map.values()){
     if(p.state!=='active'||preferredStaffId&&p.id!==preferredStaffId)continue;
     const c=p.certs.get(JSON.stringify([serviceId,variantId]));
     if(!c||c.status!=='approved'||c.channel==='human-only'||channel==='public'&&c.channel!=='public')continue;
     out.push(Object.freeze({staffId:p.id,displayName:p.displayName,squareStaffId:p.squareStaffId,serviceId,variantId,squareVariationId:c.squareVariationId,squareVariationVersion:c.squareVariationVersion,ruleVersion:c.ruleVersion,minutes:c.minutes,priceCents:c.priceCents,registryRevision:revision}));
   }
   return out;
 }
 return Object.freeze({revision,eligible});
}
// Approved records are immutable within one registry revision; a new revision
// invalidates a pending quote. It does not edit existing appointments.
export function quoteMatchesRegistry(quote,registry,channel='assisted'){
 if(!quote||quote.registryRevision!==registry?.revision)return false;
 const match=registry.eligible({serviceId:quote.serviceId,variantId:quote.variantId,preferredStaffId:quote.staffId,channel})[0];
 return Boolean(match&&['staffId','squareStaffId','serviceId','variantId','squareVariationId','squareVariationVersion','ruleVersion','minutes','priceCents','registryRevision'].every(k=>match[k]===quote[k]));
}
