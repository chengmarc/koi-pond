# Releasing the browser extension

```
src/                the extension's own files, and app-icon.svg
packaging/
  manifest.json     MV3 manifest (Chrome/Edge)
  build.py          stages the package in build/ and zips it into dist/
  render_icons.py   renders icons/ and Edge's store logo from src/app-icon.svg
  icons/            16/32/48/128 px
promo/
  generator/        render.py films the koi on a real page
  listing/
    LISTING.md      every store dashboard field, per store
    PRIVACY.md      privacy policy (to be linked from the store listings)
  out/              generated images; not in git
    store/          Edge's logo-300x300.png; the screenshots and promo tiles will go here
    preview/        render.py's frames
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

Try the toolbar popup, Alt+Shift+K, Chrome's permission prompt and switching tabs: `render.py` shows none of them.

## To fill in

- [ ] Store listing: the links to this repository, once it is on GitHub, and the translations
- [ ] Privacy policy: the link to the source code
- [ ] Screenshots and promo tiles, from `promo/generator/`
- [ ] README header: store badges in `docs/badges/`, screenshots in `docs/screenshots/`
- [ ] Firefox build
