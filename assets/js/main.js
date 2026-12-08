(() => {
  const header = document.querySelector('.site-header');
  const menuBtn = document.querySelector('.menu-btn');
  const nav = document.querySelector('.nav-links');
  const hero = document.querySelector('.hero');
  const blur = document.querySelector('[data-blur-reveal]');

  const updateHeader = () => header?.classList.toggle('scrolled', window.scrollY > 30);
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });

  menuBtn?.addEventListener('click', () => {
    nav?.classList.toggle('open');
    document.body.classList.toggle('menu-open');
  });
  nav?.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    nav.classList.remove('open');
    document.body.classList.remove('menu-open');
  }));

  if (blur) {
    const text = blur.textContent.trim();
    blur.setAttribute('aria-label', text);
    blur.innerHTML = '';
    let i = 0;
    text.split(' ').forEach((word, wi, words) => {
      const w = document.createElement('span');
      w.className = 'blur-word';
      [...word].forEach(ch => {
        const s = document.createElement('span');
        s.className = 'blur-char';
        s.textContent = ch;
        s.style.setProperty('--i', i++);
        w.appendChild(s);
      });
      blur.appendChild(w);
      if (wi < words.length - 1) {
        const sp = document.createElement('span');
        sp.className = 'blur-space';
        sp.innerHTML = '&nbsp;';
        sp.style.setProperty('--i', i++);
        blur.appendChild(sp);
      }
    });
  }

  requestAnimationFrame(() => hero?.classList.add('hero-intro-live'));
  const revealMotion = () => setTimeout(() => hero?.classList.add('hero-webgl-live'), 3000);
  if (document.readyState === 'complete') revealMotion();
  else window.addEventListener('load', revealMotion, { once: true });

  const map = document.getElementById('mapChoice');
  const openMap = () => {
    map?.classList.add('show');
    document.body.classList.add('modal-open');
  };
  const closeMap = () => {
    map?.classList.remove('show');
    document.body.classList.remove('modal-open');
  };
  document.querySelectorAll('[data-map-open]').forEach(b => b.addEventListener('click', openMap));
  document.querySelectorAll('[data-map-close]').forEach(b => b.addEventListener('click', closeMap));
  map?.addEventListener('click', e => { if (e.target === map) closeMap(); });
  window.addEventListener('keydown', e => { if (e.key === 'Escape') closeMap(); });

  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    });
  }, { threshold: .12 });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));



  // Team card carousel controls and service-based spotlight from the hero.
  const teamCarousel = document.querySelector('[data-team-carousel]');
  const teamTrack = teamCarousel?.querySelector('[data-team-track]');
  const teamSection = document.getElementById('equipe');
  if (teamCarousel && teamTrack) {
    const prev = teamSection.querySelector('[data-team-prev]');
    const next = teamSection.querySelector('[data-team-next]');
    const cards = [...teamTrack.querySelectorAll('[data-team-services]')];
    const updateTeamControls = () => {
      const maxScroll = teamTrack.scrollWidth - teamTrack.clientWidth;
      if (prev) prev.disabled = teamTrack.scrollLeft <= 2;
      if (next) next.disabled = teamTrack.scrollLeft >= maxScroll - 2;
    };
    const scrollTeam = direction => {
      const card = teamTrack.querySelector('.team-carousel-card');
      const style = getComputedStyle(teamTrack);
      const gap = parseFloat(style.columnGap || style.gap) || 0;
      const amount = card ? card.getBoundingClientRect().width + gap : teamTrack.clientWidth * .8;
      teamTrack.scrollBy({ left: direction * amount, behavior: 'smooth' });
    };
    prev?.addEventListener('click', () => scrollTeam(-1));
    next?.addEventListener('click', () => scrollTeam(1));
    teamTrack.addEventListener('scroll', updateTeamControls, { passive: true });
    window.addEventListener('resize', updateTeamControls, { passive: true });
    updateTeamControls();

    document.querySelectorAll('[data-team-focus]').forEach(link => {
      link.addEventListener('click', event => {
        event.preventDefault();
        const service = link.dataset.teamFocus;
        teamSection.classList.add('has-service-focus');
        teamSection.dataset.activeService = service;
        cards.forEach(card => {
          const services = (card.dataset.teamServices || '').split(/\s+/);
          card.classList.toggle('is-highlighted', services.includes(service));
        });
        teamSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }

  // Full-width, drag-free Apple-style photo carousel.
  const cutGallery = document.querySelector('[data-cut-gallery]');
  const cutTrack = cutGallery?.querySelector('[data-cut-track]');
  if (cutGallery && cutTrack) {
    const images = [
      { src: 'assets/img/coupes/coupe-homme-01.webp?v=20261208-gallery3', alt: 'Coiffure homme, coupe mi-longue de profil', label: 'Homme' },
      { src: 'assets/img/coupes/coupe-femme-01.webp?v=20261208-gallery3', alt: 'Cheveux longs ondulés, vue de dos', label: 'Femme' },
      { src: 'assets/img/coupes/coupe-homme-02.webp?v=20261208-gallery3', alt: 'Coupe homme dégradée, vue de dos', label: 'Homme' },
      { src: 'assets/img/coupes/coupe-femme-02.webp?v=20261208-gallery3', alt: 'Cheveux longs avec mèches blondes, vue de dos', label: 'Femme' },
      { src: 'assets/img/coupes/coupe-homme-03.webp?v=20261208-gallery3', alt: 'Coupe homme courte avec volume sur le dessus', label: 'Homme' },
      { src: 'assets/img/coupes/coupe-femme-03.webp?v=20261208-gallery3', alt: 'Cheveux longs dégradés, vue de dos', label: 'Femme' }
    ];
    const addCard = (item, duplicate = false) => {
      const card = document.createElement('article');
      card.className = 'cut-gallery-card';
      if (duplicate) card.setAttribute('aria-hidden', 'true');
      const image = document.createElement('img');
      image.src = item.src;
      image.alt = duplicate ? '' : item.alt;
      image.loading = 'lazy';
      image.decoding = 'async';
      image.draggable = false;
      const label = document.createElement('span');
      label.className = 'cut-gallery-label';
      label.textContent = item.label;
      card.append(image, label);
      cutTrack.appendChild(card);
    };
    images.forEach(item => addCard(item));
    images.forEach(item => addCard(item, true));

    const step = direction => {
      const card = cutTrack.querySelector('.cut-gallery-card');
      if (!card) return;
      const gap = parseFloat(getComputedStyle(cutTrack).columnGap) || 20;
      if (direction < 0 && cutTrack.scrollLeft < card.getBoundingClientRect().width + gap) {
        cutTrack.scrollLeft += cutTrack.scrollWidth / 2;
      }
      cutTrack.scrollBy({ left: direction * (card.getBoundingClientRect().width + gap), behavior: 'smooth' });
    };
    cutGallery.querySelector('[data-cut-prev]')?.addEventListener('click', () => step(-1));
    cutGallery.querySelector('[data-cut-next]')?.addEventListener('click', () => step(1));

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reducedMotion) {
      let previous = performance.now();
      const animate = now => {
        const elapsed = Math.min(now - previous, 40);
        previous = now;
        if (cutGallery.getBoundingClientRect().bottom > 0 && cutGallery.getBoundingClientRect().top < innerHeight) {
          const speed = cutGallery.matches(':hover') ? 5 : 17;
          cutTrack.scrollLeft += speed * elapsed / 1000;
          const loopWidth = cutTrack.scrollWidth / 2;
          if (loopWidth > 0 && cutTrack.scrollLeft >= loopWidth) cutTrack.scrollLeft -= loopWidth;
        }
        requestAnimationFrame(animate);
      };
      requestAnimationFrame(animate);
    }
  }

  const banner = document.getElementById('cookieBanner');
  const modal = document.getElementById('cookieModal');
  const analytics = document.getElementById('analyticsConsent');
  if (!localStorage.getItem('mrcsalonConsent')) {
    setTimeout(() => banner?.classList.add('show'), 650);
  }
  const saveConsent = analyticsValue => {
    localStorage.setItem('mrcsalonConsent', JSON.stringify({
      essential: true,
      analytics: !!analyticsValue,
      ts: Date.now()
    }));
    banner?.classList.remove('show');
    modal?.classList.remove('show');
  };
  document.querySelector('[data-cookie-accept]')?.addEventListener('click', () => saveConsent(true));
  document.querySelector('[data-cookie-reject]')?.addEventListener('click', () => saveConsent(false));
  document.querySelector('[data-cookie-customize]')?.addEventListener('click', () => modal?.classList.add('show'));
  document.querySelector('[data-cookie-save]')?.addEventListener('click', () => saveConsent(analytics?.checked));
  document.querySelectorAll('[data-cookie-manage]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    modal?.classList.add('show');
  }));
  modal?.addEventListener('click', e => {
    if (e.target === modal) modal.classList.remove('show');
  });
})();