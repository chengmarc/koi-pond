// Paints the koi, pixel by pixel: straight, seen from above, head at the left. paint_fish.py runs this in Chromium and
// saves each picture into src/shared/fish/; koi.js bends them along the swimming spine. Scales overlap as on a real koi, the
// colour's edge follows them, and the body is shaded round under a light from above.
const TW = 900, TH = 300, BODY = 0.80;   // the body is 720 long, in the middle 160 of the height
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
function noiser(seed) {
  const h = (x, y) => { let n = (x * 374761393 + y * 668265263 + seed * 1274126177) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const v = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g);
    return mix(mix(h(i, j), h(i + 1, j), a), mix(h(i, j + 1), h(i + 1, j + 1), a), b); };
  const fbm = (x, y, o = 4) => { let s = 0, a = 0.5; for (let k = 0; k < o; k++) { s += a * v(x, y); x *= 2.03; y *= 2.03; a *= 0.5; } return s / (1 - 0.5 ** o); };
  return { h, v, fbm };
}
// half-width of the body along its length, as a share of TH/2
const PTS = [[0, 0.0], [0.010, 0.12], [0.03, 0.205], [0.07, 0.305], [0.13, 0.40], [0.2, 0.465], [0.3, 0.515], [0.4, 0.52], [0.5, 0.49], [0.6, 0.425], [0.7, 0.335], [0.8, 0.235], [0.88, 0.165], [0.95, 0.125], [1, 0.115]];
function width(u) { for (let i = 1; i < PTS.length; i++) if (u <= PTS[i][0]) { const p = PTS[Math.max(0, i - 2)], a = PTS[i - 1], b = PTS[i], c = PTS[Math.min(PTS.length - 1, i + 1)], t = (u - a[0]) / (b[0] - a[0]);
  const m0 = i === 1 ? (b[1] - a[1]) * 1.8 : (b[1] - p[1]) / (b[0] - p[0]) * (b[0] - a[0]), m1 = (c[1] - a[1]) / (c[0] - a[0]) * (b[0] - a[0]), t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * a[1] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * b[1] + (t3 - t2) * m1; } return 0.13; }

