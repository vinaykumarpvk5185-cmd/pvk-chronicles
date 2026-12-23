# PVK Chronicles — Issue #001

An interactive, comic-book-inspired personal portfolio for Pudi Vinay Kumar.

## Run locally

1. Keep `index.html`, `style.css`, `script.js`, and the `assets` folder together.
2. Open `index.html` directly, or use VS Code Live Server for a smoother local workflow.
3. The site is static and does not require Node.js, a build step, a backend, or secret keys.

## Files

- `index.html` — semantic page structure and the comic chapters.
- `style.css` — paper/ink visual system, responsive layouts, themes and interaction styling.
- `config.js` — the single source of truth for personal details, theme palettes, skills, profile facts and real projects.
- `script.js` — theme persistence, intro, navigation, skills explorer and interactions.
- `content.js` — profile terminal, project case files and accessible horizontal content strips.
- `assets/photo.jpg` — supplied portrait.

## Interaction guide

- **Comic pointer:** On desktop devices with a fine pointer, a custom comic starburst follows the mouse. It becomes a labelled marker over links and buttons. Touch devices keep their native pointer behaviour.
- **Impact clicks:** A short POW/BAM/ZAP burst appears on deliberate desktop clicks on links and buttons.
- **Panel tilt:** Chapter cards and selected story panels respond subtly to mouse movement.
- **Speech reactions:** Hover over or keyboard-focus panels with a speech note to reveal a short comic-style reaction.
- **Chapter page turns:** Navigating between hash-linked chapters, including browser back/forward, triggers a layered ink/red/paper wipe with the destination chapter title. The underlying links remain ordinary anchors, so direct chapter URLs continue to work.
- **Reduced motion:** When the operating system requests reduced motion, decorative cursor, click and page-turn effects are disabled. Navigation and content remain available.
- **Theme:** Light/dark preference is stored locally in the browser.

## Update your information

The `window.PVK_CONFIG` object in `config.js` is the single source of truth for your name, role, education, email, profile links, facts, skills and projects. Update your information there. `script.js` and `content.js` both read this same configuration.

## Add projects later

The Inventions / Workbench section in `index.html` is reserved for genuine project case studies. When adding a project, include its real title, problem, your contribution, technologies and a working repository or live URL. Do not publish placeholder outcomes as achievements.

## Deploy

This is a static website. For a ZIP-based static host, upload this project's contents with `index.html` at the archive root. Keep the `assets` directory beside `index.html` so `assets/photo.jpg` and `assets/hero-comic.jpg` resolve correctly. For a folder-based host, upload the complete `pvk-chronicles-final-corrected` folder.

## Motion edition

- **Scroll reveals** (`motion.js`, `motion.css`): each chapter has its own effect. The cover waits for the intro, which can be skipped.
- **Page turns:** ink wipe (cover and origin), fold (character), halftone (work), stamp (contact).
- **Also:** chapter and progress tag, cursor trail and labels, three burst shapes (three on screen at most), speech notes on touch screens.
- **Reduced motion:** reveals, page turns, trail and tilt are off and content shows at once.
- **Speed:** edit `--m-fast`, `--m-base` and `--m-step` at the top of `motion.css`. Page-turn timing is in `style.css`.
- **New chapter:** add a `page-section` with an id, a nav link with `data-chapter-link`, the id in `chapterSections` and `chapterTitles` in `script.js`, and reveal rows in `motion.js`.
- Keep `motion.css` and `motion.js` beside `index.html`.

## Reference edition

- Chapters: Cover, Origin, Character, Lab, Journal, Team Up.
- `config.js`: the `projects` array is the single place to add real work. Fill it with genuine project details to replace the empty lab with a selectable strip and case files.
- Journal entries are plain HTML in `index.html` (`journal-entry`); the moving cards are built from them.
- Moving strips pause on hover, focus, touch or the button, and stay still with reduced motion.
- No music, film section or resume download: none were supplied.


## Maintenance fixes in this edition

- Personal information, profile facts, skills, colour palettes and projects are centralized in `config.js`; there is no separate `window.PVK` content configuration.
- Horizontal strips run one animation frame loop only while the strip is visible, overflows horizontally, the page is visible, and reduced motion is not enabled. They stop when those conditions no longer apply and resume when appropriate.
- `og:url` and `og:image` are intentionally omitted until the final public domain is known. After publishing, add absolute URLs for both. For example: `<meta property="og:url" content="https://YOUR-PUBLISHED-DOMAIN/">` and `<meta property="og:image" content="https://YOUR-PUBLISHED-DOMAIN/assets/hero-comic.jpg">`. Social preview crawlers need public absolute URLs.

## Final edition

- `assets/hero-comic.jpg` is your own photo processed locally (background cut out, cel shading, ink, red and blue light, webs). It is not AI-generated artwork. `assets/photo.jpg` is unchanged.
- `final.css`: red and blue cover styling, pointer graphic and accents.
- No hosting domain is assumed. Configure the final `og:url` and `og:image` values only after choosing and publishing to the actual domain.
