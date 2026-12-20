// The captured page, for shots.html, promo.html and portfolio.html: only the page itself, a sheet with soft corners, with
// no browser around it. Edge Add-ons' reviewers want no browser in the pictures, and no mock of one; Chrome's store
// takes the same pictures (render.py).
const sheet = (capture) => `<div class="window"><img class="page" data-capture="${capture}"></div>`;
// The layout's name: its query, shots.html?feed is feed.
const layoutName = (fallback) => location.search.slice(1).split('&')[0] || fallback;
