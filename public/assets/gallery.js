(() => {
  'use strict';
  const gallery = document.querySelector('.gallery-grid');
  if (!gallery || gallery.dataset.ready) return;
  gallery.dataset.ready = 'true';
  const items = [...gallery.querySelectorAll('.gallery-item')];
  const filters = document.querySelector('.gallery-filters');
  const results = document.getElementById('gallery-results');
  const dialog = document.getElementById('gallery-viewer');
  const image = document.getElementById('viewer-image');
  const caption = document.getElementById('viewer-caption');
  const textJob = document.getElementById('viewer-text');
  let visible = items.slice(), current = 0, trigger = null;
  if (filters) {
    filters.hidden = false;
    filters.addEventListener('click', e => {
      const button = e.target.closest('[data-gallery-filter]');
      if (!button) return;
      const filter = button.dataset.galleryFilter;
      filters.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
      visible = items.filter(item => filter === 'all' || item.dataset.category === filter);
      items.forEach(item => { item.hidden = !visible.includes(item); });
      results.textContent = visible.length + (visible.length === 1 ? ' project' : ' projects') + ' · Select a photo to enlarge it.';
    });
  }
  if (!dialog || typeof dialog.showModal !== 'function') return;
  function show(index) {
    if (!visible.length) return;
    current = (index + visible.length) % visible.length;
    const item = visible[current], link = item.querySelector('[data-gallery-image]');
    image.src = link.href;
    image.alt = link.querySelector('img').alt;
    caption.textContent = link.dataset.caption + ' (' + (current+1) + ' of ' + visible.length + ')';
    const job = item.querySelector('figcaption strong')?.textContent.trim() || 'cleanup';
    if (textJob) textJob.href = 'sms:+13073494694?body=' + encodeURIComponent('Hi Wind River Renewal, I am looking for a quote for a job similar to the ' + job.toLowerCase() + ' in your gallery. My location is _____.');
  }
  gallery.addEventListener('click', e => {
    const link = e.target.closest('[data-gallery-image]');
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) return;
    const index = visible.indexOf(link.closest('.gallery-item'));
    if (index < 0) return;
    e.preventDefault();
    trigger = link;
    show(index);
    dialog.showModal();
    dialog.querySelector('.viewer-close').focus();
  });
  dialog.querySelector('.viewer-close').addEventListener('click', () => dialog.close());
  document.getElementById('viewer-prev').addEventListener('click', () => show(current-1));
  document.getElementById('viewer-next').addEventListener('click', () => show(current+1));
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(current-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); show(current+1); }
  });
  dialog.addEventListener('close', () => { if (trigger?.isConnected) trigger.focus(); });
})();
