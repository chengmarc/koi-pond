"""Make the website's pond photos from src/site/pond/photo.webp, the photo behind the promo images too.

    pip install pillow
    python promo/generator/pond.py

Writes src/site/pond/photo-2400.webp and src/site/pond/photo-1200.webp, which site.css shows behind the page: the large one on
wide windows, the small one on phones. They are mirrored, left for right, for the site's composition (the promo images
show the photo as it is); they keep its 3:2 and are compressed hard, since the page darkens and covers them. Run it
again after changing photo.webp.

photo.webp itself is a koi pond in a Japanese garden: 2400 x 1600, kept at a quality good enough
for the promo images, which show it barely veiled.

Run from anywhere.
"""
from pathlib import Path

from PIL import Image, ImageOps

GENERATOR = Path(__file__).resolve().parent
ROOT = GENERATOR.parents[1]
PHOTO = ROOT / 'src' / 'site' / 'pond' / 'photo.webp'
SIZES = [(2400, 62), (1200, 68)]   # width, WebP quality


def main():
    photo = ImageOps.mirror(Image.open(PHOTO).convert('RGB'))
    for width, quality in SIZES:
        out = ROOT / 'src' / 'site' / 'pond' / f'photo-{width}.webp'
        photo.resize((width, width * photo.height // photo.width), Image.LANCZOS).save(out, 'WEBP', quality=quality, method=6)
        print(f'wrote {out.relative_to(ROOT).as_posix()}  {out.stat().st_size // 1024} KB')


if __name__ == '__main__':
    main()
