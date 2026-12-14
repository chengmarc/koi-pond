// Koi: fish swim through the page's empty space, steer around text and images,
// scatter from a fast cursor, eat food you drop with a click, and nibble the word
// your cursor rests on. Eaten words are painted over, never removed from the DOM,
// and come back when the fish leave.
//
// The fish live in the window, not the page: background.js carries them between tabs
// (leave() hands them over, enter() takes them in). So the simulation runs in window
// pixels, the same at any zoom level; page pixels times st.zoom gives window pixels.
(() => {
  if (window.__koi) return;

  // The pictures in src/fish/ (packaging/paint_fish.py), and their sizes: 24 koi, and the parts they share.
  const KOI = 24;
  const SHARED = ['tail', 'fin', 'gloss'];
  const PICTURE = { tail: [260, 300], fin: [220, 200], gloss: [720, 160], koi: [720, 160] };
  const BODY = 720;           // a body's length in its picture
  const JOINTS = 10;          // points along the spine
  // Half the body's width along its length, as a share of the length.
  const WIDTH = [0, 0.053, 0.083, 0.1, 0.108, 0.108, 0.102, 0.088, 0.07, 0.049, 0.031, 0.024];
  const LIGHT = -2.2;         // where the light comes from, as an angle on the page

  const OBSTACLES = 'p,h1,h2,h3,h4,h5,h6,li,img,video,picture,svg,pre,table,blockquote,figure,button,input,textarea,select,dd,dt,label,iframe,canvas';
  const INTERACTIVE = 'a,button,input,textarea,select,label,summary,[role="button"],[contenteditable=""],[contenteditable="true"]';

  const REPORT_EVERY = 250;   // ms between reports to background.js
  const CATCH_UP = 1500;      // ms; after a longer absence the pond was paused, not swimming

  let st = null;
  let eaten = { pond: null, words: [] };   // this page's eaten words, kept while the fish are in another tab

  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  function makeFish(W, H) {
    // One that isn't in the pond yet: there are more pictures than fish.
    const taken = new Set(st.fish.map((f) => f.koi));
    const koi = pick(Array.from({ length: KOI }, (_, k) => k + 1).filter((k) => !taken.has(k)));
    const base = rand(93, 144);   // its length at 100%
    const len = base * st.size;
    const side = Math.floor(rand(0, 4));
    const x = side === 0 ? -60 : side === 1 ? W + 60 : rand(0, W);
    const y = side === 2 ? -60 : side === 3 ? H + 60 : rand(0, H);
    const heading = Math.atan2(H / 2 - y, W / 2 - x) + rand(-0.4, 0.4);
    const seg = len / (JOINTS - 1);
    const spine = Array.from({ length: JOINTS }, (_, k) => ({ x: x - Math.cos(heading) * seg * k, y: y - Math.sin(heading) * seg * k }));
    return {
      koi, base, len, seg, spine, heading, speed: rand(45, 70), cruise: rand(45, 70),
      phase: rand(0, 6), wander: rand(0, 6), target: null, busy: null, exit: null,
    };
  }

  // ---------- page geometry ----------
  function scanObstacles() {
    const rects = [];
    const W = innerWidth, H = innerHeight, z = st.zoom;
    for (const el of document.querySelectorAll(OBSTACLES)) {
      if (rects.length > 400) break;
      if (st.host.contains(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.top > H || r.right < 0 || r.left > W) continue;
      if (r.width * r.height > W * H * 0.6) continue;
      rects.push({ l: r.left * z, t: r.top * z, r: r.right * z, b: r.bottom * z });
    }
    return rects;
  }

  // x, y in page pixels, as in mouse events; the box is in page pixels too.
  function wordAt(x, y) {
    const range = document.caretRangeFromPoint && document.caretRangeFromPoint(x, y);
    if (!range || range.startContainer.nodeType !== 3) return null;
    const node = range.startContainer;
    if (st.host.contains(node)) return null;
    const text = node.data;
    const isWord = (c) => /[\p{L}\p{N}]/u.test(c);
    let a = range.startOffset, b = range.startOffset;
    while (a > 0 && isWord(text[a - 1])) a--;
    while (b < text.length && isWord(text[b])) b++;
    if (b - a < 2) return null;
    const r = document.createRange();
    r.setStart(node, a);
    r.setEnd(node, b);
    const box = r.getBoundingClientRect();
    if (x < box.left - 2 || x > box.right + 2 || y < box.top - 2 || y > box.bottom + 2) return null;
    let bg = 'rgb(255, 255, 255)';
    for (let e = node.parentElement; e; e = e.parentElement) {
      const c = getComputedStyle(e).backgroundColor;
      const m = c.match(/rgba?\(([^)]+)\)/);
      if (m && (m[1].split(',')[3] === undefined || parseFloat(m[1].split(',')[3]) > 0.5)) { bg = c; break; }
    }
    const ink = getComputedStyle(node.parentElement).color;
    return { x: box.left + scrollX, y: box.top + scrollY, w: box.width, h: box.height, bg, ink };
  }

  // ---------- simulation ----------
  function steer(f, dt) {
    const { W, H, obstacles } = st;
    const head = f.spine[0];
    let dx = Math.cos(f.heading), dy = Math.sin(f.heading);

    // Grow or shrink into the chosen size. Bigger fish swim faster and turn wider, so
    // they bend the way small ones do.
    f.len += (f.base * st.size - f.len) * Math.min(1, dt * 4);
    f.seg = f.len / (JOINTS - 1);
    const pace = Math.sqrt(f.len / 79);       // the speeds and distances below suit a fish this long
    const reach = Math.max(1, f.len / 79);

    let ax = 0, ay = 0;

    f.wander += rand(-1.2, 1.2) * dt;
    ax += Math.cos(f.heading + Math.sin(f.wander) * 1.1) * 0.6;
    ay += Math.sin(f.heading + Math.sin(f.wander) * 1.1) * 0.6;

    // Steer around text: look ahead and push away from what's there.
    if (!f.exit) {
      const look = 34 + f.len * 0.4;
      const px = head.x + dx * look, py = head.y + dy * look;
      for (const o of f.busy ? [] : obstacles) {   // a word to eat is in the text: go in
        const m = 10;
        if (px > o.l - m && px < o.r + m && py > o.t - m && py < o.b + m) {
          const cx = (o.l + o.r) / 2, cy = (o.t + o.b) / 2;
          const nx = (px - cx) / Math.max(1, o.r - o.l), ny = (py - cy) / Math.max(1, o.b - o.t);
          if (Math.abs(nx) > Math.abs(ny)) ax += Math.sign(nx) * 2.2; else ay += Math.sign(ny) * 2.2;
        }
      }
      const edge = 50 * reach;
      if (head.x < edge) ax += 2; if (head.x > W - edge) ax -= 2;
      if (head.y < edge) ay += 2; if (head.y > H - edge) ay -= 2;
    }

    // Food, a word to eat, or the way out.
    let goal = null;
    if (f.exit) goal = f.exit;
    else if (f.busy) goal = { x: (f.busy.x - scrollX + f.busy.w / 2) * st.zoom, y: (f.busy.y - scrollY + f.busy.h / 2) * st.zoom };
    else {
      let best = 420 * 420;
      for (const p of st.food) {
        const d = (p.x - head.x) ** 2 + (p.y - head.y) ** 2;
        if (d < best) { best = d; goal = p; }
      }
    }
    if (goal) {
      const gx = goal.x - head.x, gy = goal.y - head.y;
      const d = Math.hypot(gx, gy) || 1;
      ax += (gx / d) * 3.2; ay += (gy / d) * 3.2;
    }

    // A fast cursor scares them.
    const c = st.cursor;
    const cd = Math.hypot(c.x - head.x, c.y - head.y);
    let flee = 0;
    if (c.speed > 600 && cd < 140 && !f.exit) {
      ax += ((head.x - c.x) / cd) * 5; ay += ((head.y - c.y) / cd) * 5;
      flee = 1;
    }

    const want = Math.atan2(dy + ay * 0.5, dx + ax * 0.5);
    let turn = want - f.heading;
    while (turn > Math.PI) turn -= 2 * Math.PI;
    while (turn < -Math.PI) turn += 2 * Math.PI;
    const most = Math.min(2.6 / pace, Math.max(f.speed, f.cruise * pace) / (f.len * 0.42)) * dt;   // any tighter and it curls into a ball
    f.heading += Math.max(-most, Math.min(most, turn));
    // Close to the goal but facing away: slow down to turn, or it circles forever.
    if (goal && !f.exit && Math.abs(turn) > 0.8 && Math.hypot(goal.x - head.x, goal.y - head.y) < f.len * 1.5) f.speed *= 1 - Math.min(1, dt * 3);
    const target = (f.exit ? 160 : flee ? 230 : goal ? 110 : f.cruise) * pace;
    f.speed += (target - f.speed) * Math.min(1, dt * 2.5);
    f.phase += dt * (3 + f.speed / 22);

    head.x += Math.cos(f.heading) * f.speed * dt;
    head.y += Math.sin(f.heading) * f.speed * dt;
    for (let k = 1; k < f.spine.length; k++) {
      const a = f.spine[k - 1], b = f.spine[k];
      const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      b.x = a.x + ((b.x - a.x) / d) * f.seg;
      b.y = a.y + ((b.y - a.y) / d) * f.seg;
    }

    // Eat whatever is under the mouth.
    st.food = st.food.filter((p) => {
      if (Math.hypot(p.x - head.x, p.y - head.y) < 12 * reach) { ripple(p.x, p.y, 18); f.speed += 60; return false; }
      return true;
    });
    if (f.busy && Math.hypot(goal.x - head.x, goal.y - head.y) < 16 * reach) {
      f.busy.t0 = performance.now();
      eaten.words.push(f.busy);
      ripple(goal.x, goal.y, 26);
      crumbs(goal.x, goal.y, f.busy.ink);
      f.busy = null;
      f.heading += Math.PI * rand(0.6, 1);
    }
  }

  function ripple(x, y, r) {
    st.ripples.push({ x: x + scrollX * st.zoom, y: y + scrollY * st.zoom, r, t0: performance.now() });
  }

  function crumbs(x, y, ink) {
    for (let k = 0; k < 9; k++) {
      st.crumbs.push({ x: x + scrollX * st.zoom, y: y + scrollY * st.zoom, vx: rand(-60, 60), vy: rand(-80, 20), ink, t0: performance.now() });
    }
  }

  // ---------- drawing ----------
  // The pictures come from background.js, as the page can't read the extension's files, and are kept at the size
  // they're drawn, so the canvas isn't shrinking large ones every frame.
  const pictures = new Map();   // name -> { blob, bitmap, level: its size as a share of the original, busy }
  let fetching = Promise.resolve();

  function fetchPictures() {
    const names = [...SHARED, ...st.fish.map((f) => String(f.koi))].filter((n) => !pictures.has(n));
    if (!names.length) return;
    for (const n of names) pictures.set(n, {});
    fetching = Promise.resolve(send({ type: 'pictures', names })).then((files) => {
      for (const n of names) {
        if (!files || !files[n]) { pictures.delete(n); continue; }
        pictures.get(n).blob = new Blob([Uint8Array.from(atob(files[n]), (c) => c.charCodeAt(0))], { type: 'image/webp' });
      }
    });
  }

  // A picture for a fish this long, or null while it's on its way.
  function picture(name, len) {
    const p = pictures.get(String(name));
    if (!p || !p.blob) return null;
    const px = len * (window.devicePixelRatio || 1) / st.zoom;
    const level = px > BODY / 2 ? 1 : px > BODY / 4 ? 1 / 2 : 1 / 4;
    if (p.level !== level && !p.busy) {
      const [w, h] = PICTURE[name] || PICTURE.koi;
      p.busy = createImageBitmap(p.blob, { resizeWidth: w * level, resizeHeight: h * level, resizeQuality: 'high' })
        .then((bitmap) => { if (p.bitmap) p.bitmap.close(); p.bitmap = bitmap; p.level = level; }, () => {})
        .then(() => { p.busy = null; });
    }
    return p.bitmap || null;
  }

  function swimPoints(f) {
    // Undulate the drawn body around the simulated spine.
    return f.spine.map((p, k) => {
      const a = f.spine[Math.max(0, k - 1)], b = f.spine[Math.min(f.spine.length - 1, k + 1)];
      const ang = Math.atan2(b.y - a.y, b.x - a.x) + Math.PI / 2;
      const amp = f.len * 0.085 * (k / (f.spine.length - 1)) ** 1.4;
      const o = Math.sin(f.phase - k * 0.75) * amp;
      return { x: p.x + Math.cos(ang) * o, y: p.y + Math.sin(ang) * o };
    });
  }

  // The point a share s of the way from mouth to tail, and the direction of the body there: a smooth curve through pts.
  function along(pts, s) {
    const n = pts.length - 1, i = Math.min(n - 1, Math.floor(s * n)), t = s * n - i;
    const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(n, i + 2)];
    const at = (k) => b[k] + 0.5 * t * (c[k] - a[k] + t * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + t * (3 * b[k] - a[k] - 3 * c[k] + d[k])));
    const by = (k) => c[k] - a[k] + 2 * t * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) + 3 * t * t * (3 * b[k] - a[k] - 3 * c[k] + d[k]);
    return { x: at('x'), y: at('y'), a: Math.atan2(by('y'), by('x')) };
  }

  function widthAt(s) {
    const k = s * (WIDTH.length - 1), i = Math.min(WIDTH.length - 2, Math.floor(k));
    return WIDTH[i] + (WIDTH[i + 1] - WIDTH[i]) * (k - i);
  }

  // From here on, draw at p, along its direction, in the units of the pictures.
  function place(ctx, base, p, a, sx, sy) {
    const c = Math.cos(a), s = Math.sin(a);
    ctx.setTransform(base * c * sx, base * s * sx, -base * s * sy, base * c * sy, base * p.x, base * p.y);
  }

  function drawFish(ctx, f) {
    const body = picture(f.koi, f.len), big = 144 * st.size;   // one size of the shared pictures for all the fish
    const tail = picture('tail', big), fin = picture('fin', big), gloss = picture('gloss', big);
    if (!body || !tail || !fin || !gloss) return;
    const pts = swimPoints(f), k = f.len / BODY;
    const base = (window.devicePixelRatio || 1) / st.zoom;
    const slices = Math.round(Math.max(16, Math.min(56, f.len / 5)));
    const joints = Array.from({ length: slices }, (_, i) => along(pts, (i + 0.5) / slices));
    ctx.save();

    // Shadow on the page below the water: outlines inside one another, for a soft edge.
    ctx.translate(f.len * 0.045, f.len * 0.08);
    ctx.fillStyle = 'rgba(12,36,48,0.052)';
    for (let ring = 0; ring < 7; ring++) {
      const grow = f.len * (0.016 - ring * 0.0065);
      ctx.beginPath();
      for (const side of [1, -1]) {
        for (let i = 0; i <= 14; i++) {
          const s = side > 0 ? i / 14 : 1 - i / 14, p = along(pts, s), w = side * Math.max(0, f.len * widthAt(s) + grow);
          const end = s === 0 ? -grow : s === 1 ? grow : 0;
          ctx.lineTo(p.x - Math.sin(p.a) * w + Math.cos(p.a) * end, p.y + Math.cos(p.a) * w + Math.sin(p.a) * end);
        }
      }
      ctx.fill();
    }

    // Tail fin: slices too, swinging a beat behind the body.
    const root = along(pts, 0.965), before = along(pts, 0.87);
    const bend = Math.atan2(Math.sin(root.a - before.a), Math.cos(root.a - before.a));
    const curl = Math.sin(f.phase - JOINTS * 0.75) * 0.55 + bend * 1.5;
    const n = 14, long = 238 / n, p = { x: root.x - Math.cos(root.a) * 12 * k, y: root.y - Math.sin(root.a) * 12 * k };
    for (let i = 0, a = root.a; i < n; i++) {
      a += curl / n;
      place(ctx, base, p, a, k, k);
      const w = tail.width / n;
      ctx.drawImage(tail, i * w, 0, w, tail.height, 0, -93, long + 0.6, 186);
      p.x += Math.cos(a) * long * k; p.y += Math.sin(a) * long * k;
    }

    // Two pairs of fins, sculling.
    for (const [s, size, open] of [[0.225, 0.82, 0.95], [0.56, 0.43, 0.62]]) {
      const q = along(pts, s), w = f.len * widthAt(s) * 0.8;
      for (const side of [-1, 1]) {
        const at = { x: q.x - Math.sin(q.a) * w * side, y: q.y + Math.cos(q.a) * w * side };
        place(ctx, base, at, q.a + side * (open + 0.16 * Math.sin(f.phase * 0.5 + side)), k * size, k * size * side);
        ctx.drawImage(fin, -14, -100, 220, 200);
      }
    }

    // The body, tail first, each slice lapping over the next so no gap opens on the outside of a bend.
    const step = BODY / slices, lap = step * 0.35, u = body.width / BODY;
    for (let i = slices - 1; i >= 0; i--) {
      const from = Math.max(0, i * step - lap), to = Math.min(BODY, (i + 1) * step + lap);
      place(ctx, base, joints[i], joints[i].a, k, k);
      ctx.drawImage(body, from * u, 0, (to - from) * u, body.height, from - (i + 0.5) * step, -80, to - from, 160);
    }
    // Shine, on the side that faces the light.
    const v = gloss.width / BODY;
    for (let i = 0; i < slices; i++) {
      const lit = -Math.sin(joints[i].a - LIGHT);   // which flank, and how squarely
      if (Math.abs(lit) < 0.03) continue;
      place(ctx, base, joints[i], joints[i].a, k, k * Math.sign(lit));
      ctx.globalAlpha = Math.abs(lit) * 0.95;
      ctx.drawImage(gloss, i * step * v, 0, step * v, gloss.height, -step / 2, -80, step + 0.5, 160);
    }
    ctx.restore();
  }

  function draw(now) {
    const { ctx, W, H, zoom } = st;
    const sx = scrollX * zoom, sy = scrollY * zoom;
    ctx.clearRect(0, 0, W, H);

    // Eaten words: the page's own background painted over them, a bite at a time.
    for (const e of eaten.words) {
      const k = Math.min(1, (now - e.t0) / 450);
      const bites = Math.ceil(k * 3) / 3;
      const x = e.x * zoom - sx, y = e.y * zoom - sy, w = e.w * zoom, h = e.h * zoom;
      if (y + h < 0 || y > H) continue;
      ctx.fillStyle = e.bg;
      ctx.beginPath();
      ctx.rect(x - 1, y - 1, (w + 2) * bites + 1, h + 2);   // 1 more, so no seam shows before the arc
      ctx.fill();
      if (bites < 1) {
        ctx.beginPath();
        ctx.arc(x + (w + 2) * bites, y + h / 2, h * 0.55, -Math.PI / 2, Math.PI / 2);
        ctx.fill();
      }
    }

    for (const p of st.food) {
      const age = (now - p.t0) / 1000;
      p.y += Math.sin(age * 2 + p.x) * 0.05;
      ctx.fillStyle = `rgba(120,78,38,${Math.max(0, 1 - age / 12)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    st.food = st.food.filter((p) => now - p.t0 < 12000);

    for (const r of st.ripples) {
      const k = (now - r.t0) / 1400;
      ctx.strokeStyle = `rgba(90,130,160,${0.45 * (1 - k)})`;
      ctx.lineWidth = 1.5;
      for (const m of [1, 0.6]) {
        ctx.beginPath();
        ctx.ellipse(r.x - sx, r.y - sy, r.r * (0.4 + k * 2.2) * m, r.r * (0.3 + k * 1.6) * m, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    st.ripples = st.ripples.filter((r) => now - r.t0 < 1400);

    for (const c of st.crumbs) {
      const t = (now - c.t0) / 1000;
      ctx.fillStyle = c.ink;
      ctx.globalAlpha = Math.max(0, 1 - t / 0.8);
      ctx.fillRect(c.x - sx + c.vx * t, c.y - sy + c.vy * t + 140 * t * t, 2, 2);
      ctx.globalAlpha = 1;
    }
    st.crumbs = st.crumbs.filter((c) => now - c.t0 < 800);

    for (const f of st.fish) drawFish(ctx, f);
  }

  function frame(now) {
    if (!st) return;
    const dt = Math.min(0.05, (now - st.last) / 1000);
    st.last = now;
    if (now - st.scanned > 400) { st.obstacles = scanObstacles(); st.scanned = now; }
    st.cursor.speed *= 0.9;

    // A cursor resting on a word for 0.7s offers it to the nearest idle fish.
    const c = st.cursor;
    if (!st.leaving && c.still && now - c.still > 700 && !c.offered) {
      c.offered = true;
      const w = wordAt(c.x / st.zoom, c.y / st.zoom);
      if (w && !st.fish.some((f) => f.busy && f.busy.x === w.x && f.busy.y === w.y)) {
        let best = null, bd = Infinity;
        for (const f of st.fish) {
          if (f.busy || f.exit) continue;
          const d = Math.hypot(f.spine[0].x - c.x, f.spine[0].y - c.y);
          if (d < bd) { bd = d; best = f; }
        }
        if (best) best.busy = w;
      }
    }

    for (const f of st.fish) steer(f, dt);
    draw(now);
    if (now - st.reported > REPORT_EVERY) report(now);
    st.fish = st.fish.filter((f) => !f.exit || !outside(f));
    if (st.leaving && !st.fish.length) {
      teardown();
      return;
    }
    st.raf = requestAnimationFrame(frame);
  }

  // ---------- handing the pond over ----------
  // Page clocks start at zero on every page, so moments travel as ages. Words and the
  // cursor belong to the page and stay behind.
  function pack(now) {
    return {
      at: Date.now(),
      fish: st.fish.map((f) => ({ ...f, busy: null })),
      food: st.food.map((p) => ({ x: p.x, y: p.y, age: now - p.t0 })),
      ripples: st.ripples.map((r) => ({ x: r.x - scrollX * st.zoom, y: r.y - scrollY * st.zoom, r: r.r, age: now - r.t0 })),
    };
  }

  function unpack(state) {
    const now = performance.now();
    const away = Math.max(0, Date.now() - state.at);
    const missed = away < CATCH_UP ? away : 0;
    st.fish = state.fish;
    st.food = state.food.map((p) => ({ x: p.x, y: p.y, t0: now - p.age - missed }));
    st.ripples = state.ripples.map((r) => ({ x: r.x + scrollX * st.zoom, y: r.y + scrollY * st.zoom, r: r.r, t0: now - r.age - missed }));
    // Swim the moments the switch took.
    for (let left = missed / 1000; left > 0; left -= 1 / 60) {
      for (const f of st.fish) steer(f, Math.min(left, 1 / 60));
    }
  }

  // Previews run this file without the extension around it; an updated extension orphans it.
  function send(msg) {
    try { return chrome.runtime.sendMessage(msg).catch(() => {}); } catch { /* nobody to tell */ }
  }

  function report(now = performance.now()) {
    if (!st || !st.pond || st.leaving) return;
    st.reported = now;
    send({ type: 'report', pond: st.pond, state: pack(now) });
  }

  // The koi are in this window but maybe not here yet: ask.
  function hello() {
    if (!st && !document.hidden && !document.prerendering) send({ type: 'hello' });
  }

  // ---------- how many, how big ----------
  const staying = () => st.fish.filter((f) => !f.exit);

  function outside(f) {
    const h = f.spine[0], m = f.len + 40;   // all of it, tail included
    return h.x < -m || h.x > st.W + m || h.y < -m || h.y > st.H + m;
  }

  // Off to the nearest edge.
  function sendOff(f) {
    const h = f.spine[0], m = f.len + 240;
    const exits = [{ x: -m, y: h.y }, { x: st.W + m, y: h.y }, { x: h.x, y: -m }, { x: h.x, y: st.H + m }];
    exits.sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y));
    f.exit = exits[0];
    f.busy = null;
  }

  // Extra fish swim out; missing ones turn back if still on their way out, or swim in.
  function setCount(count) {
    for (const f of staying().slice(count)) sendOff(f);
    for (const f of st.fish) if (f.exit && staying().length < count) f.exit = null;
    while (staying().length < count) st.fish.push(makeFish(st.W, st.H));
    fetchPictures();
  }

  // count, size: either may be missing, to leave it as it is.
  function tune({ count, size }) {
    if (!st || st.leaving) return;
    if (size) st.size = size;
    if (count) setCount(count);
  }

  // ---------- lifecycle ----------
  function resize() {
    const dpr = window.devicePixelRatio || 1;
    st.W = innerWidth * st.zoom; st.H = innerHeight * st.zoom;
    st.canvas.width = innerWidth * dpr; st.canvas.height = innerHeight * dpr;
    st.ctx.setTransform(dpr / st.zoom, 0, 0, dpr / st.zoom, 0, 0);
  }

  // opts: pond (its id), zoom, state (a pond handed over; without one, new fish),
  // count (without one, as many as suit the window) and size (1 is 100%).
  function start(opts = {}) {
    if (st) return;
    if (!opts.pond || eaten.pond !== opts.pond) eaten = { pond: opts.pond || null, words: [] };
    const host = document.createElement('div');
    host.style.all = 'initial';
    Object.assign(host.style, { position: 'fixed', left: '0', top: '0', width: '100vw', height: '100vh', zIndex: '2147483646', pointerEvents: 'none' });
    const root = host.attachShadow({ mode: 'closed' });
    const canvas = document.createElement('canvas');
    Object.assign(canvas.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', pointerEvents: 'none' });
    root.appendChild(canvas);
    document.documentElement.appendChild(host);

    st = {
      pond: opts.pond || null, zoom: opts.zoom || 1, size: opts.size || 1, reported: 0,
      host, canvas, ctx: canvas.getContext('2d'), W: 0, H: 0, fish: [], food: [], ripples: [], crumbs: [],
      obstacles: [], scanned: 0, last: performance.now(), leaving: false,
      cursor: { x: -999, y: -999, speed: 0, still: 0, offered: false, t: 0 },
    };
    resize();
    st.obstacles = scanObstacles();
    if (opts.state) unpack(opts.state);
    const count = opts.count || (!opts.state && Math.round(Math.min(9, Math.max(4, (st.W * st.H) / 180000))));
    if (count) setCount(count);
    fetchPictures();

    st.onMove = (e) => {
      const now = performance.now();
      const c = st.cursor;
      const x = e.clientX * st.zoom, y = e.clientY * st.zoom;
      const d = Math.hypot(x - c.x, y - c.y);
      c.speed = Math.max(c.speed, (d / Math.max(1, now - c.t)) * 1000);
      c.x = x; c.y = y; c.t = now;
      c.still = now; c.offered = false;
    };
    st.onClick = (e) => {
      if (e.target.closest && e.target.closest(INTERACTIVE)) return;
      if (String(getSelection())) return;
      const x = e.clientX * st.zoom, y = e.clientY * st.zoom;
      for (let k = 0; k < 6; k++) st.food.push({ x: x + rand(-14, 14), y: y + rand(-14, 14), t0: performance.now() });
      ripple(x, y, 30);
    };
    st.onResize = () => resize();
    window.addEventListener('pointermove', st.onMove, true);
    window.addEventListener('click', st.onClick, true);
    window.addEventListener('resize', st.onResize);
    st.raf = requestAnimationFrame(frame);
  }

  function stop() {
    if (!st || st.leaving) return;
    st.leaving = true;
    for (const f of st.fish) sendOff(f);
    eaten = { pond: null, words: [] };  // the words come back as the fish go
  }

  function teardown() {
    cancelAnimationFrame(st.raf);
    window.removeEventListener('pointermove', st.onMove, true);
    window.removeEventListener('click', st.onClick, true);
    window.removeEventListener('resize', st.onResize);
    st.host.remove();
    st.canvas.width = st.canvas.height = 0;   // give its memory back now, not at the next clean-up
    st = null;
  }

  // Take in the window's pond. Already swimming here: nothing to do.
  function enter(pond, state, zoom, tuning) {
    if (st && st.pond === pond && !st.leaving) return;
    if (st && st.leaving && !state) {   // called back on their way out: they turn around
      st.pond = eaten.pond = pond;
      st.leaving = false;
      for (const f of st.fish) f.exit = null;
      tune(tuning);
      return;
    }
    if (st) teardown();
    start({ pond, state, zoom, ...tuning });
  }

  // Give up the pond, if it is here, for another tab.
  function leave(pond) {
    if (!st || st.pond !== pond || st.leaving) return null;
    const state = pack(performance.now());
    teardown();
    return state;
  }

  document.addEventListener('visibilitychange', () => (document.hidden ? report() : hello()));
  document.addEventListener('prerenderingchange', hello);
  window.addEventListener('pageshow', (e) => { if (e.persisted) hello(); });
  window.addEventListener('pagehide', () => {
    report();
    if (st) teardown();   // the back button may bring this page back: the fish will have moved on
  });

  window.__koi = {
    state: () => (st ? (st.leaving ? 'leaving' : 'on') : 'off'),
    start,
    stop,
    enter,
    leave,
    tune,
    count: () => (st ? staying().length : 0),
    setZoom: (zoom) => { if (st) { st.zoom = zoom; resize(); } },
    // for previews: wait for every picture, feed at a point, offer a word at a point
    ready: async () => {
      await fetching;
      draw(performance.now());
      await Promise.all([...pictures.values()].map((p) => p.busy));
      draw(performance.now());
    },
    feed: (x, y) => st && st.onClick({ target: document.body, clientX: x, clientY: y }),
    offer: (x, y) => { if (!st) return; const w = wordAt(x, y); const f = st.fish[0]; if (w && f) f.busy = w; },
  };

  hello();
})();
