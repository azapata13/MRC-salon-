import assert from 'node:assert/strict';
import test from 'node:test';
import {processingWindows,evaluateOverlap} from './phase-scheduler.mjs';
const fixture=()=>({
 plan:{mock:true,approved:true,squareProcessingConfigured:true,supervisionAllowsConcurrent:true,staff:'Lola',ruleVersion:'fixture-v1',start:1000,total:150,occupiedResources:['chair'],phases:[{kind:'application',minutes:30},{kind:'processing',minutes:90,bufferBefore:5,bufferAfter:5,concurrentApproved:true},{kind:'finish',minutes:30}]},
 job:{mock:true,staff:'Lola',serviceId:'cut',variantVersion:'1',slotId:'fixture-1',start:1035,end:1065,resources:['chair']},
 snapshot:{mock:true,complete:true,observedAt:990,expiresAt:995,ruleVersion:'fixture-v1',slots:[{id:'fixture-1',staff:'Lola',serviceId:'cut',variantVersion:'1',start:1035,end:1065}],busy:[],capacities:{chair:2}},now:991
});
const cases=[
 ['approved exact slot',x=>{},true],
 ['unapproved service',x=>x.plan.approved=false,false],
 ['Square processing off',x=>x.plan.squareProcessingConfigured=false,false],
 ['supervision required',x=>x.plan.supervisionAllowsConcurrent=false,false],
 ['wrong coiffeuse',x=>x.job.staff='Concetta',false],
 ['outside gap',x=>{x.job.start=1100;x.job.end=1130;x.snapshot.slots[0].start=1100;x.snapshot.slots[0].end=1130},false],
 ['missing slot',x=>x.snapshot.slots=[],false],
 ['stale availability',x=>x.now=996,false],
 ['full chair capacity',x=>x.snapshot.capacities.chair=1,false],
 ['other booking',x=>x.snapshot.busy=[{resource:'staff:Lola',start:1040,end:1050}],false],
 ['wrong duration metadata',x=>x.plan.total=149,false],
 ['resource capacity unverified',x=>x.snapshot.capacities={},false],
 ['unknown resource usage',x=>delete x.plan.occupiedResources,false],
 ['live rejected',x=>x.job.mock=false,false],
 ['rule version changed',x=>x.snapshot.ruleVersion='stale',false],
 ['adjacent reservations use same resource without overlapping',x=>{x.snapshot.capacities.chair=3;x.snapshot.busy=[{resource:'chair',start:1035,end:1050},{resource:'chair',start:1050,end:1065}]},true],
 ['simultaneous chair use exceeds capacity',x=>{x.snapshot.capacities.chair=3;x.snapshot.busy=[{resource:'chair',start:1035,end:1055},{resource:'chair',start:1050,end:1065}]},false]
];
for(const [name,mutate,expected] of cases)test(name,()=>{const x=fixture();mutate(x);assert.equal(evaluateOverlap(x).eligible,expected);});
test('multiple separated processing windows',()=>{const x=fixture();x.plan.total=150;x.plan.phases=[{kind:'application',minutes:20},{kind:'processing',minutes:40,concurrentApproved:true},{kind:'rinse',minutes:20},{kind:'processing',minutes:50,concurrentApproved:true},{kind:'finish',minutes:20}];assert.deepEqual(processingWindows(x.plan),[{start:1020,end:1060},{start:1080,end:1130}]);});
