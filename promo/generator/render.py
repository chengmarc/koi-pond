"""Render every designed image of the extension into promo/out/, by where each goes.

    pip install playwright && playwright install chromium
    python promo/generator/render.py

Writes the images the stores share (not in git):
    promo/out/store/screenshot-1-pond.png    1280x800, koi over a page
    promo/out/store/screenshot-2-eat.png     1280x800, a word being eaten
    promo/out/store/screenshot-3-tabs.png    1280x800, the same fish in two tabs
    promo/out/store/screenshot-4-tune.png    1280x800, the popup
    promo/out/store/promo-440x280.png        the store's search tile
    promo/out/store/promo-1400x560.png       the marquee
and
    promo/out/social-preview.png             GitHub's preview of the repository, uploaded in its Settings
    promo/out/portfolio.png                  1080x1080, a tile for a job profile's portfolio
and copies the screenshots into docs/screenshots/, which git keeps, for the README.

The fish are real: src/koi.js runs on page.html, a page of placeholder shapes.
Its clock and its dice are this script's, so a render gives the same fish
every time, and a pose is found by trying seeds (SCENES). The popup is
src/popup.html, with the extension's answers stubbed.

Run from anywhere. Set CHROMIUM_PATH to use a Chromium other than Playwright's.
"""
import base64
import json
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

GENERATOR = Path(__file__).resolve().parent
ROOT = GENERATOR.parents[1]
KOI = (ROOT / 'src' / 'koi.js').read_text(encoding='utf-8')
README_SHOTS = ROOT / 'docs' / 'screenshots'

# (layout of page.html, its size, how many fish, how big, seed, seconds they have swum)
SCENES = {
    'pond':   ('article', (1280, 580), 7, 1.25, 21, 13),
    'eat':    ('article', (920, 417), 4, 1, 58, 10),
    'tab1':   ('article', (1280, 800), 6, 1.5, 38, 22),
    'tune':   ('notes', (1280, 580), 12, 1.25, 22, 11),
    'tile':   ('article', (880, 560), 4, 1.75, 20, 20),
    'promo':  ('article', (1280, 800), 6, 1.75, 35, 10),
    'square': ('article', (1280, 800), 5, 2, 12, 7),
}
EATEN = [7, 11, 2]   # 'eat': the words eaten, by their place on the page; the last is caught mid-bite

# Before the page's scripts: a clock that only tick() moves, and seeded dice.
SETUP = """(seed) => {
    let now = 1e6, frames = [], s = seed;
    performance.now = () => now;
    Date.now = () => now;
    window.requestAnimationFrame = f => frames.push(f);
    window.cancelAnimationFrame = () => { frames = []; };
    Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s);
                          t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    window.swim = seconds => { for (let k = 0; k < seconds * 60; k++) { now += 1000 / 60; const due = frames; frames = []; due.forEach(f => f(now)); } };
}"""

# Offer a word to a fish and swim until it bites. Crumbs are the one thing koi.js
# draws with fillRect, so the first one tells. Returns the word's middle, or null.
EAT = """(nth) => {
    const r = document.querySelectorAll('i')[nth].getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    let bitten = false;
    const draw = CanvasRenderingContext2D.prototype.fillRect;
    CanvasRenderingContext2D.prototype.fillRect = function (...a) { bitten = true; return draw.apply(this, a); };
    __koi.offer(x, y);
    for (let k = 0; k < 60 * 60 && !bitten; k++) swim(1 / 60);
    CanvasRenderingContext2D.prototype.fillRect = draw;
    return bitten ? [x, y] : null;
}"""

CURSOR = """([x, y]) => document.body.insertAdjacentHTML('beforeend',
    `<svg style="position:fixed;z-index:2147483647;left:${x}px;top:${y}px;width:38px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))" viewBox="0 0 24 34"><path d="M1.5 1.5v25l6-5.6 4 9.6 4.6-2-4-9.3h8.4z" fill="#111" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>`)"""

# The extension's answer when koi.js asks for the pictures of the fish.
PICTURES = "window.chrome = { runtime: { sendMessage: async m => m.type === 'pictures' ? %s : undefined } };" % json.dumps(
    {f.stem: base64.b64encode(f.read_bytes()).decode() for f in (ROOT / 'src' / 'fish').glob('*.webp')})

