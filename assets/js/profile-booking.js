(() => {
  const links = window.MRCSALON_CONFIG?.squareServiceUrls || {};
  const generalUrl = window.MRCSALON_CONFIG?.squareBookingUrl;
  const generalButton = document.querySelector("[data-general-square-booking]");
  if (generalButton && generalUrl && generalUrl !== "#" && /^https:\/\//i.test(generalUrl)) {
    const a = document.createElement("a");
    a.className = generalButton.className;
    a.href = generalUrl;
    a.target = "_blank";
    a.rel = "noopener";
    a.innerHTML = generalButton.innerHTML;
    generalButton.replaceWith(a);
    const note = document.getElementById("generalBookingNote");
    if (note) note.hidden = true;
  }

  document.querySelectorAll("[data-square-service]").forEach(button => {
    const url = links[button.dataset.squareService];
    if (!url || !/^https:\/\//i.test(url)) return;
    const a = document.createElement("a");
    a.className = button.className;
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener";
    a.innerHTML = button.innerHTML;
    button.replaceWith(a);
  });

  document.querySelectorAll("[data-profile-category]").forEach(button => {
    button.addEventListener("click", () => {
      const key = button.dataset.profileCategory;
      const nav = button.closest(".profile-category-nav");
      const services = document.querySelector(".profile-service-categories");
      nav?.querySelectorAll("[data-profile-category]").forEach(item => {
        const active = item === button;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-pressed", String(active));
      });
      services?.querySelectorAll("[data-profile-service-group]").forEach(group => {
        group.classList.toggle("is-active", group.dataset.profileServiceGroup === key);
      });
    });
  });
})();