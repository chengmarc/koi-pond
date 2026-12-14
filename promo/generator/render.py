"""Film the koi on a real page, frame by frame, into promo/out/preview/.

    pip install playwright && playwright install chromium
    python promo/generator/render.py [url]

Puts src/koi.js straight into the page and drives it the way a person would,
so it shows the fish, not the extension around them (popup, tab switching):
try those with build/chrome/ loaded unpacked. The store images will be
rendered from here too.

Run from anywhere. Set CHROMIUM_PATH to use a Chromium other than Playwright's.
"""
import os
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'promo' / 'out' / 'preview'
URL = 'https://en.wikipedia.org/wiki/Koi'

# The middle of the first long paragraph's first word.
FIRST_WORD = """() => {
    const p = [...document.querySelectorAll('p')].find(e => e.textContent.trim().length > 80);
    if (!p) return null;
    const text = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
    let node = text.nextNode();
    while (node && !node.data.trim()) node = text.nextNode();
    const start = node.data.search(/\\S/), range = document.createRange();
    range.setStart(node, start);
    range.setEnd(node, Math.min(node.length, start + 2));
    let box = range.getBoundingClientRect();
    if (box.top < 0 || box.bottom > innerHeight) {   // a banner pushed it down
        scrollBy(0, box.top - innerHeight / 2);
        box = range.getBoundingClientRect();
    }
    return [box.left + box.width / 2, box.top + box.height / 2];
}"""


def main():
    url = sys.argv[1] if len(sys.argv) > 1 else URL
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None)
        page = browser.new_page(viewport={'width': 1440, 'height': 900}, locale='en-US')

        def grab(name):
            page.screenshot(path=str(OUT / name))
            print(f'wrote promo/out/preview/{name}')

        page.goto(url)
        page.wait_for_timeout(1500)
        page.evaluate((ROOT / 'src' / 'koi.js').read_text(encoding='utf-8'))
        page.evaluate('__koi.start({ count: 8 })')
        page.wait_for_timeout(2500)
        grab('1-arriving.png')
        page.wait_for_timeout(3000)
        grab('2-swimming.png')
        page.evaluate('__koi.feed(1250, 600)')
        page.wait_for_timeout(1800)
        grab('3-feeding.png')
        word = page.evaluate(FIRST_WORD)
        if word:
            page.evaluate('([x, y]) => __koi.offer(x, y)', word)
            page.wait_for_timeout(12000)
            grab('4-ate-word.png')
        browser.close()


if __name__ == '__main__':
    main()
