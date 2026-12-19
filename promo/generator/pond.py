"""Make the website's pond photos from bg.jpg, the photo behind the promo images too.

    pip install pillow
    python promo/generator/pond.py

Writes src/site/pond-2400.webp and src/site/pond-1200.webp, which site.css shows behind the page: the large one on
wide windows, the small one on phones. They keep bg.jpg's 3:2 and are compressed hard, since the page darkens and
covers them. Run it again after changing bg.jpg.

Run from anywhere.
"""
from pathlib import Path

from PIL import Image

GENERATOR = Path(__file__).resolve().parent
ROOT = GENERATOR.parents[1]
PHOTO = GENERATOR / 'bg.jpg'
SIZES = [(2400, 62), (1200, 68)]   # width, WebP quality


def main():
    photo = Image.open(PHOTO).convert('RGB')
    for width, quality in SIZES:
        out = ROOT / 'src' / 'site' / f'pond-{width}.webp'
        photo.resize((width, width * photo.height // photo.width), Image.LANCZOS).save(out, 'WEBP', quality=quality, method=6)
        print(f'wrote {out.relative_to(ROOT).as_posix()}  {out.stat().st_size // 1024} KB')


if __name__ == '__main__':
    main()
