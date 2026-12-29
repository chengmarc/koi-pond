"""Render every designed image of the extension into promo/out/, by where each goes.

    pip install playwright pillow && playwright install chromium
    python promo/generator/render.py

Writes the stores' images (not in git) into promo/out/store/, one set for both the Chrome Web Store and Edge Add-ons:
    <language>/              the screenshots in each language (en, es, fr, pt-BR…), for its listing on Chrome and Edge:
        screenshot-1-<language>.png    1280x800, koi coming for food
        screenshot-2-<language>.png    1280x800, the popup
    promo-440x280.png        the stores' small tile
    promo-1400x560.png       the marquee (Chrome), the large tile (Edge)
They show the koi on page.html, an article of our own, with no browser around it. That is what Edge Add-ons asks
for: Microsoft's policy says a listing "must not reference other browsers", and its content must be our own or
licensed; reviewers are said to reject mock browser windows too. Chrome's store takes the same pictures, so there is
one set to keep. (packaging/render_icons.py adds logo-300x300.png beside them, for Edge.)
And
    promo/out/social-preview.png             GitHub's preview of the repository, uploaded in its Settings
    promo/out/portfolio.png                  1080x1080, a tile for a job profile's portfolio
and, into src/site/, which git keeps, what the README, the website and posts elsewhere show:
    social-preview.png                       the same, as the site's link preview
    screenshots/1-feed.jpg…                  the screenshots, in the README

The fish are real: src/shared/koi.js runs on the page. Everything here is on this machine, so no network is needed.
Its clock and its dice are this script's, so a render gives the same fish
every time, and a pose is found by trying seeds (SCENES). The fish gather
around a point of each scene, which only previews can ask of them. The popup
is src/extension/popup.html, with the extension's answers stubbed.

The screenshots speak every language the extension does: the words over them and the article's are i18n.json's, the
popup's are its own. The fish are the same in all of them. The languages render side by side, a few at a time.

Behind the designs is src/site/pond/photo.webp (brand.css), the site's pond too. To try another photo:
    python promo/generator/render.py path/to/photo.jpg
writes the same images, in English only, into promo/out/<the photo's name>/, and leaves src/site/ alone.

Run from anywhere. Set CHROMIUM_PATH to use a Chromium other than Playwright's.
"""
import base64
import json
import os
import sys
from concurrent.futures import ProcessPoolExecutor
from io import BytesIO
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

GENERATOR = Path(__file__).resolve().parent
ROOT = GENERATOR.parents[1]
KOI = (ROOT / 'src' / 'shared' / 'koi.js').read_text(encoding='utf-8')
SITE = ROOT / 'src' / 'site'
WORDS = {lang: words for lang, words in json.loads((GENERATOR / 'i18n.json').read_text(encoding='utf-8')).items() if lang != '_about'}
SCREENSHOTS = ('feed', 'tune')   # in the stores' order
SOCIAL_IMAGE = SITE / 'social-preview.png'   # the site's link preview (og:image)

PAGE = (GENERATOR / 'page.html').as_uri()   # the page the koi swim over: our own

# (the page's size, how many fish, how big, seed, seconds they have swum, (x, y, r): the point they gather around, and
# how far from it they may wander; in the page's pixels, where the layout shows it)
# The screenshots' page is 1280 x 678, which shots.html shows whole; the other layouts crop theirs.
SCENES = {
    'feed':   ((1280, 678), 5, 2, 42, 10, (560, 400, 190)),
    'tune':   ((1280, 678), 12, 1.5, 25, 13, (420, 429, 230)),
    'tile':   ((880, 560), 6, 1.75, 56, 18, (440, 370, 130)),
    'promo':  ((1280, 800), 6, 1.75, 12, 15, (580, 380, 150)),
    'square': ((1280, 800), 5, 2, 50, 8, (560, 420, 150)),
}
# The scenes with a pinch of food: where the click is, the seconds after it the picture is taken, as the fish come for
# it, and where the cursor is by then. The screenshot is about the feeding, so there the food is in the blank margin beside
# the article, all of it landed, with the fish still on their way and the cursor just off it.
FEED = {
    'feed':  ((1085, 370), 1, (1113, 396)),
    'tile':  ((620, 420), 0.55, (620, 420)),
    'promo': ((560, 560), 0.55, (560, 560)),
}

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
    const c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = 76; c.height = 108;
    c.style.cssText = `position:fixed;z-index:2147483647;left:${x}px;top:${y}px;width:38px;height:54px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))`;
    g.scale(76 / 24, 76 / 24);
    const arrow = new Path2D('M1.5 1.5v25l6-5.6 4 9.6 4.6-2-4-9.3h8.4z');
    g.fillStyle = '#111'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.lineJoin = 'round'; g.fill(arrow); g.stroke(arrow);
    document.documentElement.append(c);
}"""


# The extension's answer when koi.js asks for the pictures of the fish.
PICTURES = "window.chrome = { runtime: { sendMessage: async m => m.type === 'pictures' ? %s : undefined } };" % json.dumps(
    {f.stem: base64.b64encode(f.read_bytes()).decode() for f in (ROOT / 'src' / 'shared' / 'fish').glob('*.webp')})

POPUP = """window.chrome = {
    tabs: { query: async () => [{ id: 1 }] },
    storage: { local: { get: async () => ({}) } },
    runtime: { sendMessage: async () => ({ here: 'on', waiting: false, count: %d, size: %s }) },
};"""


def data_url(png):
    return 'data:image/png;base64,' + base64.b64encode(png).decode()


def speak(page, lang):
    """The page's words (data-i18n) in `lang`, from i18n.json; in English, as written."""
    if lang == 'en':
        return
    missing = page.evaluate("""([lang, words]) => {
        document.documentElement.lang = lang;
        const missing = [];
        document.querySelectorAll('[data-i18n]').forEach(n => { const w = words[n.dataset.i18n]; w ? n.textContent = w : missing.push(n.dataset.i18n); });
        return missing;
    }""", [lang, WORDS[lang]])
    if missing:
        raise SystemExit(f'i18n.json: {lang} has no {", ".join(missing)}')


