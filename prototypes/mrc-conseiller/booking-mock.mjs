import {catalog} from './advisor.mjs';
// Only an explicitly injected mock adapter is accepted. No real Square writes.
const find=(q)=>{const item=catalog.find(x=>x.id===q.service);const variant=item?.variants.find(x=>x.id===q.variant);return item&&variant&&item.staff.includes(q.staff)?{item,variant}:null;};
const stable=(q)=>JSON.stringify([q.service,q.variant,q.staff,q.slotId,q.start,q.version]);
export function createMockBooking(adapter){
 if(adapter?.mode!=='mock'||typeof adapter.searchAvailability!=='function'||typeof adapter.book!=='function')throw Error('Mock adapter required');
 const prepared=new Map(), completed=new Map(), inflight=new Map();
 async function search(q){
  const matching=find(q);if(!matching)return [];
  const list=await adapter.searchAvailability(q);
  return list.filter(x=>x.service===q.service&&x.variant===q.variant&&x.staff===q.staff&&typeof x.id==='string'&&typeof x.version==='string'&&Number.isFinite(Date.parse(x.start))&&x.minutes===matching.variant.minutes);
 }
 return {search,async prepare(q){
   const matching=find(q);if(!matching)return null;
   const slot=(await search(q)).find(x=>x.id===q.slotId&&x.start===q.start&&x.version===q.version);if(!slot)return null;
   const key=stable(q),summary={key,service:q.service,variant:q.variant,staff:q.staff,start:slot.start,price:matching.variant.price,minutes:matching.variant.minutes,mock:true};
   prepared.set(key,{q:{...q},summary});return summary;
 },async confirm(key,consent,customerId='mock-legacy-test'){
   if(consent!==true||!prepared.has(key))return {status:'not-confirmed',mock:true};
   const submission=JSON.stringify([customerId,key]);
   if(completed.has(submission))return completed.get(submission);
   if(inflight.has(submission))return inflight.get(submission);
   const {q}=prepared.get(key);
   const task=(async()=>{
      const slot=(await search(q)).find(x=>x.id===q.slotId&&x.start===q.start&&x.version===q.version);
      if(!slot)return {status:'unavailable',mock:true};
      const result=await adapter.book({slot,idempotencyKey:submission,mock:true,customerId});
      if(result?.status==='accepted'&&typeof result.id==='string'){const out={status:'accepted',id:result.id,mock:true,notificationsGuaranteed:false,smsStatus:'not-sent-mock'};completed.set(submission,out);return out;}
      return {status:'not-confirmed',mock:true};
   })();
   inflight.set(submission,task);try{return await task;}finally{inflight.delete(submission);}
 }};
}
/** Processing metadata is descriptive, not an authorization to overbook.
 * The scheduler needs a separately returned, exact availability for the proposed job. */
export function canFitDuringProcessing(plan,other){
 if(plan?.approved!==true||other?.slotReturned!==true||other?.mock!==true)return false;
 const {initial,processing,final,buffer,total}=plan;
 if(![initial,processing,final,buffer,total,other.startMinute,other.duration].every(x=>Number.isInteger(x)&&x>=0)||other.duration===0||initial+processing+final!==total)return false;
 return other.startMinute>=initial+buffer&&other.startMinute+other.duration<=initial+processing-buffer;
}
