const $=id=>document.getElementById(id);
const call=async(path,data)=>{const r=await fetch(path,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const x=await r.json();if(!r.ok)throw Error(x.error||'ERROR');return x;};
const session=call('/api/session',{website:$('website').value});
function render(data){
 const root=$('result');root.replaceChildren();
 const add=(tag,text,target=root)=>{const x=document.createElement(tag);x.textContent=text;target.append(x);return x;};
 if(data.status==='handoff'){add('p',$('lang').value==='fr'?'Veuillez contacter le salon pour poursuivre.':'Please call the salon to continue.');const a=add('a',$('lang').value==='fr'?'Appeler le salon':'Call the salon');a.href='tel:+14504422323';return;}
 if(data.message)add('p',data.message);
 if(data.question)add('p',data.question);
 if(data.staff)add('p',data.staff.join(', '));
 for(const c of data.cards||[]){const a=add('article','');add('h2',c.label,a);add('p',c.staff.join(' · '),a);for(const v of c.variants)add('p',v.label+' · '+v.price+' CAD · '+v.minutes+' min',a);add('small',c.tax==='included'?'Taxes incluses / tax included':'Taxes à confirmer / tax to confirm',a);add('p','Démo : '+c.link,a);}
 if(data.contact){add('p','450 442-2323');add('p',data.contact.instruction[$('lang').value]);}
 if(data.categories)add('p',$('lang').value==='fr'?'Homme · Femme · Enfant · Techniques':'Men · Women · Children · Technical services');
}
$('lang').onchange=()=>{const fr=$('lang').value==='fr';document.documentElement.lang=$('lang').value;$('note').textContent=fr?'Simulation locale : ne saisissez pas de renseignements personnels. Aucune réservation réelle.':'Local simulation: do not enter personal information. No real booking.';$('label').textContent=fr?'Votre question':'Your question';$('message').placeholder=fr?'Ex. Coupe et mise en plis':'E.g. cut and blow-dry';$('submit').textContent=fr?'Envoyer':'Send';};
$('form').onsubmit=async e=>{e.preventDefault();$('submit').disabled=true;try{const s=await session;if(s.status==='handoff'){render(s);return;}render(await call('/api/advice',{lang:$('lang').value,message:$('message').value}));}catch{$('result').textContent=$('lang').value==='fr'?'Demande non traitée. Veuillez réessayer sans renseigner de données personnelles.':'Request not processed. Please retry without personal information.';}finally{$('message').value='';$('submit').disabled=false;}};

let draftNonce=null;
const bookingOut=(text)=>{$('booking-summary').textContent=text;};
const fallback=()=>bookingOut('Impossible de poursuivre. Appelez le salon / Please call the salon.');
$('test-booking').oninput=()=>{draftNonce=null;$('confirm').disabled=true;bookingOut('');};
$('test-booking').onsubmit=async e=>{
 e.preventDefault();draftNonce=null;$('confirm').disabled=true;$('prepare').disabled=true;
 try{
  const s=await session;if(s.status==='handoff'){fallback();return;}
  const q={service:'men-mrc',variant:'standard',staff:$('test-staff').value};
  const a=await call('/api/availability',q);if(a.status==='handoff'||!a.slots?.length){bookingOut('Aucun créneau fictif disponible. / No mock availability.');return;}
  const slot=a.slots[0];
  const p=await call('/api/prepare',{...q,slotId:slot.id,start:slot.start,version:slot.version,client:{name:$('test-name').value,phone:$('test-phone').value,consent:$('client-consent').checked}});
  if(p.status!=='prepared'){fallback();return;}
  draftNonce=p.nonce;bookingOut('Démo seulement / Mock only : Coupe homme · '+p.staff+' · '+p.start+' · '+p.price+' CAD · '+p.minutes+' min. Confirmez uniquement si le résumé est exact.');
  $('confirm').disabled=false;
 }catch{fallback();}finally{$('prepare').disabled=false;}
};
$('confirm').onclick=async()=>{
 const nonce=draftNonce;if(!nonce)return;draftNonce=null;$('confirm').disabled=true;
 try{
  const r=await call('/api/confirm',{nonce,consent:true});
  if(r.status==='accepted'){bookingOut('Simulation confirmée. Aucun SMS réel envoyé. / Mock confirmed. No real SMS sent.');}
  else if(r.status==='unknown-do-not-retry'){bookingOut('État incertain. Ne pas refaire la réservation; appelez le salon. / Uncertain result. Call the salon instead of retrying.');}
  else fallback();
 }catch{fallback();}
};
