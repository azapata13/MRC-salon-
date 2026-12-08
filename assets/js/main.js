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