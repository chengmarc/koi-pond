"""Render every designed image of the extension into promo/out/, by where each goes.

    pip install playwright && playwright install chromium
    python promo/generator/render.py

Writes each store's images (not in git), into promo/out/chrome/ and promo/out/edge/:
    screenshot-1-feed.png    1280x800, koi coming for food
    screenshot-2-pond.png    1280x800, koi over a page
    screenshot-3-tune.png    1280x800, the popup
    promo-440x280.png        the store's search tile
    promo-1400x560.png       the marquee
The Chrome Web Store's show the koi on Google's home page in a browser window. Edge Add-ons' show them on page.html,
an article of our own, with no browser around it: Microsoft's policy says a listing "must not reference other
browsers", and its content must be our own or licensed; reviewers are said to reject mock browser windows too.
And
    promo/out/social-preview.png             GitHub's preview of the repository, uploaded in its Settings
    promo/out/portfolio.png                  1080x1080, a tile for a job profile's portfolio
and copies into docs/, which git keeps, the social preview, which the site shows as its link preview, and the Chrome
Web Store's screenshots, which the README shows, in docs/screenshots/.

The fish are real: src/koi.js runs on the page. Google's is opened live, so this
needs the network. Look at the result: on some days Google has a drawing in
place of its logo.
Its clock and its dice are this script's, so a render gives the same fish
every time, and a pose is found by trying seeds (SCENES). The fish gather
around a point of each scene, which only previews can ask of them. The popup
is src/popup.html, with the extension's answers stubbed.

Behind the designs is src/site/pond.webp (brand.css), the site's pond too. To try another photo:
    python promo/generator/render.py path/to/photo.jpg
writes the same images into promo/out/<the photo's name>/, and leaves docs/ alone.

Run from anywhere. Set CHROMIUM_PATH to use a Chromium other than Playwright's.
"""
import base64
import json
import os
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

GENERATOR = Path(__file__).resolve().parent
ROOT = GENERATOR.parents[1]
KOI = (ROOT / 'src' / 'koi.js').read_text(encoding='utf-8')
SOCIAL_IMAGE = ROOT / 'docs' / 'social-preview.png'   # the site's link preview (index.html's og:image)
README_SHOTS = ROOT / 'docs' / 'screenshots'          # the README's, the Chrome Web Store's screenshots

GOOGLE = 'https://www.google.com/?hl=en&gl=us'
OWN_PAGE = (GENERATOR / 'page.html').as_uri()

# Each store's set: the page the koi swim over, and whether the layouts show only the page (&bare, browser.js).

# (the page's size, how many fish, how big, seed, seconds they have swum, (x, y, r): the point they gather around, and
# how far from it they may wander; in the page's pixels, where the layout shows it)
SCENES = {
    'pond':   ((1280, 580), 7, 1.25, 43, 18, (800, 330, 150)),
    'feed':   ((1280, 580), 5, 2, 51, 14, (600, 300, 150)),
    'tune':   ((1280, 580), 12, 1.5, 29, 13, (420, 380, 230)),
    'tile':   ((880, 560), 6, 1.75, 56, 18, (440, 370, 130)),
    'promo':  ((1280, 800), 6, 1.75, 12, 15, (580, 380, 150)),
    'square': ((1280, 800), 5, 2, 50, 8, (560, 420, 150)),
}
# The scenes with a pinch of food, where the click is; the picture is taken as the fish come for it.
FEED = {'feed': (640, 420), 'tile': (620, 420), 'promo': (560, 560)}

# Edge's screenshots show only the page, with no browser bar above it: so its page is 98 px taller, as tall as Chrome's
# window, and the point the fish gather around half that lower. Other heights pose them otherwise: their own seeds.
EDGE_SCENES = {
    'pond':   ((1280, 678), 7, 1.25, 17, 18, (800, 379, 150)),
    'feed':   ((1280, 678), 5, 2, 40, 14, (600, 349, 150)),
    'tune':   ((1280, 678), 12, 1.5, 25, 13, (420, 429, 230)),
}
EDGE_FEED = {'feed': (640, 469)}

# Each store's set: the page the koi swim over, whether the layouts show only the page (&bare, browser.js), and its
# own scenes.
STORES = {'chrome': (GOOGLE, False, {}, {}), 'edge': (OWN_PAGE, True, EDGE_SCENES, EDGE_FEED)}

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

CURSOR = """([x, y]) => {
    const c = document.createElement('canvas'), g = c.getContext('2d');   // Google's page refuses markup
    c.width = 76; c.height = 108;
    c.style.cssText = `position:fixed;z-index:2147483647;left:${x}px;top:${y}px;width:38px;height:54px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))`;
    g.scale(76 / 24, 76 / 24);
    const arrow = new Path2D('M1.5 1.5v25l6-5.6 4 9.6 4.6-2-4-9.3h8.4z');
    g.fillStyle = '#111'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.lineJoin = 'round'; g.fill(arrow); g.stroke(arrow);
    document.documentElement.append(c);
}"""


