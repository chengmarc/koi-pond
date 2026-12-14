// One pond of koi per browser window, carried from tab to tab.
//
// Only the tab in front runs the fish (koi.js). It reports the pond here a few times a
// second; when another tab comes to the front, the fish are taken from the old tab and
// handed to the new one with the time they left, so they carry on mid-stroke.
// popup.js releases them, calls them back, and sets how many and how big.
const FILE = 'src/koi.js';
const SCRIPT_ID = 'koi';
const SITES = { origins: ['*://*/*'] };

// windowId -> { id, tabId: the tab holding the fish (or null), state: the last report }
const ponds = new Map();

// Chosen in the popup, for every window. No count: as many as suit the window.
const tuning = { count: null, size: 1 };

// The pictures of the fish, as koi.js asks for them: name -> base64.
const pictures = new Map();

// Chrome stops an idle worker, e.g. while a chrome:// tab is in front: keep a copy.
const ready = Promise.all([chrome.storage.session.get('ponds'), chrome.storage.local.get('tuning')]).then(([session, local]) => {
  for (const [windowId, pond] of session.ponds || []) ponds.set(windowId, pond);
  Object.assign(tuning, local.tuning);
  if (tuning.count) tuning.count = Math.min(20, Math.max(3, tuning.count));   // the limits were wider before 0.4.0
});
const save = () => chrome.storage.session.set({ ponds: [...ponds] });

// One thing at a time, so quick switching can't leave fish in two tabs.
let queue = ready;
function enqueue(job) {
  queue = queue.then(job).catch((err) => console.warn('Koi:', err));
  return queue;
}

async function run(tabId, func, ...args) {
  const [{ result }] = await chrome.scripting.executeScript({ target: { tabId }, func, args, injectImmediately: true });
  return result;
}

const within = (ms, promise) => Promise.race([promise, new Promise((resolve) => setTimeout(resolve, ms, null))]);

// Take the fish out of a tab. A closed, navigated or stuck tab can't answer: its last report has to do.
async function collect(pond) {
  if (pond.tabId === null) return;
  const state = await within(200, run(pond.tabId, (id) => (window.__koi ? window.__koi.leave(id) : null), pond.id).catch(() => null));
  if (state) pond.state = state;
  pond.tabId = null;
}

async function release(pond, tabId) {
  const zoom = await chrome.tabs.getZoom(tabId);
  const enter = () => run(tabId, (id, state, zoom, tuning) => {
    if (!window.__koi) return false;
    window.__koi.enter(id, state, zoom, tuning);
    return true;
  }, pond.id, pond.state, zoom, tuning);
  if (!(await enter())) {
    await chrome.scripting.executeScript({ target: { tabId }, files: [FILE], injectImmediately: true });
    await enter();
  }
  pond.tabId = tabId;
}

// Bring the window's fish to this tab, if it is still the one in front.
async function follow(tabId) {
  const tab = await chrome.tabs.get(tabId).catch(() => null);
  const pond = tab && tab.active && ponds.get(tab.windowId);
  if (!pond) return;
  if (pond.tabId !== tabId) await collect(pond);
  try {
    await release(pond, tabId);
  } catch {
    // chrome://, the Web Store and the like: the pond waits for the next page it can enter.
  }
  await save();
}

// With access to every site, koi.js loads with each new page, so the fish survive a click on a link.
async function watchNewPages() {
  const [there] = await chrome.scripting.getRegisteredContentScripts({ ids: [SCRIPT_ID] });
  const wanted = ponds.size > 0 && (await chrome.permissions.contains(SITES));
  if (wanted && !there) {
    await chrome.scripting.registerContentScripts([{
      id: SCRIPT_ID, js: [FILE], matches: SITES.origins, runAt: 'document_start', persistAcrossSessions: false,
    }]);
  } else if (!wanted && there) {
    await chrome.scripting.unregisterContentScripts({ ids: [SCRIPT_ID] });
  }
}

// What the popup shows for a tab. here: 'on', 'leaving', 'off', or null where Chrome allows no extension.
async function status(tab) {
  const [here, swimming] = await run(tab.id, () => (window.__koi ? [window.__koi.state(), window.__koi.count()] : ['off', 0])).catch(() => [null, 0]);
  const fits = Math.round(Math.min(9, Math.max(4, (tab.width * tab.height) / 180000)));   // as in koi.js
  return { here, waiting: here === null && ponds.has(tab.windowId), count: tuning.count || swimming || fits, size: tuning.size };
}