const KINDS = {
  kohaku: { white: [246, 241, 232], hi: 0.50, sumi: 0 },      // white and red
  sanke: { white: [246, 242, 234], hi: 0.52, sumi: 0.30 },    // white and red, a little black
  showa: { white: [240, 236, 228], hi: 0.50, sumi: 0.56 },    // black, with red and white
};
function paint(kind, seed) {
  const K = KINDS[kind], N = noiser(seed), c = document.createElement('canvas'); c.width = TW; c.height = TH;
  const x = c.getContext('2d'), im = x.createImageData(TW, TH), D = im.data, bl = TW * BODY;
  const SU = 19, SV = 0.125;    // scale pitch: along the body in px, around it in radians/…
  for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) {
    const u = i / bl, o = (j * TW + i) * 4, y = (j - TH / 2 + 0.5) / (TH / 2);
    if (u > 1) continue;
    const w = width(u), v = y / w; if (Math.abs(v) > 1.03) continue;
    const edge = clamp((1 - Math.abs(v)) * w * TH / 2 / 1.6) * (1 - smooth(0.955, 1, u + 0.02 * Math.abs(v)));
    const around = Math.asin(clamp(v, -1, 1));            // foreshortens scales toward the flanks
    const head = 1 - smooth(0.185, 0.225, u + 0.035 * v * v);
    // scales: rows offset by half, each a rounded shield lapping over the next one back
    let rim = 0, lift = 0, su = u, sv = around;
    if (head < 1) {
      const size = SU * mix(1, 0.6, smooth(0.5, 1, u)), wob = 0.10 * (N.v(i / 30, j / 30) - 0.5), row = around / SV + wob, col = i / size + wob;
      let best = null;
      for (let a = -2; a <= 2; a++) { const r = Math.round(row) + a, sh = (r & 1) * 0.5, q = Math.floor(col - sh);
        for (let b = -1; b <= 1; b++) { const cx = q + b + sh, dx = col - cx, dy = (row - r) * 0.5, d = Math.hypot(dx * 0.92, dy * 1.18);
          if (d < 0.72 && (!best || cx < best.cx)) best = { cx, r, d, dx, dy }; } }
      if (best) { rim = smooth(0.50, 0.72, best.d); lift = 1 - best.d / 0.72; su = best.cx * size / bl; sv = best.r * SV; }
    }
    // colour: pigment edges follow the scales, as they do on a real koi
    const fray = (N.fbm(u * 60, around * 12, 3) - 0.5) * (1 - head), pu = mix(su, u, 0.72 + 0.28 * head) + fray * 0.012, pv = mix(sv, around, 0.72 + 0.28 * head) + fray * 0.08;
    let col = K.white.slice(), pig = 0;
    const tone = N.fbm(u * 9, around * 3 + 9, 3) - 0.5;
    col = [col[0] + tone * 14, col[1] + tone * 16, col[2] + tone * 20];
    if (K.hi) {
      const f = N.fbm(pu * 4.3 + 3, pv * 0.85 + 20, 4) + 0.05 * Math.cos(pu * 19 + seed) - 0.10 * smooth(0.75, 1.5, Math.abs(around)) - 0.5 * smooth(0.93, 0.99, u) - 0.45 * (1 - smooth(0.03, 0.075, u));
      pig = smooth(-0.004, 0.030, f - (1 - K.hi) + 0.0);
      const deep = N.fbm(u * 14 + 50, around * 5, 3); const hi = mix3([226, 78, 28], [188, 32, 14], clamp(deep * 1.1 - 0.05 + 0.25 * u)); col = mix3(col, hi, pig * 0.97);
    }
    if (K.sumi) { const f = N.fbm(pu * 6.5 + 70, pv * 1.3 + 40, 4) - 0.25 * (K.sumi < 0.4 ? head : 0); const s = smooth(0, 0.05, f - (1 - K.sumi) + 0.02); col = mix3(col, [24, 25, 31], s * 0.96); pig = Math.max(pig, s); }
    // relief: each scale bright in the middle, its rim in shade
    const str = (1 - head) * mix(0.55, 1, pig);
    let L = 1 - rim * 0.27 * str + (lift - 0.35) * 0.13 * str;
    // the round of the body: light from above, falling off to the flanks, a little bounce at the very edge
    const z = Math.sqrt(Math.max(0, 1 - v * v));
    L *= 0.50 + 0.53 * Math.pow(z, 0.62);
    L *= 1 + 0.05 * Math.exp(-v * v * 18) ;
    // the head: plates, gill covers, the dip behind the nostrils
    if (u < 0.26) {
      const gill = Math.abs(u - (0.205 - 0.075 * v * v)); L *= 1 - 0.20 * Math.exp(-((gill / 0.0045) ** 2)) * smooth(0.25, 0.55, Math.abs(v));
      L *= 1 - 0.10 * Math.exp(-(((Math.abs(v) - 0.46) / 0.07) ** 2)) * smooth(0.03, 0.07, u) * (1 - smooth(0.12, 0.17, u));
      const no = Math.hypot((u - 0.047) * bl, (Math.abs(y) - 0.105) * TH / 2); L *= 1 - 0.55 * (1 - smooth(1.5, 4.2, no));
      col = mix3(col, [232, 176, 160], 0.22 * (1 - pig) * (1 - smooth(0.02, 0.10, u)));
    }
    // dorsal fin, folded along the back
    if (u > 0.36 && u < 0.70) { const t = (u - 0.36) / 0.34, half = 0.030 * Math.sin(Math.PI * Math.pow(t, 0.6)) + 0.004, dd = Math.abs(y - 0.012 * Math.sin(t * 5)) / half;
      if (dd < 1.9) { const inside = 1 - smooth(0.75, 1.1, dd), rays = 0.5 + 0.5 * Math.sin(i * 0.9 + y * 60); col = mix3(col, mix3([238, 230, 216], col, 0.55), inside * 0.55); L *= 1 + inside * (0.06 + 0.10 * rays - 0.05) - 0.16 * smooth(0.8, 1.2, dd) * (1 - smooth(1.15, 1.9, dd)); } }
    if (K.gold) {
      // Metal: the light runs up a ramp from dark bronze to near white, and every scale catches it.
      const shine = clamp(L * 0.60 + (head < 1 ? lift * 0.40 - rim * 0.34 : 0.10) * (1 - head * 0.4) + (N.fbm(u * 16, around * 4, 3) - 0.5) * 0.18);
      const ramp = [[58, 22, 8], [140, 66, 12], [218, 138, 22], [255, 200, 66], [255, 244, 186]], k = shine * 3.999, q = Math.floor(k);
      col = mix3(ramp[q], ramp[q + 1], k - q);
      // a red mane down the back, ragged at the sides
      const rag = 0.075 + 0.055 * N.fbm(u * 34, y > 0 ? 3 : 9, 3) + 0.035 * Math.abs(Math.sin(u * 62)), mane = (1 - smooth(rag * 0.72, rag, Math.abs(y))) * smooth(0.10, 0.19, u) * (1 - smooth(0.90, 0.98, u));
      const hair = 0.72 + 0.45 * N.fbm(u * 26 - Math.abs(y) * 22, y * 40, 3) + 0.35 * (1 - smooth(0, 0.03, Math.abs(y)));
      col = mix3(col, [206 * hair, 34 * hair, 16 * hair], mane * 0.95);
      L = 0.80 + 0.24 * Math.pow(z, 0.5);
    }
    const grain = (N.h(i, j) - 0.5) * 5;
    const cool = (1 - z) * 10;
    D[o] = col[0] * L + grain - cool * 0.5; D[o + 1] = col[1] * L + grain; D[o + 2] = col[2] * L + grain + cool; D[o + 3] = 255 * edge;
  }
  x.putImageData(im, 0, 0);
  // eyes: on the sides, half hidden from above
  for (const s of [-1, 1]) { const ex = 0.092 * bl, ey = TH / 2 + s * 0.315 * TH / 2;
    x.save(); x.translate(ex, ey); x.rotate(s * 0.30);
    let g = x.createRadialGradient(0, 0, 3, 0, 0, 12); g.addColorStop(0, 'rgba(50,30,24,.5)'); g.addColorStop(1, 'rgba(50,30,24,0)'); x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, 13, 9, 0, 0, 7); x.fill();
    x.fillStyle = '#5d4a30'; x.beginPath(); x.ellipse(0, s * 1.2, 7, 4.2, 0, 0, 7); x.fill(); x.fillStyle = '#0c0a0b'; x.beginPath(); x.ellipse(0, s * 1.7, 5.4, 3.5, 0, 0, 7); x.fill();
    x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.ellipse(-1.5, s * 1.4 - .8, 1.5, .9, 0, 0, 7); x.fill(); x.restore(); }
  return c;
}
// Fins: thin skin over rays. Painted per pixel too.
function fan(what, gold) {
  const N = noiser(1), W = what === 'tail' ? 260 : 220, H = what === 'tail' ? 300 : 200, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), im = x.createImageData(W, H), D = im.data;
  let base = [248, 242, 232];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const dx = i / W, dy = (j - H / 2) / (H / 2); let a = 0, r, th, t;
    if (what === 'tail') {    // two lobes
      const px = dx + 0.12, r2 = Math.hypot(px, dy * 0.62); th = Math.atan2(dy * 0.62, px); const lobe = Math.abs(th) / 0.56, R = 0.50 + 0.60 * Math.pow(clamp(lobe), 1.25) - 0.75 * Math.pow(clamp(lobe - 0.80, 0, 1), 1.2) + 0.02 * Math.sin(th * 46); t = r2 / R; a = (1 - smooth(0.95, 1.0, t)) * (1 - smooth(0.93, 1.04, lobe));
    } else {                  // a rounded paddle
      const px = dx + 0.05, r2 = Math.hypot(px, dy * 0.75); th = Math.atan2(dy * 0.75, px); const q = (th + 0.05) / 0.62, R = 1.0 - 0.36 * q * q - 0.10 * q + 0.012 * Math.sin(th * 60); t = r2 / R; a = (1 - smooth(0.94, 1.0, t)) * (1 - smooth(0.9, 1.04, Math.abs(q)));
    }
    if (a <= 0) continue;
    const n = what === 'tail' ? 34 : 30, ray = Math.pow(0.5 + 0.5 * Math.cos(th * n * 2.2 + N.v(t * 4, th * 8) * 0.8), 2.2), split = Math.pow(0.5 + 0.5 * Math.cos(th * n * 4.4), 3) * smooth(0.45, 0.8, t);
    const root = what === 'tail' ? 1 - smooth(0.0, 0.32, t) : 0; const bands = N.fbm(t * 5, th * 6 + 12, 3), dens = mix(0.80, 0.34, smooth(0.05, 0.95, t)) + 0.30 * Math.max(ray, split * 0.8) - 0.10 + (bands - 0.5) * 0.22, L = 0.80 + 0.24 * Math.max(ray, split * 0.7) - 0.10 * smooth(0.88, 1, t), o = (j * W + i) * 4;
    if (gold) base = mix3(mix3([255, 206, 92], [244, 128, 30], smooth(0.1, 0.6, t)), [206, 26, 18], smooth(0.5, 1, t));
    D[o] = base[0] * L; D[o + 1] = base[1] * L; D[o + 2] = base[2] * L; D[o + 3] = 255 * a * clamp(dens + root * 0.6 + (gold ? 0.16 : 0));
  }
  x.putImageData(im, 0, 0); return c;
}
// Wet shine along one flank. koi.js puts it on whichever side faces the light, so it stays put as the fish turns.
function gloss() { const s = 1, c = document.createElement('canvas'); c.width = TW; c.height = TH; const x = c.getContext('2d'), im = x.createImageData(TW, TH), N = noiser(5), bl = TW * BODY;
  for (let j = 0; j < TH; j++) for (let i = 0; i < bl; i++) { const u = i / bl, w = width(u), v = (j - TH / 2) / (TH / 2) / w; if (Math.abs(v) > 0.98) continue;
    const d = (v - s * 0.40) / 0.15, scale = u > 0.2 ? 0.62 + 0.38 * Math.sin(i * 0.81 + (Math.round(Math.asin(v) / 0.205) & 1) * 3.14) : 1, g = Math.exp(-d * d) * smooth(0.03, 0.12, u) * (1 - smooth(0.72, 0.96, u)) * (0.45 + 0.75 * N.fbm(u * 12, v * 2, 3)) * scale; const o = (j * TW + i) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = 255; im.data[o + 3] = 175 * clamp(g); }
  x.putImageData(im, 0, 0); return c; }

