// The extension's part, for this page: koi.js runs here as it does in the extension, and asks background.js
// for what it can't do itself. Here this file answers, as background.js would: the pictures of the fish are this
// site's own files, and the dragon koi comes and is celebrated by the same rules, kept in this browser's storage.
// Nothing else koi.js says needs an answer: this page has one pond and nowhere to hand it on to.
(() => {
  // As in background.js: the dragon koi lives on 1 computer in 20, and there it comes along 1 time in 5 that the koi
  // are released. #dragon in the address brings it every time, and every meeting is the first, for filming.
  const DRAGON_COMPUTERS = 0.05;
  const DRAGON_RELEASES = 0.2;
  const always = location.hash === '#dragon';

  const kept = (key, value) => {
    try {
      if (value === undefined) return localStorage.getItem(`koi-pond-${key}`);
      localStorage.setItem(`koi-pond-${key}`, value);
    } catch { /* no storage: nothing is kept */ }
    return null;
  };

  function share(text) {
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
    h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function dragonComes() {
    if (always) return true;
    let luck = kept('luck');
    if (!luck) kept('luck', (luck = crypto.randomUUID()));
    return share(`dragon ${luck}`) < DRAGON_COMPUTERS && Math.random() < DRAGON_RELEASES;
  }

  function firstMeeting() {
    if (always) return true;
    const met = kept('met');
    if (!met) kept('met', '1');
    return !met;
  }

  // The extension plays sound.js on a hidden page of its own; here the page plays it.
  function playFound() {
    const script = document.createElement('script');
    script.src = 'shared/sound.js';
    document.head.append(script);
  }

  async function readPicture(name) {
    const bytes = new Uint8Array(await (await fetch(`shared/fish/${name}.webp`)).arrayBuffer());
    let text = '';
    for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return btoa(text);
  }

  window.chrome = {
    runtime: {
      sendMessage: async (msg) => {
        if (msg.type === 'pictures') return Object.fromEntries(await Promise.all(msg.names.map(async (name) => [name, await readPicture(name)])));
        if (msg.type === 'found') {
          const first = firstMeeting();
          if (first) playFound();
          return first;
        }
        return undefined;
      },
    },
  };

  // A language chosen in the menu is kept: / goes to it from then on (ROUTE in packaging/build_site.py). Before the phone's
  // listener below, which stops every click after it.
  addEventListener('click', (e) => {
    const link = e.target.closest?.('.langs a');
    if (link) kept('language', link.hreflang);
  }, true);

  // A phone gets a page about the extension, not a pond to play with (site.css): the koi swim, but a tap doesn't
  // feed them. This runs before koi.js puts its own listener on the window, so it can stop the tap reaching it.
  const phone = matchMedia('(max-width: 760px)');
  addEventListener('click', (e) => { if (phone.matches) e.stopImmediatePropagation(); }, true);

  window.__koiSite = { dragonComes };
})();

// The language menu opens by itself (<details>); this closes it, by a press anywhere else or Escape.
(() => {
  const langs = document.querySelector('.langs');
  addEventListener('pointerdown', (e) => { if (!langs.contains(e.target)) langs.open = false; });
  langs.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && langs.open) { langs.open = false; langs.firstElementChild.focus(); }
  });
})();
