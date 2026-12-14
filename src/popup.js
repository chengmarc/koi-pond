// The toolbar popup: release or call back the koi, and choose how many and how big.
// background.js does the work; this shows its answer.
const SITES = { origins: ['*://*/*'] };
const COUNT = { min: 3, max: 20 };
const SIZES = [[0.5, 'Very small'], [1, 'Small'], [1.5, 'Medium'], [2, 'Big'], [3, 'Very big']];

const $ = (id) => document.getElementById(id);
let tab, now;

const sizeNow = () => SIZES.findIndex(([size]) => size === now.size);

function show(status) {
  now = status;
  const { here, waiting, count } = now;
  $('count').value = count;
  $('size').value = SIZES[sizeNow()][1];
  $('fewer').disabled = count <= COUNT.min;
  $('more').disabled = count >= COUNT.max;
  $('smaller').disabled = sizeNow() === 0;
  $('bigger').disabled = sizeNow() === SIZES.length - 1;
  $('toggle').textContent = here === 'on' || waiting ? 'Call them back' : 'Release the koi';
  $('toggle').disabled = here === null && !waiting;
  $('note').textContent = waiting ? 'Chrome keeps extensions off this page. The koi return on the next ordinary one.'
    : here === null ? 'Chrome keeps extensions off this page. Try an ordinary website.' : '';
}

const ask = (request) => chrome.runtime.sendMessage({ type: 'popup', tab, ...request });

// Show the change at once: quick clicks shouldn't wait for an answer.
function change(tune) {
  show({ ...now, ...tune });
  ask({ tune });
}

async function open() {
  [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  show(await ask({}));
  $('fewer').onclick = () => change({ count: Math.max(COUNT.min, now.count - 1) });
  $('more').onclick = () => change({ count: Math.min(COUNT.max, now.count + 1) });
  $('smaller').onclick = () => change({ size: SIZES[sizeNow() - 1][0] });
  $('bigger').onclick = () => change({ size: SIZES[sizeNow() + 1][0] });
  $('toggle').onclick = () => {
    const releasing = now.here !== 'on' && !now.waiting;
    ask({ toggle: true }).then(show);
    // Chrome's prompt may close this popup; background.js hears the answer. Refused: the
    // koi still swim, in this tab only. Access already given: no prompt.
    if (releasing) chrome.permissions.request(SITES).catch((err) => console.warn('Koi:', err));
  };
}
open();
