(() => {
  const configureGeneralBooking = () => {
    const button = document.querySelector("[data-general-square-booking]");
    const url = window.MRCSALON_CONFIG?.squareBookingUrl;
    if (!button || !url || url === "#" || !/^https:\/\//i.test(url)) return;
    const link = document.createElement("a");
    link.className = button.className;
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener";
    link.innerHTML = button.innerHTML;
    button.replaceWith(link);
    const note = document.getElementById("generalBookingNote");
    if (note) note.hidden = true;
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", configureGeneralBooking, { once: true });
  } else {
    configureGeneralBooking();
  }

  const mount = document.querySelector("[data-profile-booking]");
  const categoryNavMount = document.querySelector("[data-profile-category-nav]");
  if (!mount) return;

  const profile = mount.dataset.profileBooking;
  const staff = {
    jennifer: { categories: ["hommes", "femmes", "enfants"] },
    conchetta: { categories: ["femmes", "enfants"] },
    lola: { categories: ["hommes", "femmes", "enfants"] },
    emilie: { categories: ["hommes", "enfants"] },
    maryse: { categories: ["hommes", "femmes", "enfants"] }
  }[profile];
  if (!staff) return;

  const catalog = {
    hommes: {
      label: "Hommes",
      services: [
        ["homme-coupe", "Coupe", "40 $", "30 min"],
        ["homme-barbe", "Barbe", "30 $", "30 min"],
        ["homme-coupe-barbe", "Coupe + barbe", "55 $", "1 h"],
        ["homme-rasage-tete-barbe", "Rasage de tête + barbe", "40 $", "30 min"]
      ]
    },
    femmes: {
      label: "Femmes",
      services: [
        ["femme-coupe", "Coupe", "50 $", "45 min"],
        ["femme-coupe-mise-en-plis", "Coupe + mise en plis", "65 $", "1 h"],
        ["femme-cheveux-longs-epais", "Coupe cheveux longs et épais + mise en plis", "80 $", "1 h 15"],
        ["femme-mise-en-plis", "Mise en plis", "À partir de 35 $", "30 min"]
      ]
    },
    enfants: {
      label: "Enfants",
      services: [
        ["enfant-coupe", "Enfant", "35 $", "30 min", "10 ans et moins"]
      ]
    }
  };
  if (profile === "jennifer") {
    catalog.femmes.services.push(["femme-extensions", "Extensions capillaires", "Bientôt disponible", "", "Le service d’extensions capillaires arrive bientôt."]);
  }

  const links = window.MRCSALON_CONFIG?.squareServiceUrls || {};
  const categories = staff.categories;
  const nav = document.createElement("nav");
  nav.className = "profile-category-nav";
  nav.setAttribute("aria-label", "Choisir une catégorie de services");
  nav.innerHTML = categories.map((key, index) =>
    '<button type="button" class="profile-category-button' + (index === 0 ? ' is-active' : '') + '" data-profile-category="' + key + '" aria-pressed="' + (index === 0) + '">' + catalog[key].label + '</button>'
  ).join("");

  const sections = document.createElement("div");
  sections.className = "profile-service-categories";
  sections.innerHTML = categories.map((key, index) => {
    const category = catalog[key];
    const cards = category.services.map(([id, name, price, duration, note]) => {
      const href = links[id];
      const action = href
        ? '<a class="profile-service-action" href="' + href + '" target="_blank" rel="noopener">Réserver ce service <span aria-hidden="true">→</span></a>'
        : '<button class="profile-service-action" type="button" disabled title="Lien Square à ajouter">Réserver ce service <span aria-hidden="true">→</span></button>';
      return '<article class="profile-service-card' + (id === "femme-extensions" ? ' is-coming-soon' : '') + '"><span class="profile-service-card-category">' + category.label + '</span><h3>' + name + '</h3>' + (note ? '<p class="profile-service-card-note">' + note + '</p>' : '') + (duration ? '<div class="profile-service-card-meta"><strong>' + price + '</strong><span>' + duration + '</span></div>' : '<div class="profile-service-card-meta"><strong>' + price + '</strong></div>') + (id === "femme-extensions" ? '<span class="profile-service-coming-label">À venir</span>' : action) + '</article>';
    }).join("");
    return '<section class="profile-service-group' + (index === 0 ? ' is-active' : '') + '" data-profile-service-group="' + key + '" aria-label="Services pour ' + category.label.toLowerCase() + '">' + cards + '</section>';
  }).join("");

  const heading = document.createElement("div");
  heading.className = "profile-booking-heading";
  heading.innerHTML = '<h3 class="profile-booking-title">Services</h3><p class="profile-booking-tax-note">Taxes incluses dans les prix affichés.</p>';
  mount.append(heading, sections);
  (categoryNavMount || mount).appendChild(nav);

  nav.addEventListener("click", event => {
    const button = event.target.closest("[data-profile-category]");
    if (!button) return;
    const key = button.dataset.profileCategory;
    nav.querySelectorAll("[data-profile-category]").forEach(item => {
      const active = item === button;
      item.classList.toggle("is-active", active);
      item.setAttribute("aria-pressed", String(active));
    });
    sections.querySelectorAll("[data-profile-service-group]").forEach(group => {
      group.classList.toggle("is-active", group.dataset.profileServiceGroup === key);
    });
  });
})();