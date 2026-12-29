/* MRC Salon — visibility-triggered Google Maps reviews. The browser key is supplied by
   a separate hosting configuration, not kept in source control. */
(() => {
  'use strict';
  const PLACE_ID = 'ChIJC0Jr_mobyUwR8EE3D4Jbh20';
  const section = document.querySelector('[data-google-reviews]');
  if (!section) return;
  const button = section.querySelector('[data-google-load]');
  const panel = section.querySelector('[data-google-panel]');
  const status = section.querySelector('[data-google-status]');
  const copy = {
    fr:{load:'Afficher les avis ici',retry:'Réessayer',loading:'Chargement des avis…',empty:'Aucun avis textuel disponible.',error:'Les avis ne sont pas disponibles pour le moment. Consultez-les sur Google Maps.',summary:(rating,count)=>`${rating} sur 5 · ${count} avis Google`,policy:'Politique des avis Google Maps',source:'Voir cet avis dans Google Maps',privacy:'Confidentialité Google',terms:'Conditions Google Maps',author:'Auteur Google Maps',previous:'Avis précédent',next:'Avis suivant',carousel:'Avis clients Google',more:'Lire la suite',less:'Réduire'},
    en:{load:'Show reviews here',retry:'Try again',loading:'Loading reviews…',empty:'No written reviews available.',error:'Reviews are temporarily unavailable. Read them on Google Maps.',summary:(rating,count)=>`${rating} out of 5 · ${count} Google reviews`,policy:'Google Maps review policy',source:'View this review on Google Maps',privacy:'Google privacy',terms:'Google Maps terms',author:'Google Maps author',previous:'Previous review',next:'Next review',carousel:'Google customer reviews',more:'Read more',less:'Show less'}
  };
  const language = () => document.documentElement.lang === 'en' ? 'en' : 'fr';
  const words = () => copy[language()];
  let busy = false, result = null, state = '', mapsPromise, observer, attempted=false, carouselResize;
  function link(url, label) {
    const a = document.createElement('a');
    a.textContent = label;
    try { const parsed = new URL(url); if (parsed.protocol === 'https:') { a.href = parsed.href; a.target = '_blank'; a.rel = 'noopener noreferrer'; } } catch (_) {}
    return a;
  }
  function elem(tag, cls, value) {
    const e=document.createElement(tag); if(cls)e.className=cls; if(value!==undefined)e.textContent=String(value); return e;
  }
  function stars(rating) {
    const value=Math.max(0,Math.min(5,rating));
    const visual=elem('span','g-review-stars','★★★★★');
    visual.setAttribute('aria-hidden','true');
    visual.style.setProperty('--g-review-fill',`${value*20}%`);
    return visual;
  }
  function render() {
    button.textContent=words()[state==='error'?'retry':'load'];
    status.textContent=state && words()[state] ? words()[state] : '';
    if(!result) return;
    carouselResize?.disconnect();
    panel.replaceChildren();
    if(Number.isFinite(result.rating)&&Number.isFinite(result.userRatingCount)) {
      const format=new Intl.NumberFormat(language()==='fr'?'fr-CA':'en-CA',{maximumFractionDigits:1});
      const total=elem('p','g-review-total');
      total.append(stars(result.rating),elem('span','g-review-total-copy',words().summary(format.format(result.rating),format.format(result.userRatingCount))));
      panel.append(total);
    }
    const reviews=Array.isArray(result.reviews)?result.reviews.slice(0,5):[];
    const track=elem('div','g-review-track');
    track.id='google-review-carousel';
    track.tabIndex=0;track.setAttribute('role','region');track.setAttribute('aria-label',words().carousel);
    const controls=elem('div','g-review-controls');
    const prev=elem('button','g-review-nav','←'),next=elem('button','g-review-nav','→');
    for(const [control,label] of [[prev,words().previous],[next,words().next]]){
      control.type='button';control.setAttribute('aria-label',label);control.title=label;
      control.setAttribute('aria-controls',track.id);
    }
    controls.append(prev,next);
    function syncNav(){
      const max=Math.max(0,track.scrollWidth-track.clientWidth);
      prev.disabled=track.scrollLeft<2;next.disabled=track.scrollLeft>=max-2;
      controls.hidden=max<2;
    }
    function move(direction){
      const first=track.firstElementChild;
      if(!first)return;
      const gap=parseFloat(getComputedStyle(track).columnGap)||0;
      const distance=first.getBoundingClientRect().width+gap;
      track.scrollBy({left:direction*distance,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    }
    prev.addEventListener('click',()=>move(-1));
    next.addEventListener('click',()=>move(1));
    track.addEventListener('keydown',event=>{
      if(event.target!==track)return;
      if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();move(event.key==='ArrowLeft'?-1:1);}
    });
    track.addEventListener('scroll',syncNav,{passive:true});
    for(const review of reviews){
      const card=elem('article','g-review-item');
      const author=review.authorAttribution;
      if(author?.displayName) card.append(link(author.uri,author.displayName));
      else card.append(elem('strong','g-review-author',words().author));
      if(Number.isFinite(review.rating)) {
        const rating=elem('p','g-review-rating');
        rating.append(stars(review.rating),elem('span','g-review-rating-copy',`${review.rating}/5`));card.append(rating);
      }
      if(review.publishTime && Number.isFinite(new Date(review.publishTime).getTime())) card.append(elem('p','g-review-date',new Intl.DateTimeFormat(language()==='fr'?'fr-CA':'en-CA',{year:'numeric',month:'short',day:'numeric'}).format(new Date(review.publishTime))));
      else if(review.relativePublishTimeDescription) card.append(elem('p','g-review-date',review.relativePublishTimeDescription));
      if(review.text){
        const content=elem('p','g-review-text',review.text);if(review.textLanguageCode)content.lang=review.textLanguageCode;
        const textId=`google-review-text-${track.children.length+1}`;content.id=textId;card.append(content);
        const toggle=elem('button','g-review-more',words().more);toggle.type='button';toggle.hidden=true;
        toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls',textId);
        toggle.addEventListener('click',()=>{const expanded=toggle.getAttribute('aria-expanded')==='true';content.classList.toggle('expanded',!expanded);toggle.setAttribute('aria-expanded',String(!expanded));toggle.textContent=words()[expanded?'more':'less'];});
        card.append(toggle);
      }
      const source=review.googleMapsURI||review.googleMapsUri;
      if(source)card.append(link(source,words().source));
      track.append(card);
    }
    if(reviews.length){
      panel.append(controls,track);
      const measure=()=>{
        if(!track.isConnected)return;
        syncNav();
        track.querySelectorAll('.g-review-text').forEach(content=>{
          const toggle=content.nextElementSibling;
          if(toggle&&toggle.getAttribute('aria-expanded')!=='true')toggle.hidden=content.scrollHeight<=content.clientHeight+2;
        });
      };
      requestAnimationFrame(measure);
      if('ResizeObserver' in window){carouselResize=new ResizeObserver(measure);carouselResize.observe(track);track.addEventListener('focusin',measure);}
    }
    if(!reviews.length) panel.append(elem('p','g-review-empty',words().empty));
    const attribution=elem('div','g-review-attribution');
    const googleLabel=link('https://www.google.com/maps?cid=7892377486149239280','Google Maps');googleLabel.className='g-review-google-label';googleLabel.translate=false;attribution.append(googleLabel);
    for(const item of result.attributions||[]) if(item.provider) attribution.append(link(item.providerURI||item.providerUri,item.provider));
    attribution.append(link('https://support.google.com/contributionpolicy/answer/7400114',words().policy));
    attribution.append(link('https://policies.google.com/privacy',words().privacy));
    attribution.append(link('https://maps.google.com/help/terms_maps/',words().terms));
    panel.append(attribution);
  }
  async function loadMaps(key) {
    if(window.google?.maps?.importLibrary)return window.google.maps.importLibrary('places');
    if(mapsPromise)return mapsPromise;
    mapsPromise=new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>reject(new Error('Maps load timeout')),15000);
      window.mrcGoogleReviewsReady=()=>{
        clearTimeout(timeout);
        window.google.maps.importLibrary('places').then(resolve,reject);
      };
      const script=document.createElement('script');
      const url=new URL('https://maps.googleapis.com/maps/api/js');
      url.searchParams.set('key',key);
      url.searchParams.set('loading','async');
      url.searchParams.set('callback','mrcGoogleReviewsReady');
      url.searchParams.set('v','weekly');
      url.searchParams.set('language',language());
      script.src=url.toString();script.async=true;
      script.onerror=()=>{clearTimeout(timeout);reject(new Error('Maps load failed'));};
      document.head.append(script);
    });
    try{return await mapsPromise;}catch(error){mapsPromise=null;throw error;}
  }
  async function start(){
    let config;
    try{
      const response=await fetch('/mrc-google-reviews-config.json',{cache:'no-store',credentials:'same-origin'});
      if(!response.ok)return;config=await response.json();
      if(config.enabled!==true||typeof config.browserKey!=='string'||!/^AIza[\w-]{35}$/.test(config.browserKey))return;
    }catch(_){return;}
    button.hidden=false;
    render();
    async function loadReviews(){
      if(busy||result||attempted)return;
      attempted=true;observer?.disconnect();busy=true;button.disabled=true;state='loading';render();
      try{
        const {Place}=await loadMaps(config.browserKey);
        const place=new Place({id:PLACE_ID});
        await place.fetchFields({fields:['rating','userRatingCount','reviews']});
        result=place;state='';button.hidden=true;
      }catch(_){state='error';}
      finally{busy=false;button.disabled=false;render();}
      // No automatic retry or storage of review data.
    }
    button.addEventListener('click',()=>{
      if(state==='error'){window.location.reload();return;}
      loadReviews();
    });
    if('IntersectionObserver' in window){
      observer=new IntersectionObserver(entries=>{
        if(entries.some(entry=>entry.isIntersecting)){loadReviews();}
      },{threshold:0.01});
      observer.observe(section);
    }
    new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  }
  start();
})();
