// Shared interactions. Lead events only follow confirmed Formspree acceptance.
(() => {
  'use strict';
  if (window.wrrInitialized) return;
  window.wrrInitialized = true;
  const utmKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
  const params = new URLSearchParams(location.search);
  const track = (name, payload) => { if (typeof window.gtag === 'function') window.gtag('event', name, payload); };
  document.querySelectorAll('a.js-keep-utm[href]').forEach(a => {
    const url = new URL(a.href);
    if (url.origin !== location.origin) return;
    utmKeys.forEach(key => { if (params.has(key)) url.searchParams.set(key, params.get(key)); });
    a.href = url.href;
  });
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="tel:"], a[href^="sms:"], a[href^="mailto:"]');
    if (a) {
      const href = a.getAttribute('href');
      const method = href.startsWith('sms:') ? 'text' : href.startsWith('mailto:') ? 'email' : 'call';
      track('click_to_' + method, { event_label: a.textContent.trim(), page_path: location.pathname });
    }
  });
  const revealHashTarget = () => {
    if (!location.hash) return;
    let id; try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
    const target = document.getElementById(id);
    if (target?.tagName === 'DETAILS') target.open = true;
  };
  revealHashTarget(); window.addEventListener('hashchange', revealHashTarget);
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('site-nav');
  if (toggle && nav) {
    const setOpen = open => {
      document.body.classList.toggle('nav-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    };
    toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
    document.addEventListener('click', e => { if (!nav.contains(e.target) && !toggle.contains(e.target)) setOpen(false); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') { setOpen(false); toggle.focus(); }
    });
    nav.addEventListener('click', e => { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('focusin', e => { if (!nav.contains(e.target) && !toggle.contains(e.target)) setOpen(false); });
    matchMedia('(min-width: 961px)').addEventListener('change', () => setOpen(false));
  }
  // The initial homepage contact controls already occupy thumb-friendly space.
  const homeActions = document.querySelector('.masthead-copy .actions');
  const header = document.querySelector('.site-header');
  if (homeActions && header) {
    let queued = false;
    const sync = () => {
      document.body.classList.toggle('home-actions-visible',
        homeActions.getBoundingClientRect().bottom > header.getBoundingClientRect().bottom);
      queued = false;
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(sync); } };
    sync();
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
  }
  // A scroll-snap gallery works with touch even without JS. Controls add mouse
  // and keyboard navigation, and report the current slide without autoplay.
  const gallery = document.querySelector('.home-gallery');
  if (gallery) {
    const track = gallery.querySelector('.home-gallery-track');
    const slides = [...track.querySelectorAll('.home-gallery-slide')];
    const controls = gallery.querySelector('.carousel-controls');
    const previous = gallery.querySelector('.carousel-prev');
    const next = gallery.querySelector('.carousel-next');
    const counter = gallery.querySelector('.carousel-count');
    let current = 0, queued = false;
    const clamp = i => Math.max(0, Math.min(slides.length - 1, i));
    const index = () => clamp(Math.round(track.scrollLeft / Math.max(1, track.clientWidth)));
    const update = () => {
      current = index();
      const text = (current + 1) + ' / ' + slides.length;
      if (counter.textContent !== text) counter.textContent = text;
      previous.disabled = current === 0;
      next.disabled = current === slides.length - 1;
    };
    const go = i => {
      track.scrollTo({ left: clamp(i) * track.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    };
    track.addEventListener('scroll', () => {
      if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; update(); }); }
    }, { passive: true });
    previous.addEventListener('click', () => go(index() - 1));
    next.addEventListener('click', () => go(index() + 1));
    track.addEventListener('keydown', e => {
      if (e.target !== track || !['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return;
      e.preventDefault();
      go(e.key === 'Home' ? 0 : e.key === 'End' ? slides.length - 1 : index() + (e.key === 'ArrowRight' ? 1 : -1));
    });
    const align = () => {
      track.scrollTo({ left: current * track.clientWidth, behavior: 'instant' });
      update();
    };
    if ('ResizeObserver' in window) new ResizeObserver(align).observe(track);
    else window.addEventListener('resize', align);
    controls.hidden = false;
    update();
  }
  document.querySelectorAll('.quote-form').forEach(form => {
    utmKeys.forEach(key => { form.elements[key].value = params.get(key) || ''; });
    const contact = form.elements.contact, photos = form.elements.photos;
    const status = form.querySelector('.form-status'), button = form.querySelector('[type="submit"]');
    const fallback = form.querySelector('.form-fallback');
    const serviceSelect = form.elements.service_type;
    const serviceMap = {
      'junk-removal': 'Junk removal / smaller load',
      'property-cleanout': 'Whole-property cleanout',
      'estate-cleanout': 'Estate cleanout',
      'rental-turnover': 'Rental turnover',
      'exterior-cleanup': 'Exterior cleanup',
      'construction-debris': 'Construction debris removal',
      'light-demolition': 'Light demolition',
      'vehicle-removal': 'Vehicle removal',
    };
    const selectedService = serviceMap[params.get('service')];
    if (serviceSelect && typeof selectedService === 'string') serviceSelect.value = selectedService;
    const heading = form.querySelector('#quote-form-heading');
    const constructionHelp = form.querySelector('#q-construction-help');
    // This describes the service CTA clicked, not the customer's acquisition channel.
    const quoteEntryPage = params.get('quote_from') === 'construction-debris-removal' ? '/construction-debris-removal/' : '';
    const syncHeading = () => {
      if (constructionHelp && serviceSelect) {
        constructionHelp.hidden = serviceSelect.value !== 'Construction debris removal';
        if (constructionHelp.hidden) form.elements.job_details?.removeAttribute('aria-describedby');
        else form.elements.job_details?.setAttribute('aria-describedby', 'q-construction-help');
      }
      if (!heading || !serviceSelect) return;
      heading.textContent = serviceSelect.value ? serviceSelect.value.replace(' / smaller load', '') + ' quote' : 'Your job details';
    };
    if (serviceSelect) serviceSelect.addEventListener('change', syncHeading);
    syncHeading();
    let pending = false, sent = false;
    function validateContact() {
      const value = contact.value.trim();
      const valid = value.includes('@') ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) : /^[+()\d\s.\-]+$/.test(value) && value.replace(/\D/g, '').length >= 10 && value.replace(/\D/g, '').length <= 15;
      contact.setCustomValidity(value && !valid ? 'Enter a phone number with area code, or a valid email address.' : '');
    }
    contact.addEventListener('input', validateContact);
    function validatePhotos() {
      if (!photos) return;
      const files = [...photos.files];
      let error = '';
      if (files.length > 5) error = 'Please select no more than 5 photos.';
      else if (files.some(f => !f.type.startsWith('image/'))) error = 'Please choose image files only.';
      else if (files.reduce((sum, f) => sum + f.size, 0) > 10 * 1024 * 1024) error = 'Photos must total 10 MB or less. Choose smaller images or text them instead.';
      photos.setCustomValidity(error);
      form.querySelector('.file-feedback').textContent = error || files.map(f => f.name).join(', ');
    }
    if (photos) photos.addEventListener('change', validatePhotos);
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (pending || sent) return;
      validateContact(); validatePhotos();
      for (const el of form.querySelectorAll('[required]')) { if (!el.value.trim()) el.value = ''; }
      if (!form.reportValidity()) return;
      if (document.documentElement.dataset.preview === 'true' || !['windriverrenewal.com','www.windriverrenewal.com'].includes(location.hostname)) {
        status.textContent = 'Preview only. Form validation passed. No inquiry was sent.'; status.classList.remove('error'); status.focus(); return;
      }
      pending = true; button.disabled = true; button.textContent = 'Sending…';
      status.textContent = 'Sending your request…'; status.classList.remove('error'); if (fallback) fallback.hidden = true;
      const data = new FormData(form), value = contact.value.trim();
      data.set(value.includes('@') ? 'email' : 'phone', value);
      data.set('page_url', location.href);
      if (quoteEntryPage) data.set('quote_entry_page', quoteEntryPage);
      data.set('message', ['Name: ' + data.get('name'), 'Contact: ' + value, 'Location: ' + data.get('city_town'), 'Job: ' + data.get('job_details'), 'Service: ' + (data.get('service_type') || 'Not specified'), 'Access: ' + (data.get('access_notes') || 'Not specified'), 'Timing: ' + (data.get('timing') || 'Not specified'), 'Photo documentation: ' + (data.get('photo_documentation') || 'Not requested')].join('\n'));
      if (!photos || !photos.files.length) data.delete('photos');
      const controller = new AbortController(), timeout = setTimeout(() => controller.abort(), 30000);
      try {
        const response = await fetch(form.action, { method: 'POST', body: data, headers: { Accept: 'application/json' }, signal: controller.signal });
        if (response.status === 429) throw new Error('rate-limited');
        const result = await response.json();
        if (!response.ok || result.ok !== true) throw new Error('not-confirmed');
        sent = true;
        status.textContent = 'Your request was sent. We will review it and contact you. Your job is not booked yet.';
        button.textContent = 'Request sent'; status.focus();
        track('generate_lead', { method: 'formspree', event_label: form.dataset.trackLabel, service_type: serviceSelect?.value || 'Not specified', ...(quoteEntryPage ? {quote_entry_page: quoteEntryPage} : {}) });
      } catch (error) {
        status.classList.add('error');
        if (fallback) fallback.hidden = false;
        status.textContent = error.message === 'rate-limited' ? 'The quote service is busy. Your details are still here. Wait a moment before trying again, or call or text us.' : error.name === 'AbortError' ? 'We could not confirm delivery before the connection timed out. Your details are still here. Call or text 307-349-4694 to check before retrying.' : 'We could not confirm your request was sent. Your details are still here. Please retry, or call/text 307-349-4694. You can also email windriverrenewal@gmail.com.';
        button.disabled = false; button.textContent = 'Retry quote request'; status.focus();
      } finally { clearTimeout(timeout); pending = false; }
    });
  });
})();
