# Releasing the browser extension

```
src/                served at koi-pond.chengmarc.com
  index.html        the website's entry
  app-icon.svg      the koi icon, shared by the site, README, promo and icon renderer
  .assetsignore     keeps extension/ and the raw pond photo off the web
  site/             the website's own: site.css, site.js, popup.js, pond photos, badges, social preview
  shared/           used by both the extension and the site: panel.css, koi.js, sound.js, fish/, fonts/
  extension/        the extension's own: background.js, popup.html, popup.css, popup.js, i18n.js (its words, in eight languages), sound.html
packaging/
  manifest.json     MV3 manifest (Chrome/Edge)
  _locales/         the name, description and shortcut in each language src/extension/i18n.js has; the stores list languages from it
  build.py          stages src/extension/ and src/shared/ in build/ and zips it into dist/
  paint_fish.py     paints src/shared/fish/, the koi and their food, with paint_fish.js
  render_icons.py   renders icons/ and Edge's store logo from src/app-icon.svg
  icons/            16/32/48/128 px
promo/
  generator/        render.py renders every image below: the real koi.js on
                    Google's home page, opened live, laid out by
                    shots.html, promo.html and portfolio.html
                    pond.py makes the website's src/site/pond-*.webp from
                    src/site/pond.webp, the photo behind them all
                    video.py records the site in use, the same frames every run

  listing/
    LISTING.md      every store dashboard field, per store
    PRIVACY.md      privacy policy (linked from the store listings)
  out/              generated images; not in git
    chrome/         the Chrome Web Store's screenshots and promo tiles: koi on Google's home page
    edge/           Edge Add-ons': koi on page.html, ours, with no browser around it; and logo-300x300.png
    social-preview.png  uploaded in the repo's Settings
    portfolio.png   a square tile for a job profile's portfolio
    video/          koi-pond.mp4, the site in use, and poster.png, one frame of it
docs/RELEASING.md        this file
src/site/social-preview.png  the social preview again, for the README and the site's link preview
```

## Build

The icons are committed, not built, so first check they still match their source: `git status` should show no change to them.

```
pip install playwright && playwright install chromium
python packaging/render_icons.py
git status packaging/icons
python packaging/build.py
```

Produces `dist/koi-pond-chrome-<version>.zip` (Chrome Web Store and Edge Add-ons). Bump `version` in `packaging/manifest.json` before each store upload.

## Test locally

Open `chrome://extensions` (or `edge://extensions`), turn on Developer mode, click **Load unpacked** and pick `build/chrome/`. After a change, run `build.py` again and reload the extension there.

After a change to how the koi look, refresh the images with `python promo/generator/render.py` and check them.

The dragon koi lives on 1 computer in 20 and shows itself on 1 release in 5 there. The chime and the banner come only the first time a computer meets it. To see all of it every time, open the service worker's console from `chrome://extensions` and run `chrome.storage.local.set({ dragon: 'always' })`; `chrome.storage.local.remove('dragon')` puts the luck back.

Try the toolbar popup, Alt+Shift+K, Chrome's permission prompt and switching tabs: `render.py` shows none of them.

## To fill in

- [ ] Store listing: the translations
- [ ] README header: store badges in `src/site/badges/`, once it is in the stores
- [ ] Firefox build
