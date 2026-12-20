"""Paint the koi, and their fins and shine, into src/shared/fish/.

    pip install playwright && playwright install chromium
    python packaging/paint_fish.py

Writes src/shared/fish/1.webp to 24.webp (8 kohaku, 8 sanke, 8 showa), the bodies at
720x160; tail.webp, fin.webp and gloss.webp, shared by all of them; 
pellets.webp, their food; and dragon.webp, dragon-tail.webp and
dragon-fin.webp, the rare one.
paint_fish.js, beside this file, does the painting.

Run from anywhere. Set CHROMIUM_PATH to use a Chromium other than Playwright's.
"""
import base64
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

PACKAGING = Path(__file__).resolve().parent
FISH = PACKAGING.parent / 'src' / 'shared' / 'fish'


def main():
    FISH.mkdir(exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None)
        page = browser.new_page()
        page.add_script_tag(path=str(PACKAGING / 'paint_fish.js'))
        total = 0
        for name in page.evaluate('Object.keys(PICTURES)'):
            data = base64.b64decode(page.evaluate('name => picture(name)', name))
            (FISH / f'{name}.webp').write_bytes(data)
            total += len(data)
        print(f'wrote {len(list(FISH.glob("*.webp")))} pictures to src/shared/fish/, {total / 1024:.0f} KB')
        browser.close()


if __name__ == '__main__':
    main()
