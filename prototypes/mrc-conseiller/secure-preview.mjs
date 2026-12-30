const $=id=>document.getElementById(id);
const call=async(path,data)=>{const r=await fetch(path,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const x=await r.json();if(!r.ok)throw Error(x.error||'ERROR');return x;};
const session=call('/api/session',{});
function render(data){
 const root=$('result');root.replaceChildren();
 const add=(tag,text,target=root)=>{const x=document.createElement(tag);x.textContent=text;target.append(x);return x;};
 if(data.message)add('p',data.message);
 if(data.question)add('p',data.question);
 if(data.staff)add('p',data.staff.join(', '));
 for(const c of data.cards||[]){const a=add('article','');add('h2',c.label,a);add('p',c.staff.join(' · '),a);for(const v of c.variants)add('p',v.label+' · '+v.price+' CAD · '+v.minutes+' min',a);add('small',c.tax==='included'?'Taxes incluses / tax included':'Taxes à confirmer / tax to confirm',a);add('p','Démo : '+c.link,a);}
 if(data.contact){add('p','450 442-2323');add('p',data.contact.instruction[$('lang').value]);}
 if(data.categories)add('p',$('lang').value==='fr'?'Homme · Femme · Enfant · Techniques':'Men · Women · Children · Technical services');
}
$('lang').onchange=()=>{const fr=$('lang').value==='fr';document.documentElement.lang=$('lang').value;$('note').textContent=fr?'Simulation locale : ne saisissez pas de renseignements personnels. Aucune réservation réelle.':'Local simulation: do not enter personal information. No real booking.';$('label').textContent=fr?'Votre question':'Your question';$('message').placeholder=fr?'Ex. Coupe et mise en plis':'E.g. cut and blow-dry';$('submit').textContent=fr?'Envoyer':'Send';};
$('form').onsubmit=async e=>{e.preventDefault();$('submit').disabled=true;try{await session;render(await call('/api/advice',{lang:$('lang').value,message:$('message').value}));}catch{$('result').textContent=$('lang').value==='fr'?'Demande non traitée. Veuillez réessayer sans renseigner de données personnelles.':'Request not processed. Please retry without personal information.';}finally{$('message').value='';$('submit').disabled=false;}};
