# Releasing

One extension for three stores: `src/extension/` and `src/shared/`. The website, `src/site/` and `src/shared/`, isn't part
of a release: a push to main publishes it. What's submitted and public is in [AGENTS.md](../AGENTS.md).

## Cut a release

1. Set the version in `packaging/manifest.json`.
2. Build, and check the Firefox package:

   ```bash
   python packaging/build.py
   npx addons-linter build/firefox
   ```

   Three warnings are expected: two for `offscreen`, which `background.js` only uses where it exists, and one about Firefox
   for Android, which we don't offer it for.
3. Try both packages: the popup, Alt+Shift+K, the permission prompt, switching tabs, and the dragon koi (below).
   - **Chrome, Edge:** `chrome://extensions`, Developer mode, **Load unpacked**, `build/chrome/`.
   - **Firefox:** `about:debugging#/runtime/this-firefox`, **Load Temporary Add-on**, `build/firefox/manifest.json`.
4. If the koi or the popup look different, make the images again (below).
5. Upload, and fill in the listing from that store's page:

   | Store | Upload | Listing |
   |---|---|---|
   | [Chrome Web Store](https://chrome.google.com/webstore/devconsole) | `koi-pond-chrome-*.zip` | [chrome.md](../promo/listing/chrome.md) |
   | [Edge Add-ons](https://partner.microsoft.com/dashboard/microsoftedge) | `koi-pond-chrome-*.zip` | [edge.md](../promo/listing/edge.md) |
   | [Firefox Add-ons](https://addons.mozilla.org/developers/) | `koi-pond-firefox-*.zip` | [firefox.md](../promo/listing/firefox.md) |

6. Update the table in [AGENTS.md](../AGENTS.md).

**The dragon koi** lives on 1 computer in 20, and shows itself on 1 release in 5 there. To see it every time, run
`chrome.storage.local.set({ dragon: 'always' })` in the extension's console (**service worker** in Chrome, **Inspect** in
Firefox). `chrome.storage.local.remove('dragon')` puts the luck back.

## Update the images

```bash
pip install playwright pillow && playwright install chromium   # once
python promo/generator/render.py    # the stores' images, the social preview, the portfolio tile
python promo/generator/video.py     # the site in use
python promo/generator/pond.py      # after a change to src/site/pond.webp, the photo
python packaging/paint_fish.py      # after a change to paint_fish.js, the fish
python packaging/render_icons.py    # after a change to src/shared/app-icon.svg
```

They go to `promo/out/`, which git doesn't keep, and are uploaded by hand: `store/` to the stores, `social-preview.png` in
the GitHub repo's settings. What the README and the website show goes to `src/site/`; commit that.

## Update the website

To see [koi-pond.chengmarc.com](https://koi-pond.chengmarc.com/) before pushing:

```bash
python packaging/build_site.py
python -m http.server -d dist/site
```

English is in `src/site/index.html`, the other languages in `src/site/i18n.json`; the fish panel's words are the
extension's, in `src/extension/i18n.js`. The build stops if one is missing.

Everything in `src/site/` is at `https://koi-pond.chengmarc.com/site/`, for posts elsewhere: `app-icon.png`,
`badges/chrome.png`, `screenshots/1-feed.jpg`, `social-preview.png`.
