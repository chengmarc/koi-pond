// The popup on this page, as src/popup.js is in the extension, but working on this page's fish directly. What the
// visitor chooses is kept for their next visit.
(() => {
  const COUNT = { min: 3, max: 20 };
  const SIZES = [[0.5, 'Very small'], [1, 'Small'], [1.5, 'Medium'], [2, 'Big'], [3, 'Very big']];
  const KEPT = 'koi-pond';

  const $ = (id) => document.getElementById(id);
  const koi = window.__koi;
  let kept = {};
  try { kept = JSON.parse(localStorage.getItem(KEPT)) || {}; } catch { /* nothing kept, or no storage */ }

  // No count chosen: as many as suit the window, as in koi.js.
  const fits = () => Math.round(Math.min(9, Math.max(4, (innerWidth * innerHeight) / 180000)));
  const now = {
    on: kept.on !== false,
    count: Math.min(COUNT.max, Math.max(COUNT.min, kept.count || fits())),
    size: SIZES.some(([s]) => s === kept.size) ? kept.size : innerWidth < 760 ? 1 : 1.5,   // Medium crowds a phone
  };
  const sizeNow = () => SIZES.findIndex(([size]) => size === now.size);

  function show() {
    $('count').value = now.count;
    $('size').value = SIZES[sizeNow()][1];
    $('fewer').disabled = now.count <= COUNT.min;
    $('more').disabled = now.count >= COUNT.max;
    $('smaller').disabled = sizeNow() === 0;
    $('bigger').disabled = sizeNow() === SIZES.length - 1;
    $('toggle').setAttribute('aria-checked', now.on);
    $('state').textContent = now.on ? 'On' : 'Off';
  }

  function keep() {
    try { localStorage.setItem(KEPT, JSON.stringify(now)); } catch { /* not kept, then */ }
  }

  function change(tune) {
    Object.assign(now, tune);
    show();
    keep();
    if (now.on) koi.tune(tune);
  }

  // A new pond, as background.js releases one: maybe with the dragon koi.
  const release = () => koi.start({ count: now.count, size: now.size, dragon: window.__koiSite.dragonComes() });

  // On: in they swim, or back they turn if they were on their way out (the same pond). Off: out they swim.
  function toggle() {
    now.on = !now.on;
    if (now.on && koi.state() === 'leaving') koi.enter(null, null, 1, { count: now.count, size: now.size });
    else if (now.on) release();
    else koi.stop();
    show();
    keep();
  }

  if (now.on) release();
  show();
  // The page scrolls inside the frame (site.css): give it the keyboard, so the arrow keys and space scroll it from the start.
  const scroller = document.getElementById('scroller');
  if (scroller) scroller.focus({ preventScroll: true });
  void document.body.offsetHeight;   // drawn as it is now, so the switch doesn't slide as the page opens
  document.body.classList.add('ready');

  $('fewer').onclick = () => change({ count: Math.max(COUNT.min, now.count - 1) });
  $('more').onclick = () => change({ count: Math.min(COUNT.max, now.count + 1) });
  $('smaller').onclick = () => change({ size: SIZES[sizeNow() - 1][0] });
  $('bigger').onclick = () => change({ size: SIZES[sizeNow() + 1][0] });
  $('toggle').onclick = toggle;
  // koi.js lets the fish go as the page is left; the back button can bring the page back without them.
  addEventListener('pageshow', (e) => {
    if (e.persisted && now.on && koi.state() === 'off') release();
  });
  addEventListener('keydown', (e) => {
    if (e.altKey && e.shiftKey && e.code === 'KeyK') { e.preventDefault(); toggle(); }
  });
})();
