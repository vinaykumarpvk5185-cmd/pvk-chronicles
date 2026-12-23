'use strict';

/* Shared profile and design data lives in config.js. */
const SITE_CONFIG = window.PVK_CONFIG;
if (!SITE_CONFIG) throw new Error('PVK configuration did not load. Check that config.js is included before script.js.');

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
const root = document.documentElement;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
document.body.classList.add('js-enabled');

function replay(el) {
  if (!el || reducedMotion.matches) return;
  el.classList.remove('m-swap');
  void el.offsetWidth;
  el.classList.add('m-swap');
}

/* Theme */
const themeButton = $('#theme-toggle');
const themeMeta = $('meta[name="theme-color"]');
function setTheme(theme, persist = true) {
  const value = theme === 'dark' ? 'dark' : 'light';
  root.dataset.theme = value;
  const palette = SITE_CONFIG.palettes[value];
  Object.entries(palette).forEach(([key, color]) => {
    const cssName = key.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);
    root.style.setProperty(`--${cssName}`, color);
  });
  if (themeButton) {
    const next = value === 'dark' ? 'light' : 'dark';
    themeButton.setAttribute('aria-label', `Switch to ${next} theme`);
    themeButton.title = `Switch to ${next} theme`;
    $('.theme-label', themeButton).textContent = value === 'dark' ? 'DAY MODE' : 'NIGHT MODE';
    $('.theme-icon', themeButton).textContent = value === 'dark' ? '☼' : '◐';
  }
  if (themeMeta) themeMeta.content = value === 'dark' ? '#201f20' : '#f4ecd9';
  if (persist) {
    try { localStorage.setItem(SITE_CONFIG.themeStorageKey, value); } catch (_) { /* Storage may be disabled. */ }
  }
}
let initialTheme = root.dataset.theme || 'light';
try { initialTheme = localStorage.getItem(SITE_CONFIG.themeStorageKey) || initialTheme; } catch (_) { /* Keep the detected theme. */ }
setTheme(initialTheme, false);
themeButton?.addEventListener('click', () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'));

/* Optional intro: first visit only, never forced for deep links or reduced motion. */
const intro = $('#intro');
const skipIntroButton = $('#skip-intro');
const replayIntroButton = $('#replay-intro');
let introTimer = 0;
function finishIntro() {
  if (!intro || intro.hidden) return;
  const replayWasFocused = document.activeElement === replayIntroButton;
  window.clearTimeout(introTimer);
  intro.classList.add('is-leaving');
  document.body.classList.remove('intro-open');
  try { sessionStorage.setItem(SITE_CONFIG.introStorageKey, 'yes'); } catch (_) { /* Intro still works without storage. */ }
  window.setTimeout(() => {
    intro.hidden = true;
    intro.setAttribute('aria-hidden', 'true');
    intro.classList.remove('is-leaving');
    if (replayWasFocused) replayIntroButton?.focus({ preventScroll: true });
    else $('#main')?.focus({ preventScroll: true });
  }, reducedMotion.matches ? 0 : 310);
}
function showIntro() {
  if (!intro) return;
  window.clearTimeout(introTimer);
  intro.hidden = false;
  intro.setAttribute('aria-hidden', 'false');
  intro.classList.remove('is-leaving');
  document.body.classList.add('intro-open');
  skipIntroButton?.focus({ preventScroll: true });
  if (!reducedMotion.matches) introTimer = window.setTimeout(finishIntro, 1750);
}
skipIntroButton?.addEventListener('click', finishIntro);
replayIntroButton?.addEventListener('click', showIntro);
if (intro && !reducedMotion.matches && (!location.hash || location.hash === '#cover')) {
  let introSeen = false;
  try { introSeen = sessionStorage.getItem(SITE_CONFIG.introStorageKey) === 'yes'; } catch (_) { /* Show only for this page load. */ }
  if (!introSeen) showIntro();
}

/* Mobile chapter directory */
const menuToggle = $('#menu-toggle');
const chapterNav = $('#chapter-nav');
function closeMenu(returnFocus = false) {
  if (!menuToggle || !chapterNav) return;
  menuToggle.setAttribute('aria-expanded', 'false');
  menuToggle.setAttribute('aria-label', 'Open chapter directory');
  chapterNav.classList.remove('is-open');
  if (returnFocus) menuToggle.focus();
}
menuToggle?.addEventListener('click', () => {
  const open = menuToggle.getAttribute('aria-expanded') !== 'true';
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Close chapter directory' : 'Open chapter directory');
  chapterNav?.classList.toggle('is-open', open);
});
$$('#chapter-nav a').forEach(link => link.addEventListener('click', () => closeMenu(false)));
document.addEventListener('keydown', event => {
  if (intro && !intro.hidden && event.key === 'Tab') {
    event.preventDefault();
    skipIntroButton?.focus();
    return;
  }
  if (event.key === 'Escape') {
    if (intro && !intro.hidden) finishIntro();
    if (menuToggle?.getAttribute('aria-expanded') === 'true') closeMenu(true);
  }
});
document.addEventListener('click', event => {
  if (menuToggle?.getAttribute('aria-expanded') === 'true' && !chapterNav.contains(event.target) && !menuToggle.contains(event.target)) closeMenu(false);
});

/* Active chapter and reading progress. Hash navigation remains native, so direct links and browser back work. */
const chapterSections = ['cover', 'origin', 'character', 'inventions', 'journal', 'contact'].map(id => document.getElementById(id)).filter(Boolean);
const navLinks = $$('[data-chapter-link]');
function setActiveChapter(id) {
  navLinks.forEach(link => {
    if (link.dataset.chapterLink === id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  window.requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
}
if ('IntersectionObserver' in window) {
  const chapterObserver = new IntersectionObserver(entries => {
    entries.filter(entry => entry.isIntersecting).forEach(entry => setActiveChapter(entry.target.id === 'directory' ? 'cover' : entry.target.id));
  }, { rootMargin: '-45% 0px -54% 0px' });
  [...chapterSections, document.getElementById('directory')].forEach(section => section && chapterObserver.observe(section));
} else {
  setActiveChapter(location.hash.replace('#', '') || 'cover');
}

const progressBar = $('#reading-progress');
let scrollQueued = false;
function updateReadingProgress() {
  scrollQueued = false;
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const percent = maxScroll > 0 ? Math.min(100, Math.max(0, (window.scrollY / maxScroll) * 100)) : 0;
  if (progressBar) progressBar.style.width = `${percent}%`;
  const tag = $('#chapter-tag');
  const name = ($('.chapter-nav a[aria-current]')?.textContent || '00 COVER').trim();
  if (tag) {
    if (tag.dataset.name !== name) { tag.dataset.name = name; replay(tag); }
    tag.hidden = percent < 3;
    tag.textContent = `${name} · ${Math.round(percent)}%`;
  }
}
function onScroll() {
  if (scrollQueued) return;
  scrollQueued = true;
  window.requestAnimationFrame(updateReadingProgress);
}
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', onScroll);
updateReadingProgress();

/* Skills explorer: categories and topics are generated from SITE_CONFIG. */
const categoryTabs = $$('.skill-tabs [role="tab"]');
const skillPanel = $('#skill-panel');
const skillChips = $('#skill-chips');
const noteLabel = $('#note-label');
const noteCopy = $('#note-copy');
let selectedCategory = 'web';
function selectTopic(topic, button) {
  $$('.skill-chip', skillChips).forEach(chip => {
    const selected = chip === button;
    chip.classList.toggle('is-selected', selected);
    chip.setAttribute('aria-pressed', String(selected));
  });
  noteLabel.textContent = `FIELD NOTE / ${topic.name.toUpperCase()}`;
  noteCopy.textContent = topic.note;
  replay(noteCopy.parentElement);
}
function renderCategory(categoryKey, focusTab = false) {
  const category = SITE_CONFIG.skills[categoryKey];
  if (!category) return;
  selectedCategory = categoryKey;
  categoryTabs.forEach(tab => {
    const selected = tab.dataset.category === categoryKey;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
    if (selected) skillPanel.setAttribute('aria-labelledby', tab.id);
  });
  skillChips.replaceChildren();
  category.topics.forEach((topic, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'skill-chip';
    button.dataset.skill = topic.name;
    button.setAttribute('aria-pressed', 'false');
    const label = document.createElement('span');
    label.textContent = topic.name;
    const arrow = document.createElement('span');
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '↗';
    button.append(label, arrow);
    button.addEventListener('click', () => selectTopic(topic, button));
    skillChips.append(button);
    if (index === 0) selectTopic(topic, button);
  });
  replay(skillChips);
  if (focusTab) categoryTabs.find(tab => tab.dataset.category === categoryKey)?.focus();
}
categoryTabs.forEach(tab => tab.addEventListener('click', () => renderCategory(tab.dataset.category)));
$('.skill-tabs')?.addEventListener('keydown', event => {
  const keys = ['ArrowRight', 'ArrowLeft', 'Home', 'End'];
  if (!keys.includes(event.key)) return;
  event.preventDefault();
  const currentIndex = categoryTabs.indexOf(document.activeElement);
  let nextIndex = currentIndex;
  if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % categoryTabs.length;
  if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + categoryTabs.length) % categoryTabs.length;
  if (event.key === 'Home') nextIndex = 0;
  if (event.key === 'End') nextIndex = categoryTabs.length - 1;
  renderCategory(categoryTabs[nextIndex].dataset.category, true);
});
renderCategory(selectedCategory);

/* Career facts rotate on explicit user action; no simulated terminal commands. */
const factText = $('#fact-text');
const factCount = $('#fact-count');
const nextFactButton = $('#next-fact');
let factIndex = 0;
nextFactButton?.addEventListener('click', () => {
  factIndex = (factIndex + 1) % SITE_CONFIG.facts.length;
  factText.textContent = SITE_CONFIG.facts[factIndex];
  factCount.textContent = `FACT ${String(factIndex + 1).padStart(2, '0')} / ${String(SITE_CONFIG.facts.length).padStart(2, '0')}`;
});

/* Pointer depth is a small visual detail on fine pointers only. */
if (finePointer.matches && !reducedMotion.matches) {
  const heroFrame = $('.art-frame');
  const portraitImage = $('.portrait-wrap img');
  heroFrame?.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return;
    const rect = heroFrame.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - .5;
    const y = (event.clientY - rect.top) / rect.height - .5;
    portraitImage?.style.setProperty('--photo-x', `${x * -7}px`);
    portraitImage?.style.setProperty('--photo-y', `${y * -7}px`);
  });
  heroFrame?.addEventListener('pointerleave', () => {
    portraitImage?.style.setProperty('--photo-x', '0px');
    portraitImage?.style.setProperty('--photo-y', '0px');
  });

  $$('.chapter-card[data-tilt]').forEach(card => {
    card.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse') return;
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - .5;
      const y = (event.clientY - rect.top) / rect.height - .5;
      card.style.transform = `perspective(700px) rotateX(${y * -3.2}deg) rotateY(${x * 3.2}deg) translateY(-2px)`;
    });
    card.addEventListener('pointerleave', () => { card.style.transform = ''; });
  });
}

