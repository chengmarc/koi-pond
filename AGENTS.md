# Koi Pond

## Release status

A version moves from left to right. Checked on 2026-12-31; update the table at every step.

| Store            | 📁 In this folder | 📤 Submitted | 🌍 Public |
| ---------------- | ----------------- | ------------ | --------- |
| Chrome Web Store | 1.1.1             | 1.1.1        | 1.1.1     |
| Edge Add-ons     | 1.1.1             | 1.1.1        | 1.0.0     |
| Firefox Add-ons  | 1.1.1             | 1.1.1        | 1.1.1     |

**Before changing what ships in `dist/`** (the extension zips), look at the version in this folder:

- **Released or submitted anywhere:** bump it in `packaging/manifest.json`, and mark the new one as unreleased in the table.
- **Marked unreleased:** don't bump again; add the change to its notes.

Never rebuild a released version's package from changed code under the same number.

The website (koi-pond.chengmarc.com) isn't part of a release and needs no bump: every push to main publishes it.

## To do

- **Outreach.** Find YouTubers and other content creators who might cover Koi Pond, and draft a message to each. The
  agent drafts the contact list and the messages; the user reviews and sends them. Nothing goes out without the
  user's approval.
- **Awesome lists.** [awesome-lists.md](promo/awesome-lists.md) has our PRs and what each is waiting for. Nothing is submitted
  without the user's approval, and nothing there carries Claude attribution, by the user's decision.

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
6. Update the table at the top.

The dragon koi is rare. To see it every time, run `chrome.storage.local.set({ dragon: 'always' })` in the extension's
console; `chrome.storage.local.remove('dragon')` puts the luck back.

## Where things are

| Folder | What's in it | Careful |
|---|---|---|
| `src/extension/` | Only the extension's: the popup, the background script and its words (`i18n.js`) | |
| `src/shared/` | What the extension and the website both use: the koi, the fish, the panel, the sound and the fonts | A change here usually changes what ships |
| `src/site/` | Only the website's: one page in English, and its words in the other languages (`i18n.json`) | Posts elsewhere can show its files, at `https://koi-pond.chengmarc.com/site/`: moving one breaks them |
| `packaging/` | The manifest, the builds, and the store name and summary in each language (`_locales/`) | |
| `promo/listing/` | Each store's fields and texts | `PRIVACY.md` can't move: the listings link to it |
| `promo/generator/` | What draws the images and the video | |
| `promo/out/` | What's uploaded by hand | Not in git: `render.py` makes the images again |

Files made by a script, and by which one, are listed in `.gitattributes`: never edit those by hand.

## How the website works

`packaging/build_site.py` builds `dist/site/`, a page for each language; the top of the script says how. Decided:

- **`/` goes to the visitor's language, by the user's decision (2026-12-29):** the one last chosen in the menu, else the
  browser's. The other addresses never redirect, and choosing English in the menu stays English. Google's crawler asks in
  English, so it still sees `/` in English, and `hreflang` leads it to the rest.
- **On a phone it's a page about the extension, by the user's decision:** the koi swim, but a tap doesn't feed them
  (`site.js` stops it before `koi.js`), the panel is hidden, and the hero says it's for Chrome and Edge on a computer.
- **The Japanese in the design stays Japanese in every language:** the vertical lines, the rail and the 登竜門 seal.
- **A word missing for a language stops the build.** The fish panel's words are the extension's.
- **Open:** the dragon koi's banner stays in English there, as the site doesn't load the extension's `i18n.js`.

## Order of languages

Wherever they are listed, in the user's order: English, Spanish, French, Portuguese, German, Russian, Chinese, Japanese.
The site's language menu and sitemap follow `src/extension/i18n.js`.

## SEO direction

Aim for organic discovery without outreach, as agreed with the user, who prefers discussing direction over a fixed
checklist.

### Principles

- **Stand out by what others using AI can't copy,** not by volume: the koi themselves, and how they look.
- **Few, genuinely useful pages.** Google penalizes mass-made "X vs Y" and "alternatives" pages, and pages for every variant of a
  search.
- **Skip** `llms.txt` and FAQ markup, which do nothing on Google now, the keywords meta tag, and made-up ratings.
- **Measure, then change:** decide from Search Console's data rather than guessing.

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

### README

Keep its first screen about installing from the stores. AI answers read READMEs: when ours opened with developer
instructions, one described Koi Pond as something you "load unpacked… rather than a store release".
