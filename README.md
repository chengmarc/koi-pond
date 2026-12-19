<div align="center">

  <img src="src/app-icon.svg" width="180"><br>

  <a href="https://chromewebstore.google.com/detail/koi-pond-fish-on-your-web/kappohdhbponbogmmkgndedgkjjgecen"><img src="docs/badges/badge-chrome.svg" height="50"></a>

  <h1>Koi Pond: Fish on Your Webpages</h1>

  <a href="https://koi-pond.chengmarc.com/">koi-pond.chengmarc.com</a>: the fish are swimming there too.

  <img src="docs/social-preview.png">

</div>

Koi fish that swim over the webpage you're on. Switch tabs or follow a link and the same fish carry on where they were.

- **Click** empty space to drop food; the nearest fish come for it.
- **Click the toolbar icon** to choose how many fish (3 to 20) and how big (very small to very big). Changes show at once and are remembered.
- Turn them off and they swim away.

Once it's installed, the koi swim onto the page by themselves; the switch in the popup turns them off and on again, as does **Alt+Shift+K**. They follow you from tab to tab and page to page. That is why, when you install it, Chrome says Koi Pond can read and change data on all websites: it needs that to draw the fish over any page, though it never reads the pages. If you limit its site access in Chrome's extension settings, the fish stay in the tab where you open the popup.

## Try it locally

Clone the repository and run `python packaging/build.py`. Open `chrome://extensions`, turn on Developer mode, click **Load unpacked** and pick `build/chrome/`.

The page at koi-pond.chengmarc.com is `index.html`, with `src/site/`. It runs the extension's own `src/koi.js`, with `src/site/site.js` answering in place of `src/background.js`; open `index.html` through any local server (`python -m http.server`) to try it. `wrangler.jsonc` serves it from Cloudflare, and `.assetsignore` keeps the rest of the repo off the web.

## How it works

Fish don't follow the page when it scrolls; they live in the window, like water over the page. Each window has its own pond, and fish keep their size and place at any zoom level.

Only the tab in front runs the fish. `src/koi.js` reports the pond to `src/background.js` four times a second; on a tab switch the worker takes the fish from the old tab and hands them to the new one, which swims the few milliseconds they missed. They are only a layer on top: Koi Pond doesn't read the page or change it, and nothing leaves your computer.

## License

All rights reserved: see [LICENSE](LICENSE). The fonts are under the SIL Open Font License: see [src/fonts/](src/fonts/).

Chrome allows no extension on `chrome://` pages, its own new tab page or the Web Store: the pond pauses there and resumes on the next ordinary page.
