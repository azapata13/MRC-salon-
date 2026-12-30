// Prototype only: public catalog snapshot, 2026-12-29. No credentials, network or PII.
const team = ['Concetta','Lola','Maryse','Émilie'];
const j = ['Jennifer'];
const v=(id,fr,en,price,minutes)=>({id,fr,en,price,minutes});
const one=(price,minutes)=>[v('standard','Standard','Standard',price,minutes)];
const lengths=(a,b,c)=>[v('court','Court','Short',...a),v('mi-long','Mi-long','Medium',...b),v('long','Long','Long',...c)];
const s=(id,category,fr,en,square,staff,variants)=>({id,category,fr,en,square,staff,variants,tax:staff===j?'unconfirmed':'included'});
export const catalog=[
s('men-mrc','men','Coupe homme – MRC',"Men’s cut – MRC",'KDYW4H7ZA6KI5HXH4S2V6ZE2',team,one(37,30)),
s('clipper','men','Tête à la tondeuse','Clipper cut','B7N364X7KH64KHSMX2UAA5GT',team,one(32,25)),
s('crown','men','Couronne aux ciseaux','Scissor crown','WMSDZCMZJXIJRHGSAFMTO7LB',team,one(32,30)),
s('men-jenn','men','Coupe homme – Jennifer',"Men’s cut – Jennifer",'ZR5GTNG53VR4ELGQNHGOVLSK',j,one(40,30)),
s('beard','men','Barbe','Beard','NZSOKW5KZ6NUQ7RL3MQBVZNC',j,one(30,30)),
s('cut-beard','men','Coupe + barbe','Cut + beard','Z55OQ2M3XDK2KV4XIL4B633X',j,one(55,60)),
s('shave-beard','men','Rasage de tête + barbe','Head shave + beard','3V5VLMIQ4XRVCIQY5ITVTI2G',j,one(40,30)),
s('women-cut','women','Coupe femme',"Women’s cut",'EAX3ZKLQHGM5R4HNMIDW7G5J',team,lengths([45,35],[55,45],[70,60])),
s('blowdry','women','Mise en plis','Blow-dry','JEBDP4TVE3OGC67W7EUDW4KO',team,lengths([40,30],[55,45],[70,60])),
s('cut-blowdry','women','Coupe + mise en plis','Cut + blow-dry','XQMDUMFRVSNBMW55TZMPA5I3',team,lengths([65,50],[75,60],[95,75])),
s('fringe','women','Frange','Fringe trim','AOSLQPNH6I3EM3VRBUJBM6VJ',team,one(16,15)),
s('child-mrc','child','Coupe enfant – MRC',"Child’s cut – MRC",'5QCZ7VYH3RFAHGATILEKTHNU',team,[v('0-5','5 ans et moins','5 and under',27,25),v('6-12','6 à 12 ans','6–12 years',32,30)]),
s('child-jenn','child','Coupe enfant – Jennifer',"Child’s cut – Jennifer",'WKKQCZOQGERBZREXNI57SSS6',j,[v('0-10','10 ans et moins','10 and under',35,30)]),
s('hair-treatment','women','Traitement capillaire','Hair treatment','2LGQIZEF3Q3PZT2OMAXFGX3Z',team,one(17,15))
];
const widget={Concetta:'774wi6vb3f865q',Lola:'nwiv9linbbd6l4',Maryse:'ke9b9m3ezu9lrf','Émilie':'wsk6wtzsx2uxdl'};
const jWidget={'men-jenn':'wmgz6cmavaajdi',beard:'3r1ryv33ujjn8w','cut-beard':'bmqsuq3pbfxh2u','shave-beard':'wgilzx73pbbean','child-jenn':'qf600izcn8uevv'};
const base=(w='rp5bjlncprwd2a')=>'https://book.squareup.com/appointments/'+w+'/location/LN9DXCH8GFDB9/services';
export const contact={phone:'tel:+14504422323',square:base(),instruction:{fr:'Dans Square, appuyez sur « Text us » puis entrez votre message.',en:'In Square, select “Text us” and enter your message.'}};
export const techniques={perm:{staff:['Maryse']},keratin:{staff:['Lola']},color:{staff:[]},highlights:{staff:[]},balayage:{staff:[]},botox:{staff:[]},other:{staff:[]}};
const norm=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const person=x=>[...team,...j].find(n=>norm(n)===norm(x));
export function bookingLink(service,staff='any'){
 const item=catalog.find(x=>x.id===service);
 if(!item||staff!=='any'&&!item.staff.includes(staff))return null;
 return base(staff==='Jennifer'?jWidget[item.id]:widget[staff])+'/'+item.square;
}
const findService=id=>catalog.find(s=>s.id===id);
const local=(fr,en,lang)=>lang==='en'?en:fr;
// Standing salon policy (2026-12-30): the assistant may never alter an existing booking.
export function needsHumanForExistingBooking(text){
 const t=norm(text).replace(/[’']/g,' ');
 const mutation=/\b(?:annul\w*|deplac\w*|report\w*|modifi\w*|reprogramm\w*|cancel\w*|reschedul\w*|rebook\w*|postpon\w*)\b/.test(t);
 const alter=/\b(?:chang\w*|avanc\w*|retard\w*|mov\w*|edit\w*|updat\w*|switch\w*|delay\w*)\b/.test(t);
 const appointment=/\b(?:rdv|rendez[ -]vous|reservation|booking|appointment|horaire|creneau|time slot)\b/.test(t);
 return mutation||(alter&&appointment);
}
const handoffExisting=(lang)=>({type:'contact',reason:'EXISTING_BOOKING_HUMAN_ONLY',message:local('Pour modifier ou annuler un rendez-vous existant, veuillez appeler le salon. Je ne peux pas effectuer ces changements.','To change or cancel an existing appointment, please call the salon. I cannot make those changes.',lang),contact:{phone:contact.phone}});
const unknown=(lang)=>({type:'clarify',message:local('Je peux vous aider à choisir un service. Pour une confirmation, contactez le salon.','I can help you choose a service. For confirmation, contact the salon.',lang),contact});
/** Intent adapter receives enum-like structured input from web, phone or eventual AI.
 * All output cards/links come from allowlist; unknown fields never become commands. */
export function advise(input={}){
 const lang=input.lang==='en'?'en':'fr', staff=input.staff==='any'||!input.staff?'any':person(input.staff);
 if(input.intent==='change-existing')return handoffExisting(lang);
 if(!staff)return unknown(lang);
 if(input.intent==='contact')return {type:'contact',contact};
 if(input.intent==='technique'){
  const t=techniques[input.technique]||techniques.other;
  return {type:'contact',staff:t.staff,message:local('Un diagnostic est nécessaire : la durée et le prix varient. Appelez le salon ou écrivez-nous dans Square.','A consultation is needed: duration and price vary. Call the salon or message us in Square.',lang),contact};
 }
 if(input.intent==='unknown-child-label')return {type:'clarify',message:local('Le service « Les petits explos » doit être confirmé par le salon.','The service “Les petits explos” needs confirmation from the salon.',lang),contact};
 if(!['recommend','quote','availability'].includes(input.intent))return unknown(lang);
 const item=findService(input.service);
 let items=item?[item]:catalog.filter(s=>s.category===input.category);
 if(!item&&input.service)return unknown(lang);
 if(!items.length)return {type:'category',categories:['men','women','child','technique']};
 if(staff!=='any')items=items.filter(s=>s.staff.includes(staff));
 if(!items.length)return {type:'staff-mismatch',message:local('Cette personne ne propose pas ce service. Choisissez une autre personne.','This team member does not provide that service. Choose another team member.',lang),contact};
 if((item?.category==='child'||input.category==='child')&&input.age!==undefined){
   if(!Number.isInteger(input.age)||input.age<0||input.age>12)return unknown(lang);
   const a=input.age;
   items=items.filter(s=>s.id!=='child-jenn'||a<=10);
   if(!items.length)return {type:'clarify',message:local('Le tarif Jennifer pour 11–12 ans doit être confirmé.','Jennifer’s rate for ages 11–12 needs confirmation.',lang),contact};
 }
 const cards=items.map(s=>{
   let variants=s.variants;
   if(s.category==='child'&&Number.isInteger(input.age)&&input.age>=0&&input.age<=12){
     variants=variants.filter(x=>s.id==='child-mrc'?(input.age<=5?x.id==='0-5':x.id==='6-12'):input.age<=10);
   }
   if(input.variant)variants=variants.filter(x=>x.id===input.variant);
   return {service:s.id,label:s[lang],staff:s.staff,variants:variants.map(x=>({id:x.id,label:x[lang],price:x.price,minutes:x.minutes})),tax:s.tax,link:bookingLink(s.id,staff)};
 }).filter(x=>x.variants.length);
 if(!cards.length)return unknown(lang);
 if(input.intent==='availability')return {type:'handoff',message:local('Les disponibilités réelles sont dans Square.','Live availability is in Square.',lang),cards};
 return {type:'services',cards,question:input.hairLength&&!input.variant?local('Quelle variante Square choisissez-vous : court, mi-long ou long ?','Which Square option do you choose: short, medium or long?',lang):null};
}
/** Offline fallback interpreter; not an AI. Trusted adapter may replace it using strict schema.
 * No conversation text retained. Never parse a user-supplied price or URL. */
export function interpret(text,lang='fr'){
 const t=norm(text).slice(0,500);
 const staff=[...team,...j].find(n=>t.includes(norm(n)))||'any';
 const a={lang,staff,intent:'recommend'};
 if(needsHumanForExistingBooking(t))return {...a,intent:'change-existing'};
 if(/petits? explos/.test(t))return {...a,intent:'unknown-child-label'};
 if(/permanente|\bperm\b|keratin|keratine|botox|balayage|meches|highlights|coloration|colour|coloring|technique|toner|gloss/.test(t)){
 const technique=/perm/.test(t)?'perm':/keratin/.test(t)?'keratin':/botox/.test(t)?'botox':/balayage/.test(t)?'balayage':/meches|highlights/.test(t)?'highlights':'color';
 return {...a,intent:'technique',technique};
 }
 if(/appeler|contact|telephone|call salon/.test(t))return {...a,intent:'contact'};
 if(/enfant|child|kid/.test(t)){const age=t.match(/\b(\d{1,2})\s*(ans|years?)/);return {...a,category:'child',...(age?{age:Number(age[1])}:{}),...(staff==='Jennifer'?{service:'child-jenn'}:staff!=='any'?{service:'child-mrc'}:{})};}
 const variant=/mi.long|medium/.test(t)?'mi-long':/\bcourt\b|\bshort\b/.test(t)?'court':/\blong\b/.test(t)?'long':undefined;
 const hairLength=/epaules|shoulder/.test(t)?'shoulders-unspecified':undefined;
 if(/coupe.*mise en plis|cut.*blow/.test(t))return {...a,service:'cut-blowdry',variant,hairLength};
 if(/mise en plis|blow.dry/.test(t))return {...a,service:'blowdry',variant,hairLength};
 if(/frange|fringe/.test(t))return {...a,service:'fringe'};
 if(/traitement capillaire|hair treatment/.test(t))return {...a,service:'hair-treatment'};
 if(/rasage.*barbe|head shave.*beard/.test(t))return {...a,service:'shave-beard'};
 if(/coupe.*barbe|cut.*beard/.test(t))return {...a,service:'cut-beard'};
 if(/barbe|beard/.test(t))return {...a,service:'beard'};
 if(/tondeuse|clipper/.test(t))return {...a,service:'clipper'};
 if(/couronne|crown/.test(t))return {...a,service:'crown'};
 if(/femme|women|woman/.test(t))return {...a,category:'women',...(/coupe|cut/.test(t)?{service:'women-cut',variant,hairLength}:{})};
 if(/homme|\bmen\b|\bman\b/.test(t))return {...a,category:'men',...(/coupe|cut/.test(t)&&staff!=='any'?{service:staff==='Jennifer'?'men-jenn':'men-mrc'}:{})};
 return {...a,intent:'unknown'};
}
export function respond(text,lang='fr'){return advise(interpret(text,lang));}
