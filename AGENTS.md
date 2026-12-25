# Koi Pond

## Release status

1.1.0 is unreleased: `packaging/manifest.json` says 1.1.0, but it hasn't been
zipped, tagged or uploaded to the stores yet. 1.0.0 is the version on the
Chrome Web Store and Edge Add-ons. 1.1.0 is also the first version for Firefox Add-ons: built and tested, not submitted.
See `docs/RELEASING.md` for the release steps.

## To do

- **Awesome lists.** Open PRs adding Koi Pond to relevant awesome lists.
- **SEO.** Aim for organic discovery without outreach. Direction agreed with the user on 2026-12-21: see "SEO
  direction" below.
- **Outreach.** Find YouTubers and other content creators who might cover Koi Pond, and draft a message to each. The
  agent drafts the contact list and the messages; the user reviews and sends them. Nothing goes out without the
  user's approval.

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
  structured data; keywords tag removed; `src/robots.txt` with a `Sitemap:` line and `src/sitemap.xml`.
- README rewritten to lead with the stores. An AI search summary had described Koi Pond as something you "load
  unpacked… rather than a store release", because the README opened with developer instructions: AI answers read
  READMEs, so keep the README's first screen about installing from the stores.

### Language pages and the phone page (2026-12-21)

- `packaging/build_site.py` builds `dist/site/` (not in git), which the Worker serves: `/`, `/zh-CN/`, `/es/`,
  `/ja/`, `/de/`, `/fr/`, `/pt-BR/`, `/ru/`, each with its words, title, description, canonical and `hreflang` in the
  HTML, plus `sitemap.xml`, and only the files the site uses (this replaced `src/.assetsignore`). Workers Builds runs
  it before deploying (build command `python3 packaging/build_site.py`).
- `src/index.html` is the one page, in English. Each word a visitor reads names its key (`data-i18n`,
  `data-i18n-html`, `data-i18n-<attribute>`). The site's own words in the other languages are in
  `src/site/i18n.json`; the fish panel's are the extension's (`src/extension/i18n.js`). A key missing for a language
  stops the build. The Japanese written into the design (the vertical lines, the rail, the 登竜門 seal) stays
  Japanese in every language. On `/ja/`, `word-break: auto-phrase` keeps Japanese lines from breaking inside words.
- **On a phone the site is a page about the extension, by the user's decision:** the koi swim, but a tap doesn't feed
  them (`site.js` stops it before `koi.js`), the panel is hidden, and the hero says it's for Chrome and Edge on a
  computer.

### Open

- The dragon koi's banner on the site stays in English: the site doesn't load the extension's `i18n.js`.
- The site and README don't mention Firefox until its listing is live (docs/RELEASING.md, "To fill in").
