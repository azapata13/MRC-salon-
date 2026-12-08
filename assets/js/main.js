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
          const services = (card.dataset.teamServices || '').split(/\\s+/);
          card.classList.toggle('is-highlighted', services.includes(service));
        });
        teamSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }

  // Simple full-photo carousel: six original images, alternating women and men.
  const cutGallery = document.querySelector('[data-cut-gallery]');
  const cutBand = cutGallery?.querySelector('[data-cut-band]');
  if (cutGallery && cutBand) {
    const images = [
      { src: 'assets/img/coupes/coupe-homme-01.webp?v=20261208-gallery2', alt: 'Coiffure homme, coupe mi-longue de profil', label: 'Homme' },
      { src: 'assets/img/coupes/coupe-femme-01.webp?v=20261208-gallery2', alt: 'Cheveux longs ondulés, vue de dos', label: 'Femme' },
      { src: 'assets/img/coupes/coupe-homme-02.webp?v=20261208-gallery2', alt: 'Coupe homme dégradée, vue de dos', label: 'Homme' },
      { src: 'assets/img/coupes/coupe-femme-02.webp?v=20261208-gallery2', alt: 'Cheveux longs avec mèches blondes, vue de dos', label: 'Femme' },
      { src: 'assets/img/coupes/coupe-homme-03.webp?v=20261208-gallery2', alt: 'Coupe homme courte avec volume sur le dessus', label: 'Homme' },
      { src: 'assets/img/coupes/coupe-femme-03.webp?v=20261208-gallery2', alt: 'Cheveux longs dégradés, vue de dos', label: 'Femme' }
    ];
    const slides = [...images, ...images];
    const tiles = [];
    const renderCutGallery = () => {
      const height = cutGallery.clientHeight;
      if (!height) return;
      tiles.forEach(({ tile, image }) => {
        const aspect = image.naturalWidth && image.naturalHeight ? image.naturalWidth / image.naturalHeight : 1;
        tile.style.width = Math.round(height * aspect) + 'px';
      });
    };
    slides.forEach((item, index) => {
      const tile = document.createElement('div');
      tile.className = 'cut-gallery-tile';
      if (index >= images.length) tile.setAttribute('aria-hidden', 'true');
      const image = document.createElement('img');
      image.src = item.src;
      image.alt = '';
      image.loading = 'eager';
      image.decoding = 'async';
      image.draggable = false;
      const label = document.createElement('span');
      label.className = 'cut-slide-tag';
      label.textContent = item.label;
      tile.append(image, label);
      cutBand.appendChild(tile);
      tiles.push({ tile, image });
    });
    if ('ResizeObserver' in window) {
      const observer = new ResizeObserver(renderCutGallery);
      observer.observe(cutGallery);
    } else {
      window.addEventListener('resize', renderCutGallery, { passive: true });
    }
    tiles.forEach(({ image }) => image.addEventListener('load', renderCutGallery, { once: true }));
    cutGallery.addEventListener('pointerenter', () => cutGallery.classList.add('is-hovered'));
    cutGallery.addEventListener('pointerleave', () => cutGallery.classList.remove('is-hovered'));
    renderCutGallery();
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