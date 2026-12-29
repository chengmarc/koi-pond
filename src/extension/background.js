// One pond of koi per browser window, carried from tab to tab.
//
// Only the tab in front runs the fish (koi.js). It reports the pond here a few times a
// second; when another tab comes to the front, the fish are taken from the old tab and
// handed to the new one with the time they left, so they carry on mid-stroke.
// popup.js turns them on and off, and sets how many and how big.
const FILES = ['src/extension/i18n.js', 'src/shared/koi.js'];   // the banner's words, then the fish
const SCRIPT_ID = 'koi';
const SITES = { origins: ['*://*/*'] };

// windowId -> { id, tabId: the tab holding the fish (or null), state: the last report }
const ponds = new Map();

// Chosen in the popup, for every window. No count: the default, COUNT.
const tuning = { count: null, size: 1.5 };
const COUNT = 7;   // how many fish until the user chooses: as in koi.js

// The pictures of the fish, as koi.js asks for them: name -> base64.
const pictures = new Map();

// Chrome stops an idle worker, e.g. while a chrome:// tab is in front: keep a copy.
const ready = Promise.all([chrome.storage.session.get('ponds'), chrome.storage.local.get('tuning')]).then(([session, local]) => {
  for (const [windowId, pond] of session.ponds || []) ponds.set(windowId, pond);
  Object.assign(tuning, local.tuning);
  if (tuning.count) tuning.count = Math.min(20, Math.max(3, tuning.count));   // the limits were wider before 0.4.0
  tuning.size = [0.5, 1, 1.5, 2, 3].reduce((a, b) => (Math.abs(b - tuning.size) < Math.abs(a - tuning.size) ? b : a));   // as in popup.js; it was any quarter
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
  const extra = { ...tuning, dragon: !pond.state && pond.dragon };
  const enter = () => run(tabId, (id, state, zoom, tuning) => {
    if (!window.__koi) return false;
    window.__koi.enter(id, state, zoom, tuning);
    return true;
  }, pond.id, pond.state, zoom, extra);
  if (!(await enter())) {
    await chrome.scripting.executeScript({ target: { tabId }, files: FILES, injectImmediately: true });
    await enter();
  }
  pond.tabId = tabId;
}

// Bring the window's fish to this tab, if it is still the one in front.
async function follow(tabId) {
  const tab = await chrome.tabs.get(tabId).catch(() => null);
  if (!tab || !tab.active) return;
  let pond = ponds.get(tab.windowId);
  if (!pond && (await onEverywhere())) {
    // On, and this window has no pond yet (just installed, the browser just started, a new window): it gets one
    // without a click.
    pond = await newPond();
    ponds.set(tab.windowId, pond);
    await watchNewPages();
  }
  if (!pond) return;
  if (pond.tabId !== tabId) await collect(pond);
  try {
    await release(pond, tabId);
  } catch {
    // chrome://, the Web Store and the like: the pond waits for the next page it can enter.
  }
  await save();
}

// With access to every site, koi.js loads with each new page, so the fish survive a click on a link. The access is
// asked for at install, but Chrome's settings can still limit it to some sites, or to a click on the toolbar icon.
async function watchNewPages() {
  const [there] = await chrome.scripting.getRegisteredContentScripts({ ids: [SCRIPT_ID] });
  const wanted = ponds.size > 0 && (await chrome.permissions.contains(SITES));
  if (wanted && !there) {
    await chrome.scripting.registerContentScripts([{
      id: SCRIPT_ID, js: FILES, matches: SITES.origins, runAt: 'document_start', persistAcrossSessions: false,
    }]);
  } else if (!wanted && there) {
    await chrome.scripting.unregisterContentScripts({ ids: [SCRIPT_ID] });
  }
}

// The dragon koi lives on 1 computer in 20, and there it comes along 1 time in 5 that the koi are released.
// Which computers is settled by a random number made on the first release and kept: the same computer always gets the
// same answer, until Koi Pond is removed. It says nothing about the computer, and stays on it.
const DRAGON_COMPUTERS = 0.05;
const DRAGON_RELEASES = 0.2;

// A text's place between 0 and 1: FNV-1a, stirred.
function share(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

async function dragonComes() {
  let { luck, dragon } = await chrome.storage.local.get(['luck', 'dragon']);
  if (dragon === 'always') return true;   // for filming: see "To release" in AGENTS.md
  if (!luck) await chrome.storage.local.set({ luck: (luck = crypto.randomUUID()) });
  return share(`dragon ${luck}`) < DRAGON_COMPUTERS && Math.random() < DRAGON_RELEASES;
}

// The chime and the banner are for the first meeting only. When filming, every meeting is the first.
async function firstMeeting() {
  const { met, dragon } = await chrome.storage.local.get(['met', 'dragon']);
  if (dragon === 'always') return true;
  if (!met) await chrome.storage.local.set({ met: true });
  return !met;
}

// A page may not play sound before it's clicked, and a worker can't at all: a hidden page of our own does.
// In Firefox this script already runs on one, so the sound's page goes in a frame there.
async function playFound() {
  if (!chrome.offscreen) {
    const frame = document.createElement('iframe');
    frame.src = chrome.runtime.getURL('src/extension/sound.html');
    document.body.append(frame);
    setTimeout(() => frame.remove(), 5000);
    return;
  }
  await chrome.offscreen.createDocument({ url: 'src/extension/sound.html', reasons: ['AUDIO_PLAYBACK'], justification: 'Plays a short chime when the rare koi appears.' });
  setTimeout(() => chrome.offscreen.closeDocument().catch(() => {}), 5000);
}

// What the popup shows for a tab. here: 'on', 'leaving', 'off', or null where Chrome allows no extension.
async function status(tab) {
  const [here, swimming] = await run(tab.id, () => (window.__koi ? [window.__koi.state(), window.__koi.count()] : ['off', 0])).catch(() => [null, 0]);
  return { here, waiting: here === null && ponds.has(tab.windowId), count: tuning.count || swimming || COUNT, size: tuning.size };
}

async function newPond() {
  return { id: crypto.randomUUID(), tabId: null, state: null, dragon: await dragonComes() };
}

// The koi are on unless the user turned them off in the popup, and then every window has them, no click needed;
// but only with access to every site, as Chrome lets nothing in otherwise until the toolbar icon is clicked.
async function onEverywhere() {
  const { on = true } = await chrome.storage.local.get('on');
  return on && chrome.permissions.contains(SITES);
}

// Installed, updated or the browser started: every window's pond comes out in the tab in front.
async function wake() {
  if (!(await onEverywhere())) return;
  for (const { id } of await chrome.windows.getAll({ windowTypes: ['normal'] })) {
    const [tab] = await chrome.tabs.query({ active: true, windowId: id });
    if (tab) await follow(tab.id);
  }
}

async function toggle(tab) {
  const { here, waiting } = await status(tab);
  if (here === 'on' || waiting) {
    ponds.delete(tab.windowId);
    if (!waiting) await run(tab.id, () => window.__koi.stop());
    await chrome.storage.local.set({ on: false });   // the popup leaves them off until they're turned on again
  } else if (here === null) {
    // chrome://, the Web Store and the PDF viewer refuse scripts.
    chrome.action.setBadgeBackgroundColor({ tabId: tab.id, color: '#8a2b1f' });
    chrome.action.setBadgeText({ tabId: tab.id, text: '×' });
    setTimeout(() => chrome.action.setBadgeText({ tabId: tab.id, text: '' }).catch(() => {}), 2000);
    return;
  } else {
    let pond = ponds.get(tab.windowId);
    if (pond) await collect(pond);
    else pond = await newPond();
    await release(pond, tab.id);
    ponds.set(tab.windowId, pond);
    await chrome.storage.local.set({ on: true });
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
  if (command === 'toggle' && tab) enqueue(() => toggle(tab));
});

chrome.tabs.onActivated.addListener(({ tabId }) => enqueue(() => follow(tabId)));

chrome.runtime.onInstalled.addListener(() => enqueue(wake));
chrome.runtime.onStartup.addListener(() => enqueue(wake));

// Access limited in Chrome's settings: new pages no longer get koi.js.
chrome.permissions.onRemoved.addListener(() => enqueue(watchNewPages));

// Access given back: the fish may already have been left behind in another tab.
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
    const bytes = new Uint8Array(await (await fetch(chrome.runtime.getURL(`src/shared/fish/${name}.webp`))).arrayBuffer());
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
chrome.runtime.onMessage.addListener((msg, { tab }, reply) => {
  if (!tab) return;
  if (msg.type === 'hello') enqueue(() => follow(tab.id));
  if (msg.type === 'found') {
    enqueue(async () => {
      const first = await firstMeeting();
      reply(first);
      if (first) playFound().catch((err) => console.warn('Koi:', err));   // or one is already playing
    });
    return true;
  }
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