def open_page(browser, size, seed, url=PAGE, lang='en'):
    page = browser.new_page(viewport={'width': size[0], 'height': size[1]}, device_scale_factor=2, locale='en-US')
    page.goto(url)
    speak(page, lang)
    page.wait_for_timeout(1500)
    page.evaluate(SETUP, seed)
    page.evaluate(PICTURES)
    page.evaluate(KOI)
    return page


def scene(browser, name, url=PAGE, scenes=SCENES, lang='en'):
    """The named scene's page, with its fish posed."""
    size, count, big, seed, seconds, lure = scenes[name]
    page = open_page(browser, size, seed, url, lang)
    page.evaluate("([count, size]) => __koi.enter('promo', null, 1, { count, size })", [count, big])
    page.evaluate('([x, y, r]) => __koi.lure(x, y, r)', lure)
    page.evaluate('swim(%s)' % seconds)
    return page


def captures(browser, url=PAGE, scenes=SCENES, feed=FEED, names=tuple(SCENES), lang='en'):
    shots = {}
    for name in names:
        page = scene(browser, name, url, scenes, lang)
        if name in feed:
            click, seconds, cursor = feed[name]
            page.evaluate('([x, y]) => __koi.feed(x, y)', click)
            page.evaluate('swim(%s)' % seconds)
            page.evaluate(CURSOR, cursor)
        page.evaluate('__koi.ready()')
        shots[name] = page.screenshot()
        page.close()

    # popup.css: 268 wide, and 18 either side. The popup speaks the browser's language (i18n.js).
    page = browser.new_page(viewport={'width': 304, 'height': 100}, device_scale_factor=3, locale='en-US' if lang == 'en' else lang)
    page.add_init_script(POPUP % (SCENES['tune'][1], SCENES['tune'][2]))
    page.goto((ROOT / 'src' / 'extension' / 'popup.html').as_uri())
    page.wait_for_function("document.getElementById('count').value !== '–'")
    shots['popup'] = page.screenshot(full_page=True)
    page.close()
    return shots


def lay_out(browser, shots, layout, size, *outs, photo=None, lang='en'):
    """A designed page beside this script at `size`, with the captures in place, saved at each of `outs`;
    with `photo` behind it in place of photo.webp."""
    page = browser.new_page(viewport={'width': size[0], 'height': size[1]})
    file, _, query = layout.partition('?')
    page.goto((GENERATOR / file).as_uri() + ('?' + query if query else ''))
    speak(page, lang)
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


def site_screenshot(name, png):
    """A screenshot as a JPEG in src/site/screenshots/, without a language: 1-feed.jpg."""
    out = SITE / 'screenshots' / name
    Image.open(BytesIO(png)).convert('RGB').save(out, quality=82, optimize=True, progressive=True)
    print('wrote ' + out.relative_to(ROOT).as_posix())


def launch(p):
    return p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None)


def store_file(out, n, lang):
    """Where a screenshot goes: its name says its language, so no two are alike once out of their folders."""
    return out / 'store' / lang / f'screenshot-{n}-{lang}.png'


def screenshots(lang):
    """The screenshots in a language other than English, into promo/out/store/<lang>/."""
    with sync_playwright() as p:
        browser = launch(p)
        shots = captures(browser, names=SCREENSHOTS, lang=lang)
        for n, name in enumerate(SCREENSHOTS, 1):
            lay_out(browser, shots, f'shots.html?{name}', (1280, 800),
                    store_file(ROOT / 'promo' / 'out', n, lang), lang=lang)
        browser.close()


def main():
    photo = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else None
    out = ROOT / 'promo' / 'out' / (photo.stem if photo else '')
    with ProcessPoolExecutor(min(4, os.cpu_count() or 1)) as pool:
        others = [] if photo else [pool.submit(screenshots, lang) for lang in WORDS]
        english(out, photo)
        for other in others:
            other.result()


def english(out, photo):
    """Every image, in English."""
    with sync_playwright() as p:
        browser = launch(p)
        shots = captures(browser)
        for n, name in enumerate(SCREENSHOTS, 1):
            shot = store_file(out, n, 'en')
            lay_out(browser, shots, f'shots.html?{name}', (1280, 800), shot, photo=photo)
            if not photo:
                site_screenshot(f'{n}-{name}.jpg', shot.read_bytes())
        lay_out(browser, shots, 'promo.html?small', (440, 280), out / 'store' / 'promo-440x280.png', photo=photo)
        lay_out(browser, shots, 'promo.html?marquee', (1400, 560), out / 'store' / 'promo-1400x560.png', photo=photo)
        lay_out(browser, shots, 'promo.html?social', (1280, 640), out / 'social-preview.png', *(() if photo else (SOCIAL_IMAGE,)), photo=photo)
        lay_out(browser, shots, 'portfolio.html', (1080, 1080), out / 'portfolio.png', photo=photo)
        browser.close()


if __name__ == '__main__':
    main()
