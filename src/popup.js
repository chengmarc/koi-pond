// The toolbar popup: the koi on or off, and how many and how big. background.js does the work; this shows its answer.
//
// The koi are on unless the user turned them off: opening the popup is enough to see them.
const COUNT = { min: 3, max: 20 };
const SIZES = [[0.5, 'Very small'], [1, 'Small'], [1.5, 'Medium'], [2, 'Big'], [3, 'Very big']];

const $ = (id) => document.getElementById(id);
const dots = [...document.querySelectorAll('#sizes button')];   // one per size, in SIZES' order (popup.html)
let tab, now;

const sizeNow = () => SIZES.findIndex(([size]) => size === now.size);
const swimming = () => now.here === 'on' || now.waiting;

function show(status) {
  now = status;
  const { here, waiting, count } = now;
  $('count').value = count;
  dots.forEach((dot, i) => dot.setAttribute('aria-checked', i === sizeNow()));
  $('fewer').disabled = count <= COUNT.min;
  $('more').disabled = count >= COUNT.max;
  $('toggle').setAttribute('aria-checked', swimming());
  $('state').textContent = swimming() ? 'On' : 'Off';
  $('toggle').disabled = here === null && !waiting;
  $('note').textContent = waiting ? 'The browser keeps extensions off this page. The koi return on the next ordinary one.'
    : here === null ? 'The browser keeps extensions off this page. Try an ordinary website.' : '';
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
  dots.forEach((dot, i) => { dot.onclick = () => change({ size: SIZES[i][0] }); });
  $('toggle').onclick = () => {
    show({ ...now, here: swimming() ? 'off' : 'on', waiting: false });
    ask({ toggle: true }).then(show);
  };
}
open();