// Six pellets of koi food in a row: rough little balls, lit from the top left like the fish. Each row below shows them
// further dissolved: eaten away in crumbs, the outside and the soft spots first.
const STAGES = 8;
function pellets() {
  const c = document.createElement('canvas'), R = 29; c.width = 384; c.height = 64 * STAGES;
  const x = c.getContext('2d'), im = x.createImageData(384, 64 * STAGES), D = im.data;
  const tones = [[142, 92, 50], [160, 108, 60], [122, 74, 42], [152, 84, 48], [134, 98, 56], [168, 118, 70]];
  for (let stage = 0; stage < STAGES; stage++) for (let n = 0; n < 6; n++) { const N = noiser(90 + n), gone = stage / STAGES;
    for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) {
      const px = (i - 31.5) / R, py = (j - 31.5) / R, th = Math.atan2(py, px);
      const r = Math.hypot(px, py) / (0.95 + 0.10 * (N.fbm(Math.cos(th) * 1.6 + 5, Math.sin(th) * 1.6 + 5, 3) - 0.5)); if (r > 1) continue;
      const z = Math.sqrt(1 - r * r), bump = (a, b) => N.fbm(a * 7 + 20, b * 7 + 20, 4), e = 0.03, b0 = bump(px, py);
      const nx = px - (bump(px + e, py) - b0) / e * 0.10, ny = py - (bump(px, py + e) - b0) / e * 0.10, l = Math.hypot(nx, ny, z);
      const lit = Math.max(0, (nx * -0.47 + ny * -0.60 + z * 0.65) / l), pit = smooth(0.30, 0.44, b0), L = (0.34 + 0.86 * lit) * mix(0.66, 1, pit);
      const wet = Math.pow(Math.max(0, (nx * -0.28 + ny * -0.36 + z * 0.89) / l), 26) * 70, o = ((j + stage * 64) * 384 + n * 64 + i) * 4, t = tones[n];
      const holds = 0.62 * N.fbm(px * 5 + 60, py * 5 + 60, 4) + 0.50 * z * z - 0.06, left = holds - gone * 1.02;   // below 0: crumbled away
      const raw = stage ? 1 - smooth(0.02, 0.16, left) : 0;                     // the fresh edge is paler and soggy
      for (let k = 0; k < 3; k++) D[o + k] = mix(t[k] * L + wet * (1 - gone), [196, 158, 108][k] * (0.6 + 0.4 * lit), raw * 0.7 + gone * 0.2);
      D[o + 3] = 255 * clamp((1 - r) * R / 1.5) * (stage ? smooth(0, 0.07, left) : 1);
    } }
  x.putImageData(im, 0, 0); return c;
}

// The body's part of a canvas: what is shipped.
function crop(c) { const o = document.createElement('canvas'); o.width = 720; o.height = 160; o.getContext('2d').drawImage(c, 0, -70); return o; }

// The rare one. Its whiskers and glints are drawn by koi.js.
const DRAGON = { white: [230, 160, 40], hi: 0, sumi: 0, gold: 1 };

// Every picture koi.js uses, by name. The seeds were picked by eye.
const PICTURES = { tail: () => fan('tail'), fin: () => fan('fin'), gloss: () => crop(gloss()), pellets };
Object.keys(KINDS).forEach((kind, k) => { for (let n = 1; n <= 8; n++) PICTURES[k * 8 + n] = () => crop(paint(kind, n * 7 + k)); });
KINDS.dragon = DRAGON;
Object.assign(PICTURES, { dragon: () => crop(paint('dragon', 88)), 'dragon-tail': () => fan('tail', true), 'dragon-fin': () => fan('fin', true) });
const picture = (name) => PICTURES[name]().toDataURL('image/webp', 0.86).split(',')[1];
