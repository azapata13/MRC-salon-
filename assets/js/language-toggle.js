(() => {
  const pairs = {
    "Notre équipe":"Our team","Avis":"Reviews","Adresse":"Location","Contact":"Contact",
    "Prendre rendez-vous":"Book an appointment","Depuis 1991":"Since 1991",
    "Choisissez votre univers":"Choose your service","Hommes":"Men","Femmes":"Women","Enfants":"Children",
    "Notre histoire":"Our story","Nos réalisations":"Our work",
    "Des coupes, des styles, une même attention.":"Cuts and styles, with the same care.",
    "Hommes et femmes, en alternance.":"Men and women, alternating.",
    "À propos":"About","Services":"Services",
    "Taxes incluses dans les prix affichés.":"Taxes are included in the displayed prices.",
    "Vous avez une question? Choisissez d’abord un service et ouvrez sa réservation. Dans la fenêtre Square, utilisez « Envoyer un message » pour écrire directement à Jenny avant de confirmer votre rendez-vous.":"Have a question? Choose a service and open its booking page. In Square, select “Send a message” to contact Jenny directly before confirming your appointment.",
    "Coupe":"Haircut","Barbe":"Beard trim","Coupe + barbe":"Haircut + beard",
    "Rasage de tête + barbe":"Head shave + beard","Coupe + mise en plis":"Cut + blow-dry",
    "Coupe cheveux longs et épais + mise en plis":"Cut for long, thick hair + blow-dry",
    "Mise en plis":"Blow-dry","Enfant":"Child haircut","Réserver ce service":"Book this service",
    "Extensions capillaires":"Hair extensions","Bientôt disponible":"Coming soon",
    "Réserver avec la première disponibilité":"Book the first available time"
  };
  const reverse = Object.fromEntries(Object.entries(pairs).map(([fr,en])=>[en,fr]));
  function apply(lang) {
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-i18n]").forEach(el => {
      const fr = el.getAttribute("data-i18n");
      el.textContent = lang === "en" ? (pairs[fr] || fr) : fr;
    });
    const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
    while(walker.nextNode()){
      const n=walker.currentNode;
      if(!n.__mrcOriginal) n.__mrcOriginal=n.nodeValue;
      const original=n.__mrcOriginal, key=original.trim();
      const translated=lang==="en"?(pairs[key]||key):(reverse[key]||key);
      if(translated!==key) n.nodeValue=original.replace(key,translated);
    }
    document.querySelectorAll("[data-language-toggle]").forEach(b=>{
      b.textContent=lang==="en"?"FR":"EN";
      b.setAttribute("aria-label",lang==="en"?"Passer en français":"Switch to English");
    });
    localStorage.setItem("mrcsalonLanguage",lang);
  }
  const init=()=>{
    apply(localStorage.getItem("mrcsalonLanguage")==="en"?"en":"fr");
    document.querySelectorAll("[data-language-toggle]").forEach(b=>b.addEventListener("click",()=>apply(document.documentElement.lang==="fr"?"en":"fr")));
  };
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();