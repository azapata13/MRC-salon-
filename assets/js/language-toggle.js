(() => {
  const pairs = {
    "Notre équipe":"Our team","Avis":"Reviews","Adresse":"Location","Contact":"Contact",
    "Prendre rendez-vous":"Book an appointment","Depuis 1991":"Since 1991",
    "Choisissez votre univers":"Choose your service","Hommes":"Men","Femmes":"Women","Enfants":"Children",
    "Notre histoire":"Our story","Nos réalisations":"Our work",
    "Des coupes, des styles, une même attention.":"Cuts and styles, with the same care.",
    "Hommes et femmes, en alternance.":"Men and women, alternating.",
    "À propos":"About","Services":"Services",
    "Jennifer reprend le flambeau de Maryse Racine Coiffure. L’histoire du salon se poursuit avec la même équipe et un nouvel élan sous le nom MRC Salon.":"Jennifer is carrying on the legacy of Maryse Racine Coiffure. The salon’s story continues with the same team and a fresh start as MRC Salon.",
    "Conchetta fait partie de l’équipe de MRC Salon. Appelez le salon pour connaître ses disponibilités et choisir le service qui vous convient.":"Conchetta is part of the MRC Salon team. Contact the salon to ask about her availability and choose the service that suits you.",
    "Lola fait partie de l’équipe de MRC Salon. Appelez le salon pour connaître ses disponibilités et choisir le service qui vous convient.":"Lola is part of the MRC Salon team. Contact the salon to ask about her availability and choose the service that suits you.",
    "Émilie fait partie de l’équipe de MRC Salon. Appelez le salon pour connaître ses disponibilités et choisir le service qui vous convient.":"Émilie is part of the MRC Salon team. Contact the salon to ask about her availability and choose the service that suits you.",
    "Maryse a fondé son salon de coiffure à Longueuil en 1991. Son accueil et le lien qu’elle a bâti avec sa clientèle font partie de l’histoire qui se poursuit aujourd’hui chez MRC Salon.":"Maryse founded her Longueuil salon in 1991. Her warm welcome and the relationships she built with clients remain part of the story that continues today at MRC Salon.",
    "← Retour à l’équipe":"← Back to the team",
    "Nous trouver":"Find us",
    "Au cœur du Vieux-Longueuil.":"In the heart of Old Longueuil.",
    "MRC Salon est situé directement sur la rue Saint-Charles Ouest, dans un secteur facile d’accès à pied ou en voiture.":"MRC Salon is located on Saint-Charles Ouest Street, in an area that is easy to reach on foot or by car.",
    "Stationnement : rue St-Alexandre (gratuit) · rue St-Charles Ouest, entre Grant et Charlotte (payant).":"Parking: St-Alexandre Street (free) · St-Charles Ouest Street, between Grant and Charlotte (paid).",
    "Sur la rue Saint-Charles, au cœur du Vieux-Longueuil.":"On Saint-Charles Street, in the heart of Old Longueuil.",
    "Ouvrir dans Google Maps":"Open in Google Maps",
    "Service":"Service","Choisir un service":"Choose a service","Coiffeuse":"Stylist",
    "Coupe homme":"Men’s haircut","Coupe femme":"Women’s haircut","Coupe enfant":"Children’s haircut",
    "Coloration / mèches":"Color / highlights","Autre service / question":"Other service / question",
    "Téléphone *":"Phone *","Courriel *":"Email *"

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