// The toolbar popup: release or call back the koi, and choose how many and how big.
// background.js does the work; this shows its answer.
const SITES = { origins: ['*://*/*'] };
const COUNT = { min: 1, max: 30, step: 1 };
const SIZE = { min: 0.5, max: 3, step: 0.25 };

const $ = (id) => document.getElementById(id);
let tab, now;

function show(status) {
  now = status;
  const { here, waiting, count, size } = now;
  $('count').value = count;
  $('size').value = `${Math.round(size * 100)}%`;
  $('fewer').disabled = count <= COUNT.min;
  $('more').disabled = count >= COUNT.max;
  $('smaller').disabled = size <= SIZE.min;
  $('bigger').disabled = size >= SIZE.max;
  $('toggle').textContent = here === 'on' || waiting ? 'Call them back' : 'Release the koi';
  $('toggle').disabled = here === null && !waiting;
  $('note').textContent = waiting ? 'Chrome keeps extensions off this page. The koi return on the next ordinary one.'
    : here === null ? 'Chrome keeps extensions off this page. Try an ordinary website.' : '';
}

const ask = (request) => chrome.runtime.sendMessage({ type: 'popup', tab, ...request });

// Show the change at once: quick clicks shouldn't wait for an answer.
function step(key, { min, max, step }, way) {
  const value = Math.min(max, Math.max(min, now[key] + way * step));
  show({ ...now, [key]: value });
  ask({ tune: { [key]: value } });
}

async function open() {
  [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  show(await ask({}));
  $('fewer').onclick = () => step('count', COUNT, -1);
  $('more').onclick = () => step('count', COUNT, 1);
  $('smaller').onclick = () => step('size', SIZE, -1);
  $('bigger').onclick = () => step('size', SIZE, 1);
  $('toggle').onclick = () => {
    const releasing = now.here !== 'on' && !now.waiting;
    ask({ toggle: true }).then(show);
    // Chrome's prompt may close this popup; background.js hears the answer. Refused: the
    // koi still swim, in this tab only. Access already given: no prompt.
    if (releasing) chrome.permissions.request(SITES).catch((err) => console.warn('Koi:', err));
  };
}
open();