# The extension's answer when koi.js asks for the pictures of the fish.
PICTURES = "window.chrome = { runtime: { sendMessage: async m => m.type === 'pictures' ? %s : undefined } };" % json.dumps(
    {f.stem: base64.b64encode(f.read_bytes()).decode() for f in (ROOT / 'src' / 'fish').glob('*.webp')})

POPUP = """window.chrome = {
    tabs: { query: async () => [{ id: 1 }] },
    storage: { local: { get: async () => ({}) } },
    runtime: { sendMessage: async () => ({ here: 'on', waiting: false, count: %d, size: %s }) },
};"""


def data_url(png):
    return 'data:image/png;base64,' + base64.b64encode(png).decode()


def open_page(browser, size, seed, url=GOOGLE):
    page = browser.new_page(viewport={'width': size[0], 'height': size[1]}, device_scale_factor=2, locale='en-US')
    page.goto(url)
    page.wait_for_timeout(1500)
    page.evaluate(SETUP, seed)
    page.evaluate(PICTURES)
    page.evaluate(KOI)
    return page


def scene(browser, name, url=GOOGLE, scenes=SCENES):
    """The named scene's page, with its fish posed."""
    size, count, big, seed, seconds, lure = scenes[name]
    page = open_page(browser, size, seed, url)
    page.evaluate("([count, size]) => __koi.enter('promo', null, 1, { count, size })", [count, big])
    page.evaluate('([x, y, r]) => __koi.lure(x, y, r)', lure)
    page.evaluate('swim(%s)' % seconds)
    return page


def captures(browser, url=GOOGLE, scenes={}, feed={}):
    scenes, feed = {**SCENES, **scenes}, {**FEED, **feed}
    shots = {}
    if url == GOOGLE:   # for the browser window's tab
        page = browser.new_page()
        shots['favicon'] = page.goto('https://www.google.com/favicon.ico').body()
        page.close()
    for name in SCENES:
        page = scene(browser, name, url, scenes)
        if name in feed:
            page.evaluate('([x, y]) => __koi.feed(x, y)', feed[name])
            page.evaluate('swim(0.55)')
            page.evaluate(CURSOR, feed[name])
        page.evaluate('__koi.ready()')
        shots[name] = page.screenshot()
        page.close()

    page = browser.new_page(viewport={'width': 304, 'height': 100}, device_scale_factor=3)   # popup.css: 268 wide, and 18 either side
    page.add_init_script(POPUP % (SCENES['tune'][1], SCENES['tune'][2]))
    page.goto((ROOT / 'src' / 'popup.html').as_uri())
    page.wait_for_function("document.getElementById('count').value !== '–'")
    shots['popup'] = page.screenshot(full_page=True)
    page.close()
    return shots


def lay_out(browser, shots, layout, size, *outs, photo=None):
    """A designed page beside this script at `size`, with the captures in place, saved at each of `outs`;
    with `photo` behind it in place of pond.webp."""
    page = browser.new_page(viewport={'width': size[0], 'height': size[1]})
    file, _, query = layout.partition('?')
    page.goto((GENERATOR / file).as_uri() + ('?' + query if query else ''))
    if photo:
        page.evaluate("src => document.body.style.setProperty('--photo', `url('${src}')`)", photo.as_uri())
    page.evaluate("""() => new Promise(done => { const i = new Image(); i.onload = i.onerror = done;
                      i.src = getComputedStyle(document.body).backgroundImage.match(/url\\("(.+?)"\\)/)[1]; })""")
    for name in page.evaluate("[...new Set([...document.querySelectorAll('[data-capture]')].map(i => i.dataset.capture))]"):
        page.evaluate("""([name, src]) => Promise.all([...document.querySelectorAll(`[data-capture="${name}"]`)].map(img => { img.src = src; return img.decode(); }))""",
                      [name, data_url(shots[name])])
    page.evaluate('document.fonts.ready')
    png = page.screenshot()
    page.close()
    for out in outs:
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_bytes(png)
        print('wrote ' + out.relative_to(ROOT).as_posix())


def main():
    photo = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else None
    out = ROOT / 'promo' / 'out' / (photo.stem if photo else '')
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None)
        for store, (url, bare, scenes, feed) in STORES.items():
            shots = captures(browser, url, scenes, feed)
            flag = '&bare' if bare else ''
            for n, name in enumerate(('feed', 'pond', 'tune'), 1):
                file = f'screenshot-{n}-{name}.png'
                readme = (README_SHOTS / file,) if store == 'chrome' and not photo else ()
                lay_out(browser, shots, f'shots.html?{name}{flag}', (1280, 800), out / store / file, *readme, photo=photo)
            lay_out(browser, shots, f'promo.html?small{flag}', (440, 280), out / store / 'promo-440x280.png', photo=photo)
            lay_out(browser, shots, f'promo.html?marquee{flag}', (1400, 560), out / store / 'promo-1400x560.png', photo=photo)
            if store == 'chrome':
                lay_out(browser, shots, 'promo.html?social', (1280, 640), out / 'social-preview.png', *(() if photo else (SOCIAL_IMAGE,)), photo=photo)
                lay_out(browser, shots, 'portfolio.html', (1080, 1080), out / 'portfolio.png', photo=photo)
        browser.close()


if __name__ == '__main__':
    main()
