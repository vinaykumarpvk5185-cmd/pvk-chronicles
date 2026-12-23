'use strict';
/* One scroll-reveal system for all chapters. To add a chapter, add [selector, effect] rows. */
(() => {
  document.querySelectorAll('[data-speech]').forEach(el => {
    const note = document.createElement('span');
    note.className = 'touch-bubble';
    note.textContent = el.dataset.speech;
    el.append(note);
  });
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const PLAN = [
    ['.issue-strip, .section-topline, .section-back, .final-strip', 'rule'],
    ['.hero-name > span', 'land'], ['.art-frame', 'wipe'], ['.hero-bubble, .art-sticker', 'pop'],
    ['.hero-role, .hero-deck, .hero-actions, .character-fact-box, .process-strip > div', 'rise'],
    ['.chapter-heading h2, .origin h2, .character h2, .inventions h2', 'slide'],
    ['.chapter-card, .mini-panel', 'deal'], ['.chapter-stamp', 'stamp'],
    ['.origin-side-note, .origin-quote, .contact-burst', 'pop'],
    ['.origin-main', 'mask'], ['.character-board', 'dossier'], ['.case-file', 'classified'],
    ['.journal h2', 'slide'], ['.journal-entry', 'mask'], ['.terminal, .timeline li', 'rise'], ['.contact h2', 'slam'], ['.contact-panel', 'page']
  ];
  const items = [];
  PLAN.forEach(([selector, fx]) => document.querySelectorAll(selector).forEach(el => {
    el.dataset.fx = fx; el.classList.add('m-wait'); items.push(el);
  }));

  function reveal(el, order = 0) {
    if (!el.classList.contains('m-wait')) return;
    el.style.setProperty('--d', `calc(var(--m-step) * ${Math.min(order, 4)})`);
    el.classList.replace('m-wait', 'm-play');
    if (el.matches('.comic-panel')) {
      const ink = document.createElement('i');
      ink.className = 'm-ink'; ink.setAttribute('aria-hidden', 'true');
      ink.addEventListener('animationend', () => ink.remove());
      el.append(ink);
    }
    /* Release the element afterwards so hover and tilt behave normally. */
    el.addEventListener('animationend', function done(e) {
      if (e.target === el) { el.classList.remove('m-play'); el.removeEventListener('animationend', done); }
    });
  }
  const observer = new IntersectionObserver(entries => {
    entries.filter(e => e.isIntersecting).forEach((e, i) => { reveal(e.target, i); observer.unobserve(e.target); });
  }, { threshold: .08 });
  document.addEventListener('focusin', e => { const el = e.target.closest('.m-wait'); if (el) reveal(el); });

  /* The cover waits for the skippable intro to close. */
  const start = () => items.forEach(el => observer.observe(el));
  const intro = document.getElementById('intro');
  if (!intro || intro.hidden) start();
  else new MutationObserver((_, watcher) => { if (intro.hidden) { watcher.disconnect(); start(); } })
    .observe(intro, { attributes: true, attributeFilter: ['hidden'] });
})();
