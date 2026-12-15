// The toolbar popup: the koi on or off, whether they follow from tab to tab, and how many and how big.
// background.js does the work; this shows its answer.
//
// The koi are on unless the user turned them off: opening the popup is enough to see them. Following needs access to
// every site, which Chrome only lets an extension ask for after a click, so that is a switch of its own.
const SITES = { origins: ['*://*/*'] };
const COUNT = { min: 3, max: 20 };
const SIZES = [[0.5, 'Very small'], [1, 'Small'], [1.5, 'Medium'], [2, 'Big'], [3, 'Very big']];

const $ = (id) => document.getElementById(id);
let tab, now;

const sizeNow = () => SIZES.findIndex(([size]) => size === now.size);
const swimming = () => now.here === 'on' || now.waiting;

function show(status) {
  now = status;
  const { here, waiting, count } = now;
  $('count').value = count;
  $('size').value = SIZES[sizeNow()][1];
  $('fewer').disabled = count <= COUNT.min;
  $('more').disabled = count >= COUNT.max;
  $('smaller').disabled = sizeNow() === 0;
  $('bigger').disabled = sizeNow() === SIZES.length - 1;
  $('toggle').setAttribute('aria-checked', swimming());
  $('toggle').disabled = here === null && !waiting;
  $('note').textContent = waiting ? 'Chrome keeps extensions off this page. The koi return on the next ordinary one.'
    : here === null ? 'Chrome keeps extensions off this page. Try an ordinary website.' : '';
}

const ask = (request) => chrome.runtime.sendMessage({ type: 'popup', tab, ...request });
const showFollow = async () => $('follow').setAttribute('aria-checked', await chrome.permissions.contains(SITES));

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
  await showFollow();
  requestAnimationFrame(() => document.body.classList.add('ready'));
  $('fewer').onclick = () => change({ count: Math.max(COUNT.min, now.count - 1) });
  $('more').onclick = () => change({ count: Math.min(COUNT.max, now.count + 1) });
  $('smaller').onclick = () => change({ size: SIZES[sizeNow() - 1][0] });
  $('bigger').onclick = () => change({ size: SIZES[sizeNow() + 1][0] });
  $('toggle').onclick = () => {
    show({ ...now, here: swimming() ? 'off' : 'on', waiting: false });
    ask({ toggle: true }).then(show);
  };
  // Chrome's prompt may close this popup; background.js hears the answer. Refused: the koi stay in this tab.
  $('follow').onclick = () => {
    const following = $('follow').getAttribute('aria-checked') === 'true';
    (following ? chrome.permissions.remove(SITES) : chrome.permissions.request(SITES))
      .catch((err) => console.warn('Koi:', err)).then(showFollow);
  };
}
open();
