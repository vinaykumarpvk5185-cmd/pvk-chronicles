'use strict';
/* Behaviour for the profile console, project strip, and learning journal. */
(() => {
  const SITE_CONFIG = window.PVK_CONFIG;
  if (!SITE_CONFIG) throw new Error('PVK configuration did not load. Check config.js script order.');

  const $ = selector => document.querySelector(selector);
  const make = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text !== undefined && text !== null) node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const facts = Array.isArray(SITE_CONFIG.facts) ? SITE_CONFIG.facts : [];
  const projects = Array.isArray(SITE_CONFIG.projects) ? SITE_CONFIG.projects : [];

  /* Profile terminal: presentation only; it does not execute commands. */
  const terminal = $('.terminal');
  const factNode = $('#term-fact');
  const countNode = $('#term-count');
  const statusNode = $('#term-status');
  const nextButton = $('#term-next');
  const copyButton = $('#term-copy');
  let factIndex = 0;

  function showFact() {
    if (!factNode || !countNode || !facts.length) return;
    factNode.textContent = facts[factIndex];
    countNode.textContent = `FACT ${factIndex + 1} OF ${facts.length}`;
    document.querySelectorAll('#term-picks button').forEach((b, i) => b.setAttribute('aria-pressed', String(i === factIndex)));
  }

  nextButton?.addEventListener('click', () => {
    if (!facts.length) return;
    factIndex = (factIndex + 1) % facts.length;
    showFact();
  });

  copyButton?.addEventListener('click', async () => {
    if (!statusNode) return;
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(SITE_CONFIG.summary);
      statusNode.textContent = 'Profile copied.';
    } catch (_) {
      statusNode.textContent = 'Clipboard unavailable here. Use the profile links below.';
    }
  });

  facts.forEach((_, i) => {
    const pick = make('button', String(i + 1));
    pick.type = 'button';
    pick.setAttribute('aria-label', `Show fact ${i + 1}`);
    pick.addEventListener('click', () => { factIndex = i; showFact(); });
    $('#term-picks')?.append(pick);
  });
  showFact();
  if (terminal) terminal.hidden = false;

  /*
   * Efficient strip motion.
   * A single animation frame loop runs only while the strip is visible,
   * overflows horizontally, the document is visible, and motion is allowed.
   */
  function mover(strip) {
    if (!strip) return;

    const button = make('button', 'PAUSE STRIP', 'small-comic-button strip-pause');
    button.type = 'button';
    button.setAttribute('aria-controls', strip.id || '');
    button.setAttribute('aria-pressed', 'false');
    strip.after(button);

    let x = strip.scrollLeft;
    let direction = 1;
    let lastTime = 0;
    let idleUntil = 0;
    let paused = false;
    let hovered = false;
    let focused = false;
    let dragging = false;
    let inView = false;
    let frameId = 0;

    const hasOverflow = () => strip.scrollWidth - strip.clientWidth > 2;
    const held = () => hovered || focused || dragging;
    const canAnimate = () => inView && !paused && !held() && !reducedMotion.matches && !document.hidden && hasOverflow();

    function stop() {
      if (frameId) cancelAnimationFrame(frameId);
      frameId = 0;
      lastTime = 0;
    }

    function updateButton() {
      const available = hasOverflow() && !reducedMotion.matches;
      button.hidden = !available;
      button.textContent = paused ? 'RESUME STRIP' : 'PAUSE STRIP';
      button.setAttribute('aria-pressed', String(paused));
      button.disabled = !hasOverflow();
    }

    function tick(now) {
      frameId = 0;
      if (!canAnimate()) {
        x = strip.scrollLeft;
        return;
      }

      const max = Math.max(0, strip.scrollWidth - strip.clientWidth);
      const elapsed = lastTime ? Math.min(now - lastTime, 40) : 0;
      lastTime = now;

      /* If the visitor scrolled (swipe momentum, trackpad), wait instead of snapping back. */
      if (Math.abs(strip.scrollLeft - x) > 3) { x = strip.scrollLeft; idleUntil = now + 2500; }
      if (now < idleUntil) { frameId = requestAnimationFrame(tick); return; }

      /* Approximately 18px/second: enough to suggest motion without rushing. */
      x += direction * elapsed * 0.018;
      if (x >= max) { x = max; direction = -1; }
      if (x <= 0) { x = 0; direction = 1; }
      strip.scrollLeft = x;

      if (canAnimate()) frameId = requestAnimationFrame(tick);
    }

    function sync() {
      updateButton();
      if (canAnimate()) {
        if (!frameId) frameId = requestAnimationFrame(tick);
      } else {
        stop();
        x = strip.scrollLeft;
      }
    }

    button.addEventListener('click', () => {
      paused = !paused;
      sync();
    });

    strip.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse') hovered = true;
      sync();
    });
    strip.addEventListener('pointerleave', () => {
      hovered = false;
      dragging = false;
      x = strip.scrollLeft;
      sync();
    });
    strip.addEventListener('pointerdown', () => { dragging = true; sync(); });
    strip.addEventListener('pointerup', () => { dragging = false; x = strip.scrollLeft; sync(); });
    strip.addEventListener('pointercancel', () => { dragging = false; x = strip.scrollLeft; sync(); });
    strip.addEventListener('focusin', () => { focused = true; sync(); });
    strip.addEventListener('focusout', event => {
      if (!strip.contains(event.relatedTarget)) focused = false;
      sync();
    });
    strip.addEventListener('scroll', () => {
      if (held() || paused) x = strip.scrollLeft;
    }, { passive: true });

    const motionChange = () => sync();
    if (typeof reducedMotion.addEventListener === 'function') reducedMotion.addEventListener('change', motionChange);
    else reducedMotion.addListener?.(motionChange);

    document.addEventListener('visibilitychange', sync);
    window.addEventListener('resize', sync, { passive: true });

    if ('ResizeObserver' in window) {
      const resizeObserver = new ResizeObserver(sync);
      resizeObserver.observe(strip);
      strip.querySelectorAll('*').forEach(child => resizeObserver.observe(child));
    }

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        sync();
      }, { threshold: 0.05 });
      observer.observe(strip);
    } else {
      inView = true;
      sync();
    }

    sync();
  }

  /* Project case files are generated only from real entries in config.js. */
  const lab = $('#lab-strip');
  const detail = $('#lab-detail');

  function openProject(project) {
    if (!detail || !project) return;
    detail.replaceChildren(make('h3', project.title));

    if (project.image) {
      const image = make('img');
      image.src = project.image;
      image.alt = `${project.title} preview`;
      image.loading = 'lazy';
      detail.append(image);
    }

    const addBlock = (heading, value) => {
      if (!value || (Array.isArray(value) && !value.length)) return;
      detail.append(make('h4', heading));
      if (Array.isArray(value)) {
        const list = make('ul');
        value.forEach(item => list.append(make('li', item)));
        detail.append(list);
      } else {
        detail.append(make('p', value));
      }
    };

    addBlock('SUMMARY', project.summary);
    addBlock('TECHNOLOGY', project.stack);
    addBlock('CHALLENGE', project.challenge);
    addBlock('MY CONTRIBUTION', project.contribution);
    addBlock('KEY FEATURES', project.features);
    addBlock('OUTCOME', project.outcome);

    [['GITHUB', project.github], ['LIVE PROJECT', project.live]].forEach(([label, url]) => {
      if (!url) return;
      const link = make('a', `${label} ↗`, 'comic-button yellow-button');
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      detail.append(link);
    });

    detail.hidden = false;
  }

  if (lab && projects.length) {
    $('.case-file')?.setAttribute('hidden', '');
    const labTitle = $('#lab-title');
    if (labTitle) labTitle.textContent = 'PROJECT STRIP / SELECT A CASE FILE';
    lab.replaceChildren(...projects.map((project, index) => {
      const button = make('button', '', 'strip-card');
      button.type = 'button';
      button.append(
        make('span', `INVENTION #${String(index + 1).padStart(2, '0')}`),
        make('strong', project.title),
        make('small', project.summary || 'Open this project case file.')
      );
      button.addEventListener('click', () => openProject(project));
      return button;
    }));
    openProject(projects[0]);
  }

  mover(lab);

  /* Journal reel is derived from the real journal entries in index.html. */
  const journalReel = $('#journal-reel');
  if (journalReel) {
    document.querySelectorAll('.journal-entry').forEach((entry, index) => {
      const title = entry.querySelector('h3')?.textContent?.trim();
      if (!title) return;
      const button = make('button', '', 'strip-card');
      button.type = 'button';
      button.append(
        make('span', `SKETCHBOOK ${String(index + 1).padStart(2, '0')}`),
        make('strong', title),
        make('small', 'INSPECT ↓')
      );
      button.addEventListener('click', () => {
        const details = entry.querySelector('details');
        const summary = entry.querySelector('summary');
        if (details) details.open = true;
        entry.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'center' });
        summary?.focus({ preventScroll: true });
      });
      journalReel.append(button);
    });
    mover(journalReel);
  }
})();
