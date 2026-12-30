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
    fr: { title:'Vos choix de confidentialité', description:'Avec votre accord, Google Analytics mesure les visites et les clics de réservation ou d’appel. Aucun témoin d’analyse n’est installé si vous refusez. Vous pouvez retirer votre consentement à tout moment.', reject:'Refuser l’analyse', accept:'Accepter l’analyse', manage:'Gérer les témoins', close:'Fermer', policy:'Détails et confidentialité' },
    en: { title:'Your privacy choices', description:'With your permission, Google Analytics measures visits and booking or call clicks. No analytics cookies are installed if you decline. You can withdraw consent at any time.', reject:'Decline analytics', accept:'Accept analytics', manage:'Manage cookies', close:'Close', policy:'Details and privacy' }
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
  function open(){
    lastFocused = document.activeElement;
    ui.hidden = false;
    updateLabels();
    ui.querySelector('button').focus();
  }
  function close(){
    ui.hidden = true;
    if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
  }
  function mount(){
    const style = document.createElement('style');
    style.textContent = '.mrc-consent[hidden]{display:none!important}.mrc-consent{position:fixed;left:1rem;right:1rem;bottom:1rem;z-index:9998;max-width:660px;margin:0 auto;padding:1.15rem;background:#fff;color:#222;border:1px solid #bbb;border-radius:16px;box-shadow:0 8px 32px #0003;font:inherit;max-height:85vh;overflow:auto}.mrc-consent h2{font-size:1.25rem;margin:0 0 .6rem}.mrc-consent p{font-size:.95rem;line-height:1.5;margin:.35rem 0 .7rem}.mrc-consent a{color:#222;text-decoration:underline}.mrc-consent .mrc-choice{display:flex;gap:.5rem;flex-wrap:wrap;margin-top:.7rem}.mrc-consent button{font:inherit;border:1px solid #333;border-radius:10px;background:#fff;color:#222;padding:.65rem .85rem;cursor:pointer;min-height:44px}.mrc-consent [data-mrc-decision]{flex:1;min-width:135px;background:#fff;color:#222;border:1px solid #333}.mrc-consent button:focus-visible,.mrc-consent a:focus-visible{outline:3px solid #286bbe;outline-offset:2px}.mrc-consent-footer{display:inline-block;color:inherit;text-decoration:underline}';
    document.head.appendChild(style);
    ui = document.createElement('section');
    ui.className = 'mrc-consent';
    ui.hidden = true;
    ui.setAttribute('role','region');
    ui.setAttribute('aria-labelledby','mrc-consent-heading');
    ui.innerHTML = '<h2 id="mrc-consent-heading" data-mrc-label="title"></h2><p data-mrc-label="description"></p><a href="/temoins.html" data-mrc-label="policy"></a><div class="mrc-choice"><button type="button" data-mrc-decision="no" data-mrc-label="reject"></button><button type="button" data-mrc-decision="yes" data-mrc-label="accept"></button><button type="button" data-mrc-close data-mrc-label="close"></button></div>';
    document.body.appendChild(ui);
    ui.querySelector('[data-mrc-decision="yes"]').addEventListener('click',()=>decide(true));
    ui.querySelector('[data-mrc-decision="no"]').addEventListener('click',()=>decide(false));
    ui.querySelector('[data-mrc-close]').addEventListener('click',close);
    ui.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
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
      if (!state) open();
    }
  }
  mount();
})();