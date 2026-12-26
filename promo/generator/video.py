"""Record the site in use as a video: the same frames every time it runs.

    pip install playwright imageio-ffmpeg && playwright install chromium
    python promo/generator/video.py

Writes promo/out/video/ (not in git):
    koi-pond.mp4      1920x1080, 60 fps, H.264, no sound: the site, its koi, and a cursor using them
    poster.png        one frame of it, the fish at the food, for where a still is shown first

The page is the site itself, src/ served on this machine, so no network is needed. It runs on render.py's clock and
dice: time moves only when this script says, one sixtieth of a second a frame, and the dice are seeded, so every run
gives the same fish in the same places. CSS transitions are put on the same clock (drive() below), and the visitor's
dragon luck is fixed to a computer without one. The cursor is drawn over the page; the clicks under it are real.

The scenes are SCRIPT, in order. Run with --check to render the first seconds twice and compare them, frame by frame.

Run from anywhere. Set CHROMIUM_PATH to use a Chromium other than Playwright's.
"""
import base64
import functools
import hashlib
import http.server
import os
import subprocess
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

import render   # its clock and dice (SETUP)

GENERATOR = Path(__file__).resolve().parent
ROOT = GENERATOR.parents[1]
OUT = ROOT / 'promo' / 'out' / 'video'

VIEW = (1536, 864)   # the page's size; at SCALE, the video's 1920x1080
SCALE = 1.25         # the page at 125%: at 1.5 (1280x720) it looked a little big
FPS = 60
SEED = 7             # tried: the fish swim in from the right and cross the page
POSTER = 2.7          # seconds in: the fish at the first food
AHEAD = 2.5          # seconds the fish swim before the first frame, so they're already on the page ("They're here now.")

# Before the page's scripts: render.py's clock and dice; the dragon luck of a computer without one (site.js asks
# crypto for it once and keeps it); and drive(), which puts the page's CSS transitions on the same clock.
SETUP = '(' + render.SETUP + ')(%d);' % SEED + """
crypto.randomUUID = () => '00000000-0000-4000-8000-000000000001';
{
  const begun = new WeakMap();
  window.drive = () => {
    const now = performance.now();
    for (const a of document.getAnimations()) {
      if (!begun.has(a)) { begun.set(a, now); a.pause(); }
      const t = now - begun.get(a), end = a.effect.getComputedTiming().endTime;
      if (t >= end) a.finish(); else a.currentTime = t;
    }
  };
}
"""

# The cursor: an arrow over everything, which takes no clicks. press() sinks it a little.
CURSOR = """() => {
  const c = document.createElement('div');
  c.id = 'video-cursor';
  c.style.cssText = 'position:fixed;left:0;top:0;width:24px;height:34px;z-index:2147483647;pointer-events:none;' +
    'transform-origin:2px 2px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.4));display:none';
  c.innerHTML = '<svg viewBox="0 0 24 34" width="24" height="34"><path d="M1.5 1.5v25l6-5.6 4 9.6 4.6-2-4-9.3h8.4z" ' +
    'fill="#111" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>';
  document.documentElement.append(c);
  window.cursorAt = (x, y, pressed) => {
    c.style.display = 'block';
    c.style.transform = `translate(${x}px, ${y}px) scale(${pressed ? 0.86 : 1})`;
  };
}"""

# Where things are, in the page's pixels, when a scene starts: a point, or the middle of an element.
WHERE = """(selector) => { const b = document.querySelector(selector).getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }"""

FEED = (1032, 504)       # open water to the right of the headline
FEED2 = (840, 300)       # up and to the left of the first, where the fish are once they've eaten it
AWAY = (1416, 828)       # where the cursor comes from and goes back to
SCROLL = 758             # the page's end, which brings the panel up to the middle

# The video, scene by scene: (seconds, what happens). glide: the cursor to a point or element; click: a real click
# where the cursor is; scroll: the page, to a position; wait: nothing but the fish.
SCRIPT = [
    (1.0, ('wait',)),
    (1.3, ('glide', FEED)),
    (0.2, ('click',)),
    (0.8, ('wait',)),
    (0.8, ('glide', FEED2)),
    (0.2, ('click',)),
    (3.4, ('wait',)),
    (1.9, ('scroll', SCROLL, AWAY)),
    (1.0, ('glide', '#more')),
    (0.45, ('click',)), (0.45, ('click',)), (0.45, ('click',)),
    (1.2, ('wait',)),
    (0.8, ('glide', '#sizes button:nth-child(4)')),   # Big, not Very big
    (0.2, ('click',)),
    (3.2, ('wait',)),
    (0.8, ('glide', '#toggle')),
    (0.2, ('click',)),
    (2.6, ('wait',)),
    (0.2, ('click',)),
    (2.4, ('wait',)),
    (1.2, ('glide', AWAY)),
    (1.0, ('wait',)),
]


