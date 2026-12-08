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



  // TiltedGridHero-inspired cylindrical image carousel (vanilla JS port).
  const cutGallery = document.querySelector('[data-cut-gallery]');
  const cutBand = cutGallery?.querySelector('[data-cut-band]');
  if (cutGallery && cutBand) {
    const images = [
      { src: 'assets/img/coupes/coupe-homme-01.webp', alt: 'Coupe homme mi-longue, vue de profil', label: 'Homme' },
      { src: 'assets/img/coupes/coupe-femme-01.webp', alt: 'Cheveux longs avec ondulations blondes, vue de dos', label: 'Femme' },
      { src: 'assets/img/coupes/coupe-homme-02.webp', alt: 'Coupe homme dégradée, vue de dos', label: 'Homme' },
      { src: 'assets/img/coupes/coupe-femme-02.webp', alt: 'Cheveux longs ondulés, vue de dos', label: 'Femme' },
      { src: 'assets/img/coupes/coupe-homme-03.webp', alt: 'Coupe homme courte avec volume sur le dessus, vue de profil', label: 'Homme' },
      { src: 'assets/img/coupes/coupe-femme-03.webp', alt: 'Cheveux longs dégradés, vue de dos', label: 'Femme' }
    ];
    const SLICES = 16, CAMERA = 1.6, MAX_WIDTH = 55;
    const tileHeight = 64, aspect = 0.92, gap = 6, axis = 56, bend = 80 * Math.PI / 180, speed = 4;
    const orbitName = 'cut-gallery-orbit';
    const styleNode = document.createElement('style');
    document.head.appendChild(styleNode);
    const arc = rad => (CAMERA - 1 + Math.cos(rad)) / (2 * CAMERA * Math.sin(rad));
    const deg = rad => rad * 180 / Math.PI;
    const round = n => Number(n.toFixed(4));
    const turn = (radius, angle) => 'translateZ(' + radius + 'px) rotateY(' + angle + 'deg) translateZ(-' + radius + 'px)';
    const makeTile = (image, first, columns, duration, unit, radius, h, width, sweep, limit, t, startOffset) => {
      const tile = document.createElement('div');
      tile.className = 'cut-gallery-tile';
      tile.style.left = (width / 2 - (aspect * h) / 2) + 'px';
      tile.style.top = (axis / 100 * cutGallery.clientHeight - h / 2) + 'px';
      tile.style.width = (aspect * h) + 'px';
      tile.style.height = h + 'px';
      tile.style.animation = orbitName + ' ' + duration + 's linear ' + (-t * speed) + 's infinite';
      const share = aspect / SLICES;
      for (let k = 0; k < SLICES; k++) {
        const slice = document.createElement('div');
        slice.className = 'cut-gallery-slice';
        slice.style.left = (((aspect - share) / 2) * h) + 'px';
        slice.style.width = ((share * h) + (k === SLICES - 1 ? 0 : 1)) + 'px';
        slice.style.height = h + 'px';
        slice.style.transform = turn(radius, (aspect / 2 - (k + 0.5) * share) * unit);
        const img = document.createElement('img');
        img.src = image.src;
        img.alt = '';
        img.draggable = false;
        img.style.left = (-k * share * h) + 'px';
        img.style.width = (aspect * h) + 'px';
        img.style.height = h + 'px';
        slice.appendChild(img);
        tile.appendChild(slice);
      }
      const tag = document.createElement('span');
      tag.className = 'cut-slide-tag';
      tag.textContent = image.label;
      tile.appendChild(tag);
      tile.addEventListener('animationiteration', event => {
        const lap = Math.round(event.elapsedTime / duration);
        const next = images[(lap * columns + first + startOffset) % images.length];
        tile.querySelectorAll('img').forEach(img => { img.src = next.src; });
        tag.textContent = next.label;
      });
      return tile;
    };
    const renderCutGallery = () => {
      const width = cutGallery.clientWidth, height = cutGallery.clientHeight;
      if (!(width > 0 && height > 0)) return;
      const h = Math.min((tileHeight / 100) * height, ((MAX_WIDTH / 100) * width) / aspect);
      const radius = width * arc(bend);
      if (!(h > 0 && radius > 0)) return;
      const unit = deg(h / radius);
      const pitch = (aspect + gap / 100) * unit;
      const limit = deg(bend) + (aspect * unit) / 2;
      const columns = Math.min(60, Math.max(2, Math.ceil((2 * limit) / pitch)));
      const sweep = round((columns * pitch) / 2);
      const visibleLimit = Math.min(sweep, limit);
      const hide = round(((sweep - visibleLimit) / (2 * sweep || 1)) * 100);
      const duration = columns * speed;
      const startOffset = columns % 2 === 0 ? 1 : 0;
      cutBand.style.perspective = (radius * CAMERA) + 'px';
      cutBand.style.perspectiveOrigin = '50% ' + axis + '%';
      const keyframes = '@keyframes ' + orbitName + '{from{transform:' + turn(radius, -sweep) + '}to{transform:' + turn(radius, sweep) + '}0%,' + hide + '%,' + (100 - hide) + '%,100%{visibility:hidden}' + (hide + 0.001) + '%,' + (100 - hide - 0.001) + '%{visibility:visible}}';
      styleNode.textContent = keyframes;
      cutBand.replaceChildren();
      for (let t = 0; t < columns; t++) {
        const first = columns - 1 - t;
        cutBand.appendChild(makeTile(images[(first + startOffset) % images.length], first, columns, duration, unit, radius, h, width, sweep, visibleLimit, t, startOffset));
      }
      cutBand.style.opacity = '1';
    };
    const pauseButton = cutGallery.parentElement.querySelector('[data-cut-pause]');
    pauseButton?.addEventListener('click', () => {
      const paused = cutGallery.classList.toggle('is-paused');
      pauseButton.setAttribute('aria-pressed', String(paused));
      pauseButton.textContent = paused ? 'Reprendre le défilement' : 'Mettre en pause';
    });
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) cutGallery.classList.add('is-paused');
    if ('ResizeObserver' in window) {
      const observer = new ResizeObserver(renderCutGallery);
      observer.observe(cutGallery);
    } else {
      window.addEventListener('resize', renderCutGallery, { passive: true });
    }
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