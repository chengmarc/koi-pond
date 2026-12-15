<div align="center">

  <img src="src/app-icon.svg" width="180"><br>

  <h1>Koi Pond: Fish on Your Webpages</h1>

  <img src="docs/social-preview.png">

</div>

Koi fish that swim over the webpage you're on. Switch tabs or follow a link and the same fish carry on where they were.

- **Click** empty space to drop food; the nearest fish come for it.
- **Click the toolbar icon** to choose how many fish (3 to 20) and how big (very small to very big). Changes show at once and are remembered.
- Turn them off and they swim away.

Click the toolbar icon and the koi swim onto the page; the switch in the popup turns them off and on again, as does **Alt+Shift+K**. To take them from tab to tab, switch on **Follow me to other tabs**: Chrome then asks to let Koi Pond read and change data on all websites, which is what lets the fish follow you. Leave it off and they stay in that one tab.

## Try it locally

Clone the repository and run `python packaging/build.py`. Open `chrome://extensions`, turn on Developer mode, click **Load unpacked** and pick `build/chrome/`.

## How it works

Fish don't follow the page when it scrolls; they live in the window, like water over the page. Each window has its own pond, and fish keep their size and place at any zoom level.

Only the tab in front runs the fish. `src/koi.js` reports the pond to `src/background.js` four times a second; on a tab switch the worker takes the fish from the old tab and hands them to the new one, which swims the few milliseconds they missed. They are only a layer on top: Koi Pond doesn't read the page or change it, and nothing leaves your computer.

Chrome allows no extension on `chrome://` pages, its own new tab page or the Web Store: the pond pauses there and resumes on the next ordinary page.