async function toggle(tab) {
  const { here, waiting } = await status(tab);
  if (here === 'on' || waiting) {
    ponds.delete(tab.windowId);
    if (!waiting) await run(tab.id, () => window.__koi.stop());
  } else if (here === null) {
    // chrome://, the Web Store and the PDF viewer refuse scripts.
    chrome.action.setBadgeBackgroundColor({ tabId: tab.id, color: '#8a2b1f' });
    chrome.action.setBadgeText({ tabId: tab.id, text: '×' });
    setTimeout(() => chrome.action.setBadgeText({ tabId: tab.id, text: '' }).catch(() => {}), 2000);
    return;
  } else {
    let pond = ponds.get(tab.windowId);
    if (pond) await collect(pond);
    else pond = { id: crypto.randomUUID(), tabId: null, state: null };
    await release(pond, tab.id);
    ponds.set(tab.windowId, pond);
  }
  await save();
  await watchNewPages();
}

async function tune(change) {
  Object.assign(tuning, change);
  await chrome.storage.local.set({ tuning });
  for (const { tabId } of ponds.values()) {
    if (tabId !== null) await run(tabId, (tuning) => window.__koi && window.__koi.tune(tuning), tuning).catch(() => {});
  }
}

chrome.commands.onCommand.addListener((command, tab) => {
  if (command !== 'toggle' || !tab) return;
  // Chrome only shows the prompt if asked before anything is awaited. With access already
  // given it shows nothing. Refused: the koi still swim, in this tab only.
  const callingBack = [...ponds.values()].some((p) => p.tabId === tab.id);
  if (!callingBack && /^(https?|file):/.test(tab.url)) {
    chrome.permissions.request(SITES).catch((err) => console.warn('Koi:', err));
  }
  enqueue(() => toggle(tab));
});

chrome.tabs.onActivated.addListener(({ tabId }) => enqueue(() => follow(tabId)));

// Access given: the fish may already have been left behind in another tab.
chrome.permissions.onAdded.addListener(() => enqueue(async () => {
  await watchNewPages();
  for (const windowId of [...ponds.keys()]) {
    const [tab] = await chrome.tabs.query({ active: true, windowId });
    if (tab) await follow(tab.id);
  }
}));

// From the popup, answered with the new status.
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg.type !== 'popup') return;
  enqueue(async () => {
    if (msg.toggle) await toggle(msg.tab);
    if (msg.tune) await tune(msg.tune);
  }).then(() => status(msg.tab)).then(reply);
  return true;
});

// koi.js can't read the extension's files itself, and opening them to pages would let any site see that Koi Pond is
// installed.
async function readPicture(name) {
  if (!pictures.has(name)) {
    const bytes = new Uint8Array(await (await fetch(chrome.runtime.getURL(`src/fish/${name}.webp`))).arrayBuffer());
    let text = '';
    for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
    pictures.set(name, btoa(text));
  }
  return pictures.get(name);
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg.type !== 'pictures') return;
  Promise.all(msg.names.map(async (name) => [name, await readPicture(name)])).then((files) => reply(Object.fromEntries(files)), () => reply(null));
  return true;
});

// From koi.js.
chrome.runtime.onMessage.addListener((msg, { tab }) => {
  if (!tab) return;
  if (msg.type === 'hello') enqueue(() => follow(tab.id));
  if (msg.type === 'report') {
    // Not queued: follow() needs the newest report when the tab itself is gone.
    ready.then(() => {
      for (const pond of ponds.values()) {
        if (pond.id !== msg.pond || pond.tabId !== tab.id) continue;
        if (pond.state && pond.state.at > msg.state.at) continue;
        pond.state = msg.state;
        save();
      }
    });
  }
});

chrome.tabs.onZoomChange.addListener(({ tabId, newZoomFactor }) => enqueue(async () => {
  if (![...ponds.values()].some((p) => p.tabId === tabId)) return;
  await run(tabId, (zoom) => window.__koi && window.__koi.setZoom(zoom), newZoomFactor);
}));

// A window also closes when its only tab is dragged into another one: the fish go along,
// unless that window has its own.
chrome.windows.onRemoved.addListener((windowId) => enqueue(async () => {
  const pond = ponds.get(windowId);
  if (!pond) return;
  ponds.delete(windowId);
  const tab = pond.tabId !== null && (await chrome.tabs.get(pond.tabId).catch(() => null));
  if (tab && !ponds.has(tab.windowId)) ponds.set(tab.windowId, pond);
  else if (tab) await collect(pond);
  await save();
  await watchNewPages();
}));
