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
    "Téléphone *":"Phone *","Courriel *":"Email *",
    "Taxes incluses dans les prix affichés.":"Taxes are included in the displayed prices.",
    "Vous avez une question? Choisissez d’abord un service et ouvrez sa réservation. Dans la fenêtre Square, utilisez « Envoyer un message » pour écrire directement à Jenny avant de confirmer votre rendez-vous.":"Have a question? Choose a service and open its booking page. In Square, select “Send a message” to contact Jenny directly before confirming your appointment.",
    "Coupe":"Haircut","Barbe":"Beard trim","Coupe + barbe":"Haircut + beard",
    "Rasage de tête + barbe":"Head shave + beard","Coupe + mise en plis":"Cut + blow-dry",
    "Coupe cheveux longs et épais + mise en plis":"Cut for long, thick hair + blow-dry",
    "Mise en plis":"Blow-dry","Enfant":"Child haircut","Réserver ce service":"Book this service",
    "Extensions capillaires":"Hair extensions","Bientôt disponible":"Coming soon",
    "Réserver avec la première disponibilité":"Book the first available time",
    "Au cœur du Vieux-Longueuil.":"In the heart of Old Longueuil.",
    "La confiance bâtie au fil des années.":"Trust built over the years.",
    "Avis Google":"Google reviews",
    "Les avis Google de Maryse Racine Coiffure seront intégrés ici à la fiche Google Business de MRC Salon.":"Google reviews for Maryse Racine Coiffure will appear here from the MRC Salon Business Profile."
  };
  function translatedText(original, lang) {
    if (lang !== "en") return original;
    const match = original.match(/^(\s*)([\s\S]*?)(\s*)$/);
    if (!match) return original;
    const key = match[2];
    return match[1] + (pairs[key] || key) + match[3];
  }
  function apply(lang) {
    document.documentElement.lang = lang;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const parent = node.parentElement;
      if (!parent || parent.closest("script,style,noscript")) continue;
      if (!Object.prototype.hasOwnProperty.call(node, "__mrcFrench")) node.__mrcFrench = node.nodeValue;
      node.nodeValue = translatedText(node.__mrcFrench, lang);
    }
    document.querySelectorAll("[data-language-toggle]").forEach(button => {
      button.textContent = lang === "en" ? "FR" : "EN";
      button.setAttribute("aria-label", lang === "en" ? "Passer en français" : "Switch to English");
    });
    try { localStorage.setItem("mrcsalonLanguage", lang); } catch (_) {}
  }
  function init() {
    let saved = "fr";
    try { saved = localStorage.getItem("mrcsalonLanguage") === "en" ? "en" : "fr"; } catch (_) {}
    apply(saved);
    document.querySelectorAll("[data-language-toggle]").forEach(button => {
      button.addEventListener("click", () => apply(document.documentElement.lang === "fr" ? "en" : "fr"));
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();