def ease(t):
    return t * t * (3 - 2 * t)


def serve():
    handler = functools.partial(type('Quiet', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *a: None}),
                                directory=ROOT / 'src')
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return f'http://127.0.0.1:{server.server_port}/site/index.html'


def frames(browser, url, seconds=None):
    """Every frame of the video, as PNG bytes, for `seconds` or the whole SCRIPT."""
    page = browser.new_page(viewport={'width': VIEW[0], 'height': VIEW[1]}, device_scale_factor=SCALE, locale='en-US',
                            reduced_motion='no-preference')
    # Chromium's own capture (below) comes back at the viewport's size, in CSS pixels, unless the device scale is set here
    # too; and a capture with a scaled clip instead sets the page's devicePixelRatio back to 1 after the first frame,
    # which draws the fish at two thirds of their places.
    cdp = page.context.new_cdp_session(page)
    cdp.send('Emulation.setDeviceMetricsOverride', {'width': VIEW[0], 'height': VIEW[1], 'deviceScaleFactor': SCALE,
                                                    'mobile': False})
    page.add_init_script(SETUP)
    page.goto(url)
    page.evaluate('document.fonts.ready')
    page.evaluate("Promise.all([...document.images].map(i => i.decode().catch(() => {})))")
    page.evaluate('__koi.ready()')
    page.evaluate(CURSOR)
    page.evaluate('swim(%s)' % AHEAD)
    # Chromium's own capture, lossless but quickly compressed: about five times faster than page.screenshot(), which
    # waits on the page before each one.
    shoot = lambda: base64.b64decode(cdp.send('Page.captureScreenshot', {'format': 'png', 'optimizeForSpeed': True})['data'])
    cursor, scroll, n, limit = list(AWAY), 0, 0, round((seconds or 1e9) * FPS)
    for length, (kind, *args) in SCRIPT:
        count = round(length * FPS)
        start, start_scroll = list(cursor), scroll
        if kind == 'glide':
            to = args[0] if isinstance(args[0], tuple) else page.evaluate(WHERE, args[0])
        if kind == 'scroll':
            to = args[1]
        for k in range(count):
            if n >= limit:
                page.close()
                return
            t = ease((k + 1) / count)
            pressed = False
            if kind in ('glide', 'scroll'):
                cursor = [start[0] + (to[0] - start[0]) * t, start[1] + (to[1] - start[1]) * t]
            if kind == 'scroll':
                scroll = start_scroll + (args[0] - start_scroll) * t
                page.evaluate('y => document.getElementById("scroller").scrollTop = y', scroll)
            if kind == 'click':
                pressed = k < count / 2
                if k == 0:
                    page.mouse.click(*cursor)
            page.mouse.move(*cursor)   # so the page shows what's under the cursor as hovered
            page.evaluate('([x, y, p]) => { cursorAt(x, y, p); swim(1 / 60); drive(); }', [*cursor, pressed])
            yield shoot()
            n += 1
    page.close()


def ffmpeg():
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError:
        return 'ffmpeg'


def record(browser, url):
    OUT.mkdir(parents=True, exist_ok=True)
    video = OUT / 'koi-pond.mp4'
    encoder = subprocess.Popen(
        [ffmpeg(), '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', str(FPS), '-i', '-',
         '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(video)],
        stdin=subprocess.PIPE)
    digest = hashlib.sha256()
    total = round(sum(length * FPS for length, _ in SCRIPT))
    for n, png in enumerate(frames(browser, url)):
        encoder.stdin.write(png)
        digest.update(png)
        if n == round(POSTER * FPS):
            (OUT / 'poster.png').write_bytes(png)
        if n % FPS == 0:
            print(f'\r{n // FPS:3d} / {total // FPS} s', end='', flush=True)
    encoder.stdin.close()
    if encoder.wait():
        raise SystemExit('ffmpeg failed')
    print(f'\rwrote {video.relative_to(ROOT).as_posix()}  {total} frames, {video.stat().st_size / 1e6:.1f} MB')
    print(f'frames sha256 {digest.hexdigest()[:16]}   (the same on every run)')


def check(browser, url, seconds=6):
    """The first `seconds`, rendered twice: every frame should match."""
    runs = [[hashlib.sha256(png).hexdigest() for png in frames(browser, url, seconds)] for _ in range(2)]
    differ = [n for n, (a, b) in enumerate(zip(*runs)) if a != b]
    print(f'{len(runs[0])} frames, {len(differ)} differ' + (f': first at frame {differ[0]}' if differ else ''))
    if differ:
        raise SystemExit(1)


def main():
    url = serve()
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None)
        (check if '--check' in sys.argv else record)(browser, url)
        browser.close()


if __name__ == '__main__':
    main()
