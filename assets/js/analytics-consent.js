/* MRC Salon analytics v20261230: opt-in only; independent of booking. */
(() => {
  'use strict';
  const ID = 'G-B8TY4GWW7P';
  const KEY = 'mrcAnalyticsConsentV2';
  const MAX_AGE = 180 * 86400000;
  const base = 'https://mrcsalon.ca';
  const routes = new Set(['/', '/equipe/jennifer', '/equipe/concetta', '/equipe/emilie', '/equipe/lola', '/equipe/maryse', '/confidentialite.html','/temoins.html','/conditions.html']);
  const path = window.location.pathname.replace(/\/index\.html$/, '').replace(/^\/index\.html$/, '/').replace(/\/$/, '') || '/';
  const pagePath = routes.has(path) ? path : null;
  let loaded = false;
  const validState = () => {
    try {
      const value = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (value && value.version === 2 && typeof value.analytics === 'boolean' && Number.isFinite(value.ts) && Date.now() >= value.ts && Date.now() - value.ts < MAX_AGE) return value;
    } catch (_) {}
    return null;
  };
  const eligible = () => window.location.protocol === 'https:' && ['mrcsalon.ca','www.mrcsalon.ca'].includes(window.location.hostname) && !!pagePath && !window.location.search;
  let state = validState();
  let ui, lastFocused;
  const text = {
    fr: { title:'Vos préférences', description:'Avec votre accord, Google Analytics mesure les visites et les clics de réservation ou d’appel. Refuser ne change rien à vos réservations; modifiez votre choix à tout moment.', reject:'Refuser', accept:'Accepter', manage:'Gérer les témoins', policy:'Confidentialité et témoins' },
    en: { title:'Your preferences', description:'With your permission, Google Analytics measures visits and booking or call clicks. Declining does not affect bookings; change your choice at any time.', reject:'Decline', accept:'Accept', manage:'Manage cookies', policy:'Privacy and cookies' }
  };
  const lang = () => document.documentElement.lang.toLowerCase().startsWith('en') ? 'en' : 'fr';
  const send = name => {
    if (!loaded || !validState()?.analytics || !eligible() || window['ga-disable-' + ID]) return;
    if (!['page_view','booking_click','phone_click'].includes(name)) return;
    // Never forward raw URLs, queries, hashes, link targets or user-supplied data.
    window.gtag('event', name, {page_location: base + pagePath, page_referrer:'', page_title: pagePath, send_to: ID});
  };
  function activate(){
    if (loaded || !validState()?.analytics || !eligible()) return;
    window['ga-disable-' + ID] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function(){window.dataLayer.push(arguments);};
    window.gtag('consent','default',{analytics_storage:'granted', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'});
    window.gtag('js',new Date());
    window.gtag('config',ID,{send_page_view:false, allow_google_signals:false, allow_ad_personalization_signals:false, cookie_expires:15552000, cookie_update:false, cookie_flags:'SameSite=Lax;Secure', page_location:base + pagePath, page_referrer:'', page_title:pagePath});
    const tag = document.createElement('script');
    tag.async = true;
    tag.id = 'mrc-consented-ga';
    tag.referrerPolicy = 'no-referrer';
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    loaded = true;
    document.head.appendChild(tag);
    send('page_view');
  }
  function clearAnalytics(){
    window['ga-disable-' + ID] = true;
    try {
      for(const name of document.cookie.split(';').map(p => p.split('=')[0].trim())){
        if (name !== '_ga' && !/^_ga_[A-Z0-9]+$/.test(name) && name !== '_gid' && name !== '_gat') continue;
        for(const domain of ['', ';domain=mrcsalon.ca', ';domain=.mrcsalon.ca']) {
          document.cookie = name + '=;Max-Age=0;path=/;SameSite=Lax;Secure' + domain;
        }
      }
    } catch (_) {}
  }
  const persist = analytics => {
    try { localStorage.setItem(KEY,JSON.stringify({version:2,analytics,ts:Date.now()})); }
    catch (_) { return false; }
    state = validState();
    return !!state;
  };
  function decide(analytics){
    if (!persist(analytics)) {
      if (loaded) { clearAnalytics(); location.reload(); }
      return;
    }
    close();
    if (analytics) activate();
    else {
      clearAnalytics();
      if (loaded) location.reload(); // ensure no running tag survives withdrawal.
    }
  }
  const updateLabels = () => {
    const tr = text[lang()];
    if (ui) {
      for(const el of ui.querySelectorAll('[data-mrc-label]')) el.textContent = tr[el.dataset.mrcLabel];
    }
    document.querySelectorAll('[data-cookie-manage]').forEach(el => { el.textContent = tr.manage; });
  };
  function open(focus = true){
    lastFocused = document.activeElement;
    ui.hidden = false;
    updateLabels();
    if (focus) ui.querySelector('button').focus({preventScroll:true});
  }
  function close(){
    ui.hidden = true;
    if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
  }
  function mount(){
    const style = document.createElement('style');
    style.textContent = '.mrc-consent[hidden]{display:none!important}.mrc-consent{position:fixed;left:clamp(12px,3vw,36px);bottom:clamp(12px,3vw,32px);z-index:9998;width:min(420px,calc(100vw - 24px));box-sizing:border-box;padding:18px 20px;background:#fcf9f2;color:#292c25;border:1px solid #ded8cb;border-radius:18px;box-shadow:0 5px 32px #24231d20;font:inherit;max-height:85vh;overflow:auto}.mrc-consent h2{font-size:1.05rem;line-height:1.2;font-weight:650;letter-spacing:-.02em;margin:0 0 7px}.mrc-consent p{font-size:.88rem;line-height:1.5;margin:0 0 7px;color:#4c4d43}.mrc-consent a{font-size:.78rem;color:#34372c;text-underline-offset:3px;text-decoration:underline}.mrc-consent .mrc-choice{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:9px;margin-top:12px}.mrc-consent button{font:inherit;font-size:.88rem;font-weight:600;border:1px solid #33382c;border-radius:11px;background:transparent;color:#292c25;padding:9px 10px;cursor:pointer;min-height:44px;transition:background .15s,color .15s}.mrc-consent button:hover{background:#efeadf}.mrc-consent button:focus-visible,.mrc-consent a:focus-visible{outline:3px solid #286bbe;outline-offset:3px}.mrc-consent-footer{display:inline-block;color:inherit;text-decoration:underline}@media(max-width:480px){.mrc-consent{padding:15px 16px;bottom:12px;left:12px}}';
    document.head.appendChild(style);
    ui = document.createElement('section');
    ui.className = 'mrc-consent';
    ui.hidden = true;
    ui.setAttribute('role','region');
    ui.setAttribute('aria-labelledby','mrc-consent-heading');
    ui.innerHTML = '<h2 id="mrc-consent-heading" data-mrc-label="title"></h2><p data-mrc-label="description"></p><a href="/temoins.html" data-mrc-label="policy"></a><div class="mrc-choice"><button type="button" data-mrc-decision="no" data-mrc-label="reject"></button><button type="button" data-mrc-decision="yes" data-mrc-label="accept"></button></div>';
    document.body.appendChild(ui);
    ui.querySelector('[data-mrc-decision="yes"]').addEventListener('click',()=>decide(true));
    ui.querySelector('[data-mrc-decision="no"]').addEventListener('click',()=>decide(false));
    ui.addEventListener('keydown',e=>{if(e.key==='Escape' && validState())close();});
    if(!document.querySelector('[data-cookie-manage]')){
      const link = document.createElement('a');
      link.href = '#';
      link.className = 'mrc-consent-footer';
      link.setAttribute('data-cookie-manage','');
      (document.querySelector('footer .footer-bottom') || document.querySelector('footer') || document.body).appendChild(link);
    }
    document.querySelectorAll('[data-cookie-manage]').forEach(link => link.addEventListener('click',e=>{e.preventDefault();open();}));
    updateLabels();
    if (typeof MutationObserver !== 'undefined') new MutationObserver(updateLabels).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    document.addEventListener('click',e=>{
      const anchor = e.target?.closest?.('a[href]');
      if(!anchor) return;
      const href = anchor.getAttribute('href') || '';
      if (href.toLowerCase().startsWith('tel:')) send('phone_click');
      else {
        try {
          const u = new URL(href,location.href);
          if(u.protocol==='https:' && u.hostname==='book.squareup.com' && u.pathname.startsWith('/appointments/')) send('booking_click');
        } catch (_) {}
      }
    },{capture:true});
    window.addEventListener('storage',e=>{
      if(e.key!==KEY) return;
      state=validState();
      if(!state?.analytics && loaded){clearAnalytics();location.reload();}
      else if(state?.analytics) activate();
    });
    if (state?.analytics) activate();
    else {
      clearAnalytics();
      if (!state) open(false);
    }
  }
  mount();
})();