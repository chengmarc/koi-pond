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

  const VARIETIES = [
    { base: '#fbf6ee', patches: ['#e2461f', '#d43a16'], spots: null },            // kohaku
    { base: '#fbf6ee', patches: ['#e5501f'], spots: '#1e1b1b' },                  // sanke
    { base: '#232020', patches: ['#e2461f', '#f6f1e8'], spots: null },            // showa
    { base: '#f0b437', patches: ['#f7cf63'], spots: null },                       // ogon
    { base: '#f7f1e6', patches: ['#ef7f22'], spots: null },                       // orenji
    { base: '#dfe6ec', patches: ['#d8542a'], spots: '#2b3644' },                  // asagi
    { base: '#fbf6ee', patches: [], spots: '#1e1b1b', crown: '#e0371a' },         // tancho
  ];
  const PROFILE = [0.5, 0.82, 1, 0.98, 0.9, 0.76, 0.6, 0.43, 0.27, 0.14];
  const OBSTACLES = 'p,h1,h2,h3,h4,h5,h6,li,img,video,picture,svg,pre,table,blockquote,figure,button,input,textarea,select,dd,dt,label,iframe,canvas';
  const INTERACTIVE = 'a,button,input,textarea,select,label,summary,[role="button"],[contenteditable=""],[contenteditable="true"]';

  const REPORT_EVERY = 250;   // ms between reports to background.js
  const CATCH_UP = 1500;      // ms; after a longer absence the pond was paused, not swimming

  let st = null;
  let eaten = { pond: null, words: [] };   // this page's eaten words, kept while the fish are in another tab

  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  function makeFish(W, H, i) {
    const v = VARIETIES[i % VARIETIES.length];
    const base = rand(62, 96);   // its length at 100%
    const len = base * st.size;
    const side = Math.floor(rand(0, 4));
    const x = side === 0 ? -60 : side === 1 ? W + 60 : rand(0, W);
    const y = side === 2 ? -60 : side === 3 ? H + 60 : rand(0, H);
    const heading = Math.atan2(H / 2 - y, W / 2 - x) + rand(-0.4, 0.4);
    const seg = len / (PROFILE.length - 1);
    const spine = PROFILE.map((_, k) => ({ x: x - Math.cos(heading) * seg * k, y: y - Math.sin(heading) * seg * k }));
    const marks = [];
    for (const color of v.patches) {
      const n = Math.floor(rand(2, 4));
      for (let k = 0; k < n; k++) marks.push({ i: rand(0.6, 7.5), off: rand(-0.6, 0.6), r: rand(0.35, 0.7), color });
    }
    if (v.spots) for (let k = 0; k < 6; k++) marks.push({ i: rand(1, 7), off: rand(-0.7, 0.7), r: rand(0.08, 0.16), color: v.spots });
    if (v.crown) marks.push({ i: 0.9, off: 0, r: 0.42, color: v.crown });
    return {
      v, base, len, seg, spine, marks, heading, speed: rand(45, 70), cruise: rand(45, 70),
      width: len * 0.2, phase: rand(0, 6), wander: rand(0, 6), target: null, busy: null, exit: null,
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
    f.seg = f.len / (PROFILE.length - 1);
    f.width = f.len * 0.2;
    const pace = Math.sqrt(f.len / f.base);
    const reach = Math.max(1, f.len / f.base);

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
  function bodyPath(ctx, f, pts) {
    const L = [], R = [];
    for (let k = 0; k < pts.length; k++) {
      const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)];
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      const w = f.width * PROFILE[k];
      L.push({ x: pts[k].x + Math.cos(ang + Math.PI / 2) * w, y: pts[k].y + Math.sin(ang + Math.PI / 2) * w });
      R.push({ x: pts[k].x + Math.cos(ang - Math.PI / 2) * w, y: pts[k].y + Math.sin(ang - Math.PI / 2) * w });
    }
    const ring = [...L, ...R.reverse()];
    const nose = pts[0], back = pts[1];
    const na = Math.atan2(nose.y - back.y, nose.x - back.x);
    ctx.beginPath();
    ctx.moveTo(ring[0].x, ring[0].y);
    for (let k = 1; k < ring.length; k++) {
      const p = ring[k], q = ring[(k + 1) % ring.length];
      ctx.quadraticCurveTo(p.x, p.y, (p.x + q.x) / 2, (p.y + q.y) / 2);
    }
    ctx.quadraticCurveTo(nose.x + Math.cos(na) * f.width * 0.9, nose.y + Math.sin(na) * f.width * 0.9, ring[0].x, ring[0].y);
    ctx.closePath();
  }

  function swimPoints(f) {
    // Undulate the drawn body around the simulated spine.
    return f.spine.map((p, k) => {
      const a = f.spine[Math.max(0, k - 1)], b = f.spine[Math.min(f.spine.length - 1, k + 1)];
      const ang = Math.atan2(b.y - a.y, b.x - a.x) + Math.PI / 2;
      const amp = f.width * 0.55 * (k / (f.spine.length - 1)) ** 1.4;
      const o = Math.sin(f.phase - k * 0.75) * amp;
      return { x: p.x + Math.cos(ang) * o, y: p.y + Math.sin(ang) * o };
    });
  }

  function drawFish(ctx, f) {
    const pts = swimPoints(f);
    const n = pts.length;
    const tail = pts[n - 1], pre = pts[n - 2];
    const ta = Math.atan2(tail.y - pre.y, tail.x - pre.x);
    const flick = Math.sin(f.phase - n * 0.75) * 0.5;

    // Shadow on the page below the water.
    ctx.save();
    ctx.translate(7, 11);
    ctx.fillStyle = 'rgba(20,30,40,0.13)';
    bodyPath(ctx, f, pts);
    ctx.fill();
    ctx.restore();

    // Tail and fins, translucent like real koi fins.
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = f.v.base === '#232020' ? '#3a3535' : f.v.base;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(tail.x, tail.y);
      const tx = tail.x + Math.cos(ta + s * 0.55 + flick) * f.len * 0.32;
      const ty = tail.y + Math.sin(ta + s * 0.55 + flick) * f.len * 0.32;
      ctx.quadraticCurveTo(tail.x + Math.cos(ta + flick) * f.len * 0.2, tail.y + Math.sin(ta + flick) * f.len * 0.2, tx, ty);
      ctx.lineTo(tail.x + Math.cos(ta + flick) * f.len * 0.12, tail.y + Math.sin(ta + flick) * f.len * 0.12);
      ctx.closePath();
      ctx.fill();
    }
    const fin = pts[2], finA = Math.atan2(pts[1].y - pts[3].y, pts[1].x - pts[3].x);
    for (const s of [-1, 1]) {
      const flap = 0.9 + Math.sin(f.phase * 0.7 + s) * 0.35;
      ctx.beginPath();
      ctx.ellipse(
        fin.x + Math.cos(finA + s * Math.PI / 2) * f.width * 0.9,
        fin.y + Math.sin(finA + s * Math.PI / 2) * f.width * 0.9,
        f.width * 0.95, f.width * 0.42, finA + s * flap + Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Body, then its pattern clipped to the body.
    ctx.save();
    bodyPath(ctx, f, pts);
    ctx.fillStyle = f.v.base;
    ctx.fill();
    ctx.clip();
    for (const m of f.marks) {
      const k = Math.min(n - 1, Math.floor(m.i)), p = pts[k];
      const a = pts[Math.max(0, k - 1)], b = pts[Math.min(n - 1, k + 1)];
      const ang = Math.atan2(b.y - a.y, b.x - a.x) + Math.PI / 2;
      ctx.fillStyle = m.color;
      ctx.beginPath();
      ctx.ellipse(p.x + Math.cos(ang) * m.off * f.width, p.y + Math.sin(ang) * m.off * f.width,
        m.r * f.width * 1.6, m.r * f.width, ang - Math.PI / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    // Light along the back.
    const g = ctx.createLinearGradient(pts[0].x, pts[0].y, tail.x, tail.y);
    g.addColorStop(0, 'rgba(255,255,255,0.28)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = g;
    ctx.lineWidth = f.width * 0.35;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let k = 1; k < n - 2; k++) ctx.lineTo(pts[k].x, pts[k].y);
    ctx.stroke();
    ctx.restore();

    // Eyes.
    const ha = Math.atan2(pts[0].y - pts[1].y, pts[0].x - pts[1].x);
    ctx.fillStyle = '#141212';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(pts[0].x + Math.cos(ha + s * 1.25) * f.width * 0.48, pts[0].y + Math.sin(ha + s * 1.25) * f.width * 0.48,
        Math.max(1.2, f.width * 0.09), 0, Math.PI * 2);
      ctx.fill();
    }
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
    try { chrome.runtime.sendMessage(msg).catch(() => {}); } catch { /* nobody to tell */ }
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
    while (staying().length < count) st.fish.push(makeFish(st.W, st.H, st.fish.length));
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
    // for previews: feed at a point, offer a word at a point
    feed: (x, y) => st && st.onClick({ target: document.body, clientX: x, clientY: y }),
    offer: (x, y) => { if (!st) return; const w = wordAt(x, y); const f = st.fish[0]; if (w && f) f.busy = w; },
  };

  hello();
})();
