// V0.3: mock-only phase scheduling. Never changes a Square service or books a client.
// Inputs are trusted, salon-approved fixture rules plus a read-only availability snapshot.
// Do not expose this function directly to AI/customer input. Square is still the final authority.
const integer=(n)=>Number.isSafeInteger(n)&&n>=0;
const interval=(x)=>x&&integer(x.start)&&integer(x.end)&&x.start<x.end;
const inside=(a,b)=>a.start>=b.start&&a.end<=b.end;
const hits=(a,b)=>a.start<b.end&&b.start<a.end;
const no=(reason)=>({eligible:false,reason,mock:true});
const validResource=(x)=>typeof x==='string'&&x.length>0&&x.length<=80;
// A resource occupied during the pose (e.g. client's chair) remains occupied.
// All intervals use absolute epoch minutes, so midnight/DST ambiguity stays out of the engine.
export function processingWindows(plan){
 if(!plan||plan.mock!==true||plan.approved!==true||plan.squareProcessingConfigured!==true||plan.supervisionAllowsConcurrent!==true||typeof plan.staff!=='string'||!plan.ruleVersion||!integer(plan.start)||!integer(plan.total)||!Array.isArray(plan.phases)||plan.phases.length<3)return [];
 let offset=plan.start;const windows=[];
 for(const phase of plan.phases){
   if(!phase||!['application','processing','finish','cut','consultation','rinse','buffer'].includes(phase.kind)||!integer(phase.minutes)||phase.minutes===0||!integer(phase.bufferBefore??0)||!integer(phase.bufferAfter??0))return [];
   const end=offset+phase.minutes;
   if(!Number.isSafeInteger(end))return [];
   if(phase.kind==='processing'&&phase.concurrentApproved===true){
     const start=offset+(phase.bufferBefore??0),stop=end-(phase.bufferAfter??0);
     if(start<stop)windows.push({start,end:stop});
   }
   offset=end;
 }
 if(offset-plan.start!==plan.total||plan.phases[0].kind==='processing'||plan.phases.at(-1).kind==='processing')return [];
 return windows;
}
export function evaluateOverlap({plan,job,snapshot,now}={}){
 if(plan?.mock!==true||job?.mock!==true||snapshot?.mock!==true)return no('MOCK_ONLY');
 const windows=processingWindows(plan);
 if(!windows.length)return no('UNVALIDATED_PROCESSING');
 if(!interval(job)||job.staff!==plan.staff||!job.serviceId||!job.variantVersion||!job.slotId||!Array.isArray(job.resources)||!job.resources.length||!job.resources.every(validResource)||new Set(job.resources).size!==job.resources.length)return no('INVALID_JOB');
 if(!integer(now)||!integer(snapshot.observedAt)||!integer(snapshot.expiresAt)||snapshot.observedAt>now||snapshot.expiresAt<=now||snapshot.expiresAt-snapshot.observedAt>5||snapshot.ruleVersion!==plan.ruleVersion||snapshot.complete!==true||!Array.isArray(snapshot.slots)||!Array.isArray(snapshot.busy)||!snapshot.capacities||!Array.isArray(plan.occupiedResources)||!plan.occupiedResources.every(validResource)||new Set(plan.occupiedResources).size!==plan.occupiedResources.length)return no('STALE_OR_INCOMPLETE_SNAPSHOT');
 if(job.start<now||!windows.some(w=>inside(job,w)))return no('OUTSIDE_PROCESSING_WINDOW');
 if(!snapshot.slots.some(s=>s.id===job.slotId&&s.staff===job.staff&&s.serviceId===job.serviceId&&s.variantVersion===job.variantVersion&&s.start===job.start&&s.end===job.end))return no('SQUARE_SLOT_NOT_RETURNED');
 // The snapshot must include all other occupied intervals. The service in progress is
 // represented by plan.occupiedResources for this processing window, not double counted.
 for(const b of snapshot.busy){if(!interval(b)||!validResource(b.resource))return no('INVALID_BUSY_INTERVAL');}
 for(const b of snapshot.busy)if(b.resource==='staff:'+job.staff&&hits(b,job))return no('STAFF_BUSY');
 for(const resource of job.resources){
   const cap=snapshot.capacities[resource];
   if(!integer(cap)||cap===0)return no('RESOURCE_CAPACITY_UNKNOWN');
   const overlapping=snapshot.busy.filter(x=>x.resource===resource&&hits(x,job));
   const base=(plan.occupiedResources.includes(resource)?1:0)+1;
   const points=[job.start,...overlapping.map(x=>Math.max(job.start,x.start))];
   if(points.some(t=>base+overlapping.filter(x=>x.start<=t&&t<x.end).length>cap))return no('RESOURCE_CONFLICT');
 }
 return {eligible:true,mock:true,status:'proposal-only',reason:'EXACT_MOCK_SLOT_AND_APPROVED_WINDOW'};
}
