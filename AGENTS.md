# Koi Pond

## Release status

1.1.0 is unreleased: `packaging/manifest.json` says 1.1.0, but it hasn't been
zipped, tagged or uploaded to the stores yet. 1.0.0 is the version on the
Chrome Web Store and Edge Add-ons. See `docs/RELEASING.md` for the release steps.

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

### Open

- **Language pages**, as Home Page OS has (its `packaging/build_site.py`). The user wants to try. Unlike Home Page
  OS, the site's words aren't in an i18n table yet; the extension's are (`src/extension/i18n.js`).
- The site says "Click anywhere" on phones too, and doesn't tell phone visitors the extension is for computers.
- No Firefox build yet (also in docs/RELEASING.md, "To fill in").
