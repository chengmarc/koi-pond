// A browser window around a capture of Google's home page, for shots.html, promo.html and portfolio.html.
const browserWindow = (capture, icon = true) => `<div class="window">
  <div class="tabs"><span><img data-capture="favicon"><b>Google</b><em>\u00d7</em></span><i>+</i></div>
  <div class="bar"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7M8 12h12"/></svg><svg viewBox="0 0 24 24" opacity=".4"><path d="M9 5l7 7-7 7M16 12H4"/></svg><svg viewBox="0 0 24 24"><path d="M19 12a7 7 0 1 1-2-5M19 3v5h-5"/></svg>
    <div class="address"><svg viewBox="0 0 24 24"><path d="M6 11h12v9H6zM8.500 11V7.500a3.500 3.500 0 0 1 7 0V11"/></svg><span>google.com</span></div>${icon ? '<img src="../../src/app-icon.svg">' : ''}</div>
  <img class="page" data-capture="${capture}"></div>`;
