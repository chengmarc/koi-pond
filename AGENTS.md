# Koi Pond

## Release status

A version moves from left to right. Checked on 2026-12-29; update the table at every step.

| Store            | 📁 In this folder | 📤 Submitted | 🌍 Public |
| ---------------- | ----------------- | ------------ | --------- |
| Chrome Web Store | 1.1.1             | 1.1.1        | 1.1.0     |
| Edge Add-ons     | 1.1.1             | 1.1.1        | 1.0.0     |
| Firefox Add-ons  | 1.1.1             | 1.1.1        | 1.1.0     |

- 1.1.1: the store name and summary, the popup's notes and the dragon koi's banner in each language rewritten to read as
  native, not as translated English.
- 1.1.0 isn't tagged, by the user's decision.

## To release

1. Set the version in `packaging/manifest.json`, then run `python packaging/build.py`.
2. Check the Firefox package with `npx addons-linter build/firefox`. Three warnings are expected: two for `offscreen`, one
   for Firefox for Android.
3. Try `build/chrome/` (Load unpacked) and `build/firefox/` (`about:debugging`, Load Temporary Add-on): the popup,
   Alt+Shift+K, the permission prompt, switching tabs, and the dragon koi.
4. If the look changed, run `python promo/generator/render.py`, and commit what it changes in `src/site/`.
5. Upload the zips in `dist/`: the Chrome one to Chrome and Edge, the Firefox one to Firefox. Each store's fields are in
   `promo/listing/`, the images in `promo/out/store/`. Chrome and Edge take screenshots per language
   (`promo/out/store/<language>/`, words in `promo/generator/i18n.json`); Firefox takes one set, with captions per language.
6. Update the table above.

The dragon koi is rare. To see it every time, run `chrome.storage.local.set({ dragon: 'always' })` in the extension's
console; `chrome.storage.local.remove('dragon')` puts the luck back.

A push to main publishes the website. Everything in `src/site/` is then at `https://koi-pond.chengmarc.com/site/`, for posts
elsewhere.

## When the release package changes

If a change alters what ships in `dist/` (the extension zips) and the current version has already been
released or submitted to a store:

1. Bump the version, in `packaging/manifest.json`.
2. Mark the new version as unreleased, in the table above.

If the current version is already marked unreleased, don't bump again; add the change to its notes. `dist/site/` is the
website, not a release: a change only there needs no bump. Never rebuild a released version's package from changed code
under the same number.

## Order of languages

Wherever they are listed: English, Spanish, French, Portuguese, German, Russian, Chinese, Japanese (the user's order).
The site's language menu and sitemap follow `src/extension/i18n.js`.

## To do

- **SEO.** Aim for organic discovery without outreach. Direction agreed with the user on 2026-12-21: see "SEO
  direction" below.
- **Outreach.** Find YouTubers and other content creators who might cover Koi Pond, and draft a message to each. The
  agent drafts the contact list and the messages; the user reviews and sends them. Nothing goes out without the
  user's approval.

## PRs

To awesome lists. Checked on 2026-12-29; update the table when one changes. Nothing is submitted without the user's
approval, and commits, PRs and issues there carry no Claude attribution, by the user's decision.

| List | PR | Status |
|---|---|---|
| scriptex/awesome-useless-websites | #79 | ✅ Merged 2026-12-25 |
| xyNNN/awesome-chrome (Fun) | #381 | ⏳ Open since 2026-12-25; the maintainer will merge it once its conflict is resolved (asked 2026-12-26) |

- Skipped: gendotnew/chrome-extensions and themeselection/best-chrome-extensions (over 100 open PRs each, nothing
  merged since March 2026), and lists that only take open source.

## SEO direction

Agreed with the user on 2026-12-21. The same research and principles as Home Page OS apply (see
`../home-page-os/AGENTS.md`, "SEO direction": what Google's 2026 guidance rewards, scaled content abuse, skip
`llms.txt` and FAQ markup, measure in Search Console before guessing). The user prefers discussing direction over a
fixed checklist.

### Positioning

1. **Zen and Japanese garden culture, for Westerners who like Japanese or East Asian culture.** The lead. The site's
   look (shoji frame, vertical Japanese, the 登竜門 dragon koi) already says this. Quality is the edge: the closest
   rival's visuals are far weaker.
2. **Fish for cats to watch.** Secondary, never the lead. Real search demand and very shareable; the site and listing
   already say "If you have a cat, try very big."
3. **A screen pet.** Crowded; a supporting word at most.

### Competitors (as of 2026-12)

- **Fish over the page:** Fish Around (fisharound.app, its own site; lets people add their own fish images) is the
  main rival. Koi-Zen (koi in tabs now and then; its store listing carries a "Flag concern" notice).
- **Koi on the new tab page:** PondTab, Koi Pond Simulator (its name competes for searches of ours), ascii-koi.
- **Screen pets:** Pet Fish, Fishtank, Tabquarium, cat pets such as Meow, The Cat Pet.

### Done on 2026-12-21

- Title and description led by the Japanese koi pond; `og:site_name`, `alternateName`, the author's profiles in the
  structured data; keywords tag removed; `src/site/robots.txt` with a `Sitemap:` line and a sitemap.
- README rewritten to lead with the stores. An AI search summary had described Koi Pond as something you "load
  unpacked… rather than a store release", because the README opened with developer instructions: AI answers read
  READMEs, so keep the README's first screen about installing from the stores.

### Language pages and the phone page (2026-12-21)

- `packaging/build_site.py` builds `dist/site/` (not in git), which the Worker serves: `/`, `/es/`, `/fr/`,
  `/pt-BR/`, `/de/`, `/ru/`, `/zh-CN/`, `/ja/`, each with its words, title, description, canonical and `hreflang` in the
  HTML, plus `sitemap.xml`, and only the files the site uses (this replaced `src/.assetsignore`). Workers Builds runs
  it before deploying (build command `python3 packaging/build_site.py`).
- `src/site/index.html` is the one page, in English. Each word a visitor reads names its key (`data-i18n`,
  `data-i18n-html`, `data-i18n-<attribute>`). The site's own words in the other languages are in
  `src/site/i18n.json`; the fish panel's are the extension's (`src/extension/i18n.js`). A key missing for a language
  stops the build. The Japanese written into the design (the vertical lines, the rail, the 登竜門 seal) stays
  Japanese in every language. On `/ja/`, `word-break: auto-phrase` keeps Japanese lines from breaking inside words.
- **`/` goes to the visitor's language, by the user's decision (2026-12-29):** a short script at the top of the English
  page (`ROUTE` in `packaging/build_site.py`) follows the language last chosen in the menu, else the browser's. The
  other addresses never redirect, and choosing English in the menu stays English. Google's crawler asks in English, so
  it still sees `/` in English, and `hreflang` leads it to the rest.
- **On a phone the site is a page about the extension, by the user's decision:** the koi swim, but a tap doesn't feed
  them (`site.js` stops it before `koi.js`), the panel is hidden, and the hero says it's for Chrome and Edge on a
  computer.

### Open

- The dragon koi's banner on the site stays in English: the site doesn't load the extension's `i18n.js`.
