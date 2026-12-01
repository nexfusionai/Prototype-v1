'use strict';
(() => {
 const $ = (selector, root=document) => root.querySelector(selector);
 const {agents, homes} = window.LARKLINE;
 const template = window.LarklineTemplate;

 // A single template supports each supplied home without a server or a build step.
 const propertyPage = document.body.classList.contains('property-page');
 let selectedHome = homes[0];
 if (propertyPage) {
  const requested = new URLSearchParams(location.search).get('home');
  const match = homes.find(home=>home.id===requested);
  if (match) selectedHome=match;
  if (selectedHome.id!==homes[0].id) {
   const oldNodes=[$('#main'),$('#gallery-dialog'),$('.mobile-agent-bar')];
   const fragment=document.createElement('template');
   fragment.innerHTML=template.singleBody(selectedHome);
   oldNodes[0].before(fragment.content);
   oldNodes.forEach(node=>node.remove());
  }
  document.title=`${selectedHome.title}, ${selectedHome.area} | Larkline Estates`;
  $('meta[name="description"]').content=`${selectedHome.title} in ${selectedHome.area}. ${selectedHome.beds} bedrooms, ${selectedHome.baths} bathrooms, ${selectedHome.sqft.toLocaleString('en-US')} sq ft. Speak with ${agents[selectedHome.agent].name}.`;
  if (requested&&!match) {
   const note=document.createElement('p');
   note.className='bg-light-2 boxed-l pad-tb-16 body-m';
   note.textContent='That home is not in this collection. Here is Cobblestone Loft, or browse our homes from the menu.';
   $('#main').prepend(note);
  }
 }

 // Responsive navigation, with focus returned when dismissed by keyboard.
 const toggle=$('.menu-toggle'),menu=$('#mobile-nav');
 function closeMenu(returnFocus=false){menu.hidden=true;toggle.setAttribute('aria-expanded','false');if(returnFocus)toggle.focus();}
 toggle.addEventListener('click',()=>{const open=menu.hidden;menu.hidden=!open;toggle.setAttribute('aria-expanded',String(open));});
 menu.addEventListener('click',event=>{if(event.target.closest('a'))closeMenu();});
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!menu.hidden)closeMenu(true);});
 document.addEventListener('click',event=>{if(!event.target.closest('.site-header')&&!menu.hidden)closeMenu();});
 const desktop=matchMedia('(min-width:851px)');
 desktop.addEventListener('change',event=>{if(event.matches)closeMenu();});

 // Expandable portfolio with filters for the complete, accurately sourced inventory.
 const grid=$('#property-grid'),showHomes=$('#show-homes');
 if(grid&&showHomes){
  let expanded=false;
  const previewHomes = [...grid.querySelectorAll("[data-home]")].map(card => homes.find(home => home.id === card.dataset.home)).filter(Boolean);
  const area=$('#area-filter'),status=$('#status-filter'),count=$('#filter-count');
  function renderHomes(){
   const filtered=expanded?homes.filter(home=>(area.value==='all'||home.area===area.value)&&(status.value==='all'||home.status===status.value)):previewHomes;
   grid.innerHTML=filtered.map(template.propertyCard).join('');
   count.textContent=`${filtered.length} ${filtered.length===1?'home':'homes'}`;
   $('#empty-state').hidden=filtered.length!==0;
  }
  showHomes.addEventListener('click',()=>{
   expanded=!expanded;
   grid.classList.toggle('is-expanded',expanded);
   $('#inventory-tools').hidden=!expanded;
   showHomes.setAttribute('aria-expanded',String(expanded));
   showHomes.textContent=expanded?'Back to selected homes':'Explore all 12 homes';
   if(!expanded){area.value='all';status.value='all';}
   renderHomes();
  });
  area.addEventListener('change',renderHomes);status.addEventListener('change',renderHomes);
  function discoverHomes(neighborhood='all'){
   if(!expanded)showHomes.click();
   area.value=neighborhood;status.value='For sale';renderHomes();
   document.querySelector('#homes').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
  }
  document.querySelectorAll('[data-discover-area]').forEach(button=>button.addEventListener('click',()=>discoverHomes(button.dataset.discoverArea)));
  document.querySelector('#discover-homes')?.addEventListener('click',event=>{event.preventDefault();discoverHomes();});

 }

 // Two short steps. This preview deliberately performs no network request or storage.
 const form=$('#valuation-form');
 if(form){
  const homeStep=$('#home-step'),contactStep=$('#contact-step'),success=$('#request-success');
  const fields=[['home-address','address-error'],['home-area','area-error'],['owner-name','name-error'],['owner-email','email-error']];
  function validate(entries){
   let firstInvalid=null;
   entries.forEach(([id,errorId])=>{
    const input=$('#'+id),error=$('#'+errorId);
    const valid=Boolean(input.value.trim())&&input.validity.valid;
    input.setAttribute('aria-invalid',String(!valid));error.hidden=valid;
    if(!valid&&!firstInvalid)firstInvalid=input;
   });
   firstInvalid?.focus();return !firstInvalid;
  }
  fields.forEach(([id,errorId])=>{
   const input=$('#'+id);
   input.addEventListener(input.tagName==='SELECT'?'change':'input',()=>{
    if(input.getAttribute('aria-invalid')==='true'&&input.value.trim()&&input.validity.valid){input.setAttribute('aria-invalid','false');$('#'+errorId).hidden=true;}
   });
  });
  $('#valuation-next').addEventListener('click',()=>{
   if(!validate(fields.slice(0,2)))return;
   homeStep.hidden=true;contactStep.hidden=false;$('#progress-two').classList.add('is-active');
   $('#step-label').textContent='Step 2 of 2 · Your details';$('legend',contactStep).focus();
  });
  $('#valuation-back').addEventListener('click',()=>{
   contactStep.hidden=true;homeStep.hidden=false;$('#progress-two').classList.remove('is-active');
   $('#step-label').textContent='Step 1 of 2 · Your home';$('#home-address').focus();
  });
  form.addEventListener('submit',event=>{
   event.preventDefault();
   if(contactStep.hidden){$('#valuation-next').click();return;}
   if(!validate(fields.slice(2)))return;
   const assigned=Object.values(agents).find(agent=>agent.areas.includes($('#home-area').value));
   $('#preview-home').textContent=`${$('#home-address').value.trim()} · ${$('#home-area').value}`;
   $('#preview-agent').textContent=assigned?`Neighborhood contact: ${assigned.name}`:'Neighborhood contact: the Larkline office';
   contactStep.hidden=true;success.hidden=false;$('#step-label').textContent='Your request preview';
   $('h3',success).focus();
  });
  $('#valuation-reset').addEventListener('click',()=>{
   form.reset();success.hidden=true;contactStep.hidden=true;homeStep.hidden=false;
   $('#preview-home').textContent='';$('#preview-agent').textContent='';
   $('#progress-two').classList.remove('is-active');$('#step-label').textContent='Step 1 of 2 · Your home';
   fields.forEach(([id,errorId])=>{$('#'+id).removeAttribute('aria-invalid');$('#'+errorId).hidden=true;});
   $('#home-address').focus();
  });
 }

 // Native dialog provides focus trapping, Escape dismissal and return focus.
 const gallery=$('#gallery-dialog');
 if(gallery){
  let index=0;
  function showPhoto(next){index=(next+selectedHome.gallery.length)%selectedHome.gallery.length;$('#lightbox-image').src=selectedHome.gallery[index];$('#lightbox-image').alt=`Illustrative interior for ${selectedHome.title}, photo ${index+1} of ${selectedHome.gallery.length}`;$('#gallery-count').textContent=`${index+1} / ${selectedHome.gallery.length} · Illustrative photography`;}
  document.querySelectorAll('[data-gallery-index]').forEach(button=>button.addEventListener('click',()=>{showPhoto(Number(button.dataset.galleryIndex));gallery.showModal();}));
  $('#gallery-close').addEventListener('click',()=>gallery.close());
  $('#gallery-prev').addEventListener('click',()=>showPhoto(index-1));
  $('#gallery-next').addEventListener('click',()=>showPhoto(index+1));
  gallery.addEventListener('keydown',event=>{if(event.key==='ArrowRight'){event.preventDefault();showPhoto(index+1);}if(event.key==='ArrowLeft'){event.preventDefault();showPhoto(index-1);}});
  gallery.addEventListener('click',event=>{if(event.target===gallery){const rect=gallery.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)gallery.close();}});
 }

 // Scroll-driven Claire film. With no JS, failed media or reduced motion, the
 // same semantic quotation remains a normal list over the still photograph.
 const claire = $('#claire-quote');
 if (claire) {
  const video = $('.claire-scroll-video', claire);
  const panel = $('.claire-scroll-panel', claire);
  const captions = [...claire.querySelectorAll('[data-claire-caption]')];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = value => Math.max(0, Math.min(1, value));
  let near = false, failed = false, loaded = false;
  let frame = 0, progress = 0, target = 0, eased = 0, lastTick = 0;
  let start = 0, distance = 1;
  video.muted = true;
  video.pause();

  function stop() {
   cancelAnimationFrame(frame);
   frame = 0;
   lastTick = 0;
  }
  function measure() {
   start = claire.getBoundingClientRect().top + window.scrollY;
   distance = Math.max(1, claire.offsetHeight - panel.offsetHeight);
   update();
  }
  function update() {
   if (motion.matches || failed) return;
   progress = clamp((window.scrollY - start) / distance);
   // End on the final decoded frame, rather than the empty duration boundary.
   target = progress * Math.max(0, (video.duration || 0) - 1 / 24);
   claire.style.setProperty('--claire-progress', progress.toFixed(4));
   // The two sentences crossfade; each has a long, fully readable hold.
   captions[0].style.setProperty('--caption-opacity', (1 - clamp((progress - .40) / .13)).toFixed(4));
   captions[1].style.setProperty('--caption-opacity', clamp((progress - .47) / .13).toFixed(4));
   schedule();
  }
  function schedule() {
   if (!frame && near && loaded && !motion.matches && !failed && !document.hidden) {
    frame = requestAnimationFrame(tick);
   }
  }
  function tick(now) {
   frame = 0;
   if (!near || motion.matches || failed || document.hidden) { lastTick = 0; return; }
   const elapsed = lastTick ? Math.min(64, now - lastTick) : 16.67;
   lastTick = now;
   // Never pile up seeks. Resume only after the decoder completes this seek.
   if (!video.seeking && video.readyState >= 1) {
    eased += (target - eased) * (1 - Math.exp(-elapsed / 85));
    if (Math.abs(target - eased) < .018) eased = target;
    if (Math.abs(video.currentTime - eased) > .012) video.currentTime = eased;
   }
   if (video.seeking || Math.abs(target - eased) > .012) schedule();
   else lastTick = 0;
  }
  function load() {
   if (motion.matches || failed || video.hasAttribute('src')) return;
   video.src = video.dataset.src;
   video.load();
  }
  function applyPreference() {
   stop();
   video.pause();
   claire.classList.toggle('is-scrubbing', !motion.matches && !failed);
   if (motion.matches || failed) {
    claire.classList.remove('has-video');
    // Do not fetch the movie in the reduced-motion version, including when
    // the preference changes after initialisation.
    if (video.hasAttribute('src')) { video.removeAttribute('src'); video.load(); }
    loaded = false;
   } else {
    measure();
    if (near) load();
   }
  }
  video.addEventListener('loadedmetadata', () => {
   if (!Number.isFinite(video.duration) || video.duration <= 0) { fallback(); return; }
   loaded = true;
   eased = video.currentTime;
   update();
  });
  video.addEventListener('loadeddata', () => {
   if (motion.matches || failed) return;
   loaded = true;
   eased = video.currentTime;
   claire.classList.add('has-video');
   update();
  });
  video.addEventListener('seeked', schedule);
  video.addEventListener('canplay', schedule);
  video.addEventListener('play', () => video.pause());
  function fallback() { failed = true; applyPreference(); }
  video.addEventListener('error', () => { if (video.hasAttribute('src')) fallback(); });
  motion.addEventListener('change', applyPreference);
  window.addEventListener('scroll', update, {passive: true});
  window.addEventListener('resize', measure, {passive: true});
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else { measure(); schedule(); } });
  applyPreference();
  if ('IntersectionObserver' in window) {
   const observer = new IntersectionObserver(entries => {
    near = entries[0].isIntersecting;
    if (near) { load(); measure(); } else stop();
   }, {rootMargin: '100% 0px'});
   observer.observe(claire);
  } else fallback();
  // Images/fonts above can change the wrapper's document position after boot.
  window.addEventListener('load', measure, {once: true});
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(document.querySelector('main'));
 }


 // Animate only the numeric text node; leave the original markup and label intact.
 const counters = [...document.querySelectorAll('[data-count-up]')];
 const counterMotion = matchMedia('(prefers-reduced-motion: reduce)');
 if (counters.length && 'IntersectionObserver' in window && !counterMotion.matches) {
  const activeCounters = new Map();
  const observer = new IntersectionObserver(entries => {
   entries.forEach(entry => {
    if (!entry.isIntersecting || entry.intersectionRatio < .4) return;
    const element = entry.target;
    observer.unobserve(element);
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    let node, match;
    while ((node = walker.nextNode())) {
     match = node.nodeValue.match(/-?\d[\d,]*(?:\.\d+)?/);
     if (match) break;
    }
    if (!node || !match) return;
    const original = node.nodeValue, numberText = match[0];
    const target = Number(numberText.replace(/,/g, ''));
    if (!Number.isFinite(target)) return;
    const decimals = (numberText.split('.')[1] || '').length;
    const formatter = new Intl.NumberFormat('en-US', {
     useGrouping: numberText.includes(','), minimumFractionDigits: decimals, maximumFractionDigits: decimals
    });
    const prefix = original.slice(0, match.index), suffix = original.slice(match.index + numberText.length);
    const state = {node, original, frame:0};
    activeCounters.set(element, state);
    node.nodeValue = prefix + formatter.format(0) + suffix;
    const start = performance.now() + counters.indexOf(element) * 150;
    function tick(now) {
     if (counterMotion.matches) { finish(); return; }
     const progress = Math.min(1, Math.max(0, (now - start) / 1600));
     const eased = 1 - Math.pow(1 - progress, 3);
     node.nodeValue = prefix + formatter.format(target * eased) + suffix;
     if (progress < 1) state.frame = requestAnimationFrame(tick);
     else finish();
    }
    function finish() { node.nodeValue = original; activeCounters.delete(element); }
    state.frame = requestAnimationFrame(tick);
   });
  }, {threshold: .4});
  counters.forEach(element => observer.observe(element));
  counterMotion.addEventListener('change', () => {
   if (!counterMotion.matches) return;
   observer.disconnect();
   activeCounters.forEach(state => { cancelAnimationFrame(state.frame); state.node.nodeValue = state.original; });
   activeCounters.clear();
  });
 }


 // Quiet, once-only entrances. Never animate the sticky film or its ancestors.
 const entranceMotion = matchMedia('(prefers-reduced-motion: reduce)');
 if ('IntersectionObserver' in window && !entranceMotion.matches) {
  const selector = '.story-heading, .story-figure, .story-bottom, .selling-intro, .selling-service-list > li, .featured-listing-layout, .section-heading, .property-card, .agent-card, .editorial-card, .sold-message, .sold-home, .valuation-copy, #valuation-form, .footer-top > div, .property-heading, .property-gallery, .property-description, .neighborhood-copy, .neighborhood-visual, .property-end';
  const registered = new WeakSet();
  const pending = new Set();
  const observer = new IntersectionObserver(entries => {
   entries.forEach(entry => { if (entry.isIntersecting) reveal(entry.target); });
  }, {threshold: .12, rootMargin:'0px 0px -5% 0px'});
  function reveal(element, immediate = false) {
   observer.unobserve(element);
   pending.delete(element);
   if (immediate) element.classList.remove('entrance-ready');
   else element.classList.add('entrance-visible');
  }
  function register(scope) {
   scope.querySelectorAll(selector).forEach(element => {
    if (registered.has(element) || entranceMotion.matches) return;
    registered.add(element);
    // No nested entrances, so content does not fade twice.
    if (element.parentElement.closest(selector)) return;
    const siblings = [...element.parentElement.children].filter(e => e.matches(selector));
    element.style.setProperty('--entrance-delay', Math.min(siblings.indexOf(element), 2) * 90 + 'ms');
    element.classList.add('entrance-ready');
    pending.add(element);
    observer.observe(element);
   });
  }
  register(document);
  // The property inventory is rebuilt when expanded or filtered.
  const inventory = document.querySelector('#property-grid');
  const mutations = inventory ? new MutationObserver(() => {
   pending.forEach(element => { if (!element.isConnected) {observer.unobserve(element); pending.delete(element);} });
   register(inventory);
  }) : null;
  if (mutations) mutations.observe(inventory, {childList:true});
  document.addEventListener('focusin', event => {
   const element = event.target.closest('.entrance-ready');
   if (element) reveal(element, true);
  });
  entranceMotion.addEventListener('change', () => {
   if (!entranceMotion.matches) return;
   observer.disconnect();
   if (mutations) mutations.disconnect();
   pending.forEach(element => reveal(element, true));
   document.querySelectorAll('.entrance-ready').forEach(element => element.classList.remove('entrance-ready'));
  });
 }

})();