POPUP = """window.chrome = {
    tabs: { query: async () => [{ id: 1 }] },
    runtime: { sendMessage: async () => ({ here: 'on', waiting: false, count: %d, size: %s }) },
};"""


def data_url(png):
    return 'data:image/png;base64,' + base64.b64encode(png).decode()


def open_page(browser, layout, size, seed):
    page = browser.new_page(viewport={'width': size[0], 'height': size[1]}, device_scale_factor=2)
    page.goto((GENERATOR / 'page.html').as_uri() + '?' + layout)
    page.evaluate(SETUP, seed)
    page.evaluate(PICTURES)
    page.evaluate(KOI)
    return page


def scene(browser, name):
    """The named scene's page, with its fish posed."""
    layout, size, count, big, seed, seconds = SCENES[name]
    page = open_page(browser, layout, size, seed)
    page.evaluate("([count, size]) => __koi.enter('promo', null, 1, { count, size })", [count, big])
    page.evaluate('swim(%s)' % seconds)
    return page


def captures(browser):
    shots = {}
    for name in ('pond', 'tune', 'tile', 'promo', 'square'):
        page = scene(browser, name)
        page.evaluate('__koi.ready()')
        shots[name] = page.screenshot()
        page.close()

    page = scene(browser, 'eat')
    for nth in EATEN:
        page.evaluate('swim(1.5)')
        word = page.evaluate(EAT, nth)
        if not word:
            raise SystemExit(f'no fish reached word {nth}: try another seed')
    page.evaluate('swim(0.08)')   # the first bite of three
    page.evaluate(CURSOR, [word[0] + 22, word[1] + 10])
    page.evaluate('__koi.ready()')
    shots['eat'] = page.screenshot()
    page.close()

    # The fish of tab 1, handed to tab 2 as background.js does it.
    page = scene(browser, 'tab1')
    page.evaluate('__koi.ready()')
    shots['tab1'] = page.screenshot()
    state = page.evaluate("__koi.leave('promo')")
    page.close()
    page = open_page(browser, 'shop', (1280, 800), 1)
    page.evaluate("state => { state.at = Date.now(); __koi.enter('promo', state, 1, {}); swim(1 / 60); }", state)
    page.evaluate('__koi.ready()')
    shots['tab2'] = page.screenshot()
    page.close()

    page = browser.new_page(viewport={'width': 236, 'height': 150}, device_scale_factor=3)
    page.add_init_script(POPUP % (SCENES['tune'][2], SCENES['tune'][3]))
    page.goto((ROOT / 'src' / 'popup.html').as_uri())
    page.wait_for_function("document.getElementById('count').value !== '–'")
    shots['popup'] = page.screenshot()
    page.close()
    return shots


def lay_out(browser, shots, layout, size, *outs):
    """A designed page beside this script at `size`, with the captures in place, saved at each of `outs`."""
    page = browser.new_page(viewport={'width': size[0], 'height': size[1]})
    file, _, query = layout.partition('?')
    page.goto((GENERATOR / file).as_uri() + ('?' + query if query else ''))
    for name in page.evaluate("[...document.querySelectorAll('[data-capture]')].map(i => i.dataset.capture)"):
        page.evaluate("""([name, src]) => { const img = document.querySelector(`[data-capture="${name}"]`); img.src = src; return img.decode(); }""",
                      [name, data_url(shots[name])])
    page.evaluate('document.fonts.ready')
    png = page.screenshot()
    page.close()
    for out in outs:
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_bytes(png)
        print('wrote ' + out.relative_to(ROOT).as_posix())


def main():
    out = ROOT / 'promo' / 'out'
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None)
        shots = captures(browser)
        for n, name in enumerate(('pond', 'eat', 'tabs', 'tune'), 1):
            file = f'screenshot-{n}-{name}.png'
            lay_out(browser, shots, 'shots.html?' + name, (1280, 800), out / 'store' / file, README_SHOTS / file)
        lay_out(browser, shots, 'promo.html?small', (440, 280), out / 'store' / 'promo-440x280.png')
        lay_out(browser, shots, 'promo.html?marquee', (1400, 560), out / 'store' / 'promo-1400x560.png')
        lay_out(browser, shots, 'promo.html?social', (1280, 640), out / 'social-preview.png')
        lay_out(browser, shots, 'portfolio.html', (1080, 1080), out / 'portfolio.png')
        browser.close()


if __name__ == '__main__':
    main()