/* Honest copy feedback; mailto remains the primary contact path. */
const copyEmailButton = $('#copy-email');
const copyStatus = $('#copy-status');
async function copyEmail() {
  let copied = false;
  try {
    if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
    await navigator.clipboard.writeText(SITE_CONFIG.email);
    copied = true;
  } catch (_) {
    const field = document.createElement('textarea');
    field.value = SITE_CONFIG.email;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.append(field);
    field.select();
    try { copied = document.execCommand('copy'); } catch (_) { copied = false; }
    field.remove();
  }
  copyStatus.textContent = copied ? 'EMAIL COPIED — SEE YOU IN THE INBOX.' : 'COPY UNAVAILABLE — USE THE EMAIL LINK.';
}
copyEmailButton?.addEventListener('click', copyEmail);

/* Branded portrait fallback if the image file is removed or renamed. */
const portrait = $('.portrait-wrap img');
portrait?.addEventListener('error', () => {
  const frame = portrait.closest('.portrait-wrap');
  frame?.classList.add('photo-missing');
  portrait.hidden = true;
});

const year = $('#current-year');
if (year) year.textContent = new Date().getFullYear();

/* --------------------------------------------------------------------------
 * PVK COMIC INTERACTION SUITE
 * Custom comic pointer, impact clicks, speech reactions and chapter page turns.
 * All effects are decorative enhancements: native links and hash navigation
 * remain intact, and reduced-motion/touch users retain a calm, usable interface.
 * -------------------------------------------------------------------------- */

