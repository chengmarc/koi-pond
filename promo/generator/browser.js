// A browser window around a captured page, for shots.html, promo.html and portfolio.html: Google's home page for the
// Chrome Web Store and GitHub. With &bare in the layout's address, for Edge Add-ons, only the page itself, with no
// browser around it: their reviewers want no other browser in the pictures, and no mock of one.
const BARE = new URLSearchParams(location.search).has('bare');
const browserWindow = (capture, icon = true) => BARE ? `<div class="window bare"><img class="page" data-capture="${capture}"></div>` : `<div class="window">
  <div class="tabs"><span><img data-capture="favicon"><b>Google</b><em>\u00d7</em></span><i>+</i></div>
  <div class="bar"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7M8 12h12"/></svg><svg viewBox="0 0 24 24" opacity=".4"><path d="M9 5l7 7-7 7M16 12H4"/></svg><svg viewBox="0 0 24 24"><path d="M19 12a7 7 0 1 1-2-5M19 3v5h-5"/></svg>
    <div class="address"><svg viewBox="0 0 24 24"><path d="M6 11h12v9H6zM8.500 11V7.500a3.500 3.500 0 0 1 7 0V11"/></svg><span>google.com</span></div>${icon ? '<img src="../../src/shared/app-icon.svg">' : ''}</div>
  <img class="page" data-capture="${capture}"></div>`;
// The layout's name, the first word of the query: shots.html?feed&bare is feed.
const layoutName = (fallback) => location.search.slice(1).split('&')[0] || fallback;
