// The toolbar popup: the koi on or off, and how many and how big. background.js does the work; this shows its answer.
//
// The koi are on unless the user turned them off: opening the popup is enough to see them.
// The words are in the browser's language, from i18n.js.
const COUNT = { min: 3, max: 20 };
const SIZES = [0.5, 1, 1.5, 2, 3];   // one per dot in popup.html, named there (size.0 to size.4)
const { lang, t, translate } = window.__koiText;
document.documentElement.lang = lang;
translate();

const $ = (id) => document.getElementById(id);
const dots = [...document.querySelectorAll('#sizes button')];   // one per size, in SIZES' order (popup.html)
let tab, now;

const sizeNow = () => SIZES.indexOf(now.size);
const swimming = () => now.here === 'on' || now.waiting;

function show(status) {
  now = status;
  const { here, waiting, count } = now;
  $('count').value = count;
  dots.forEach((dot, i) => dot.setAttribute('aria-checked', i === sizeNow()));
  $('fewer').disabled = count <= COUNT.min;
  $('more').disabled = count >= COUNT.max;
  $('toggle').setAttribute('aria-checked', swimming());
  $('state').textContent = t(swimming() ? 'on' : 'off');
  $('toggle').disabled = here === null && !waiting;
  $('note').textContent = waiting ? t('closed.waiting') : here === null ? t('closed') : '';
}

const ask = (request) => chrome.runtime.sendMessage({ type: 'popup', tab, ...request });

// Show the change at once: quick clicks shouldn't wait for an answer.
function change(tune) {
  show({ ...now, ...tune });
  ask({ tune });
}

async function open() {
  [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  let status = await ask({});
  const { on = true } = await chrome.storage.local.get('on');
  if (on && status.here === 'off' && !status.waiting) status = await ask({ toggle: true });
  show(status);
  void document.body.offsetHeight;   // drawn as it is now, so the switch doesn't slide as the popup opens
  document.body.classList.add('ready');
  $('fewer').onclick = () => change({ count: Math.max(COUNT.min, now.count - 1) });
  $('more').onclick = () => change({ count: Math.min(COUNT.max, now.count + 1) });
  dots.forEach((dot, i) => { dot.onclick = () => change({ size: SIZES[i] }); });
  $('toggle').onclick = () => {
    show({ ...now, here: swimming() ? 'off' : 'on', waiting: false });
    ask({ toggle: true }).then(show);
  };
}
open();