const pageTurn = $('#page-turn');
const turnTitle = $('#turn-title');
const turnIssue = $('#turn-issue');
let pageTurnTimer = 0;
const chapterTitles = {
  cover: ['00', 'THE COVER'],
  directory: ['INDEX', 'CHAPTER DIRECTORY'],
  origin: ['01', 'ORIGIN STORY'],
  character: ['02', 'CHARACTER FILE'],
  inventions: ['03', "INVENTOR'S CORNER"],
  journal: ['04', 'THE JOURNAL'],
  contact: ['05', 'TEAM-UP FINALE']
};

function playChapterTurn(hash) {
  if (!pageTurn || reducedMotion.matches) return;
  const chapterId = (hash || '').replace(/^#/, '');
  const chapter = chapterTitles[chapterId];
  if (!chapter) return;

  window.clearTimeout(pageTurnTimer);
  turnIssue.textContent = `PVK CHRONICLES / ${chapter[0]}`;
  turnTitle.textContent = chapter[1];
  pageTurn.dataset.style = { character: 'fold', inventions: 'dots', journal: 'fold', contact: 'stamp' }[chapterId] || 'ink';
  pageTurn.classList.remove('is-active');
  // Restart the short panel-sweep animation for consecutive chapter changes.
  void pageTurn.offsetWidth;
  pageTurn.classList.add('is-active');
  pageTurnTimer = window.setTimeout(() => pageTurn.classList.remove('is-active'), 1020);
}

// hashchange preserves normal anchor links, direct URLs and browser back/forward.
window.addEventListener('hashchange', () => playChapterTurn(window.location.hash));

/* Comic pointer: an original burst-shaped pointer with a delayed ink trail. */
const comicCursor = $('#comic-cursor');
const cursorLabel = $('#cursor-label');
const speechReaction = $('#speech-reaction');
let pointerTargetX = -100;
let pointerTargetY = -100;
let pointerCurrentX = -100;
let pointerCurrentY = -100;
let cursorFrame = 0;
let lastSpeechTarget = null;

const canUseComicCursor = finePointer.matches && !reducedMotion.matches && Boolean(comicCursor);
if (canUseComicCursor) {
  document.body.classList.add('comic-cursor-enabled');
  comicCursor.classList.add('is-hidden');

  const trail = document.createElement('i');
  trail.className = 'cursor-trail';
  trail.setAttribute('aria-hidden', 'true');
  document.body.append(trail);
  let trailX = -100;
  let trailY = -100;

  function animateComicCursor() {
    cursorFrame = 0;
    pointerCurrentX += (pointerTargetX - pointerCurrentX) * .24;
    pointerCurrentY += (pointerTargetY - pointerCurrentY) * .24;
    comicCursor.style.transform = `translate3d(${pointerCurrentX - 17}px, ${pointerCurrentY - 17}px, 0)`;
    const distance = Math.hypot(pointerTargetX - pointerCurrentX, pointerTargetY - pointerCurrentY);
    trailX += (pointerTargetX - trailX) * .12;
    trailY += (pointerTargetY - trailY) * .12;
    trail.style.transform = `translate3d(${trailX - 4}px, ${trailY - 4}px, 0)`;
    if (distance > .45 || Math.hypot(pointerTargetX - trailX, pointerTargetY - trailY) > .6) cursorFrame = requestAnimationFrame(animateComicCursor);
  }

  function placeSpeechReaction(target, x, y) {
    if (!speechReaction || !target) return;
    const message = target.dataset.speech;
    if (!message) return;
    if (lastSpeechTarget !== target || speechReaction.textContent !== message) {
      speechReaction.textContent = message;
      lastSpeechTarget = target;
    }
    const bubbleWidth = Math.min(220, window.innerWidth - 28);
    const left = Math.max(14, Math.min(window.innerWidth - bubbleWidth - 14, x + 20));
    const top = Math.max(76, Math.min(window.innerHeight - 90, y - 54));
    speechReaction.style.left = `${left}px`;
    speechReaction.style.top = `${top}px`;
    speechReaction.classList.add('is-visible');
  }

  function hideSpeechReaction() {
    speechReaction?.classList.remove('is-visible');
    lastSpeechTarget = null;
  }

  document.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return;
    pointerTargetX = event.clientX;
    pointerTargetY = event.clientY;
    if (!cursorFrame) cursorFrame = requestAnimationFrame(animateComicCursor);

    comicCursor.classList.remove('is-hidden');
    const underPointer = document.elementFromPoint(event.clientX, event.clientY);
    const interactive = underPointer?.closest('a, button, [role="button"], [data-cursor], .comic-panel');
    const nativeControl = underPointer?.closest('input, textarea, select, [contenteditable="true"]');
    comicCursor.classList.toggle('is-hovering', Boolean(interactive && !nativeControl));
    comicCursor.classList.toggle('is-hidden', Boolean(nativeControl));
    if (interactive && !nativeControl) {
      const label = interactive.matches('a[href^="mailto:"], [href="#contact"]') ? 'CONTACT'
        : interactive.dataset.cursor || (interactive.matches('a[href^="#"]') ? 'OPEN PANEL' : 'EXPLORE');
      cursorLabel.textContent = label;
    }

    const speechTarget = underPointer?.closest('[data-speech]');
    if (speechTarget) placeSpeechReaction(speechTarget, event.clientX, event.clientY);
    else hideSpeechReaction();
  }, { passive: true });

  document.addEventListener('pointerleave', event => {
    if (event.pointerType !== 'mouse') return;
    comicCursor.classList.add('is-hidden');
    hideSpeechReaction();
  });

  document.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') comicCursor.classList.remove('is-hidden');
  });

  // Keyboard focus receives the same speech notes without requiring a pointer.
  document.addEventListener('focusin', event => {
    const target = event.target.closest?.('[data-speech]');
    if (!target || !speechReaction) return;
    const rect = target.getBoundingClientRect();
    placeSpeechReaction(target, rect.left + Math.min(rect.width * .55, 180), rect.top + 10);
  });
  document.addEventListener('focusout', event => {
    if (!event.relatedTarget?.closest?.('[data-speech]')) hideSpeechReaction();
  });

  // A short, inked impact burst appears only for deliberate mouse clicks.
  const impactWords = ['POW!', 'BAM!', 'ZAP!'];
  document.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || reducedMotion.matches) return;
    const action = event.target.closest?.('a, button, [role="button"]');
    if (!action || action.hasAttribute('data-no-impact')) return;
    if (document.querySelectorAll('.comic-impact').length >= 3) return;
    comicCursor.classList.add('is-pressing');
    window.setTimeout(() => comicCursor.classList.remove('is-pressing'), 180);

    const impact = document.createElement('span');
    impact.className = 'comic-impact';
    impact.dataset.shape = Math.floor(Math.random() * 3);
    impact.setAttribute('aria-hidden', 'true');
    impact.textContent = impactWords[Math.floor(Math.random() * impactWords.length)];
    impact.style.left = `${event.clientX}px`;
    impact.style.top = `${event.clientY}px`;
    document.body.append(impact);
    window.setTimeout(() => impact.remove(), 560);
  }, true);
}

/* Panel tilt: chapter cards get a stronger response; story panels stay subtle. */
if (finePointer.matches && !reducedMotion.matches) {
  $$('[data-tilt]').forEach(panel => {
    if (panel.matches('.chapter-card')) return; // Existing cards already have their stronger tilt handler above.
    panel.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse') return;
      const rect = panel.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - .5;
      const y = (event.clientY - rect.top) / rect.height - .5;
      panel.style.transform = `perspective(900px) rotateX(${y * -1.25}deg) rotateY(${x * 1.25}deg)`;
    });
    panel.addEventListener('pointerleave', () => { panel.style.transform = ''; });
  });
}
