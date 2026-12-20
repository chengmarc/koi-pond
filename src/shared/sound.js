// The chime for the rare koi: a run of bells up to a bright chord, over a drop of water. Made here, note by note; there
// is no recording. background.js opens this page when it's needed and closes it after.
function chime(ctx) {
  const out = ctx.createGain(), room = ctx.createConvolver(), wet = ctx.createGain();
  out.gain.value = 0.32;
  wet.gain.value = 0.35;
  // the room: noise dying away
  const tail = ctx.createBuffer(2, ctx.sampleRate * 1.8, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = tail.getChannelData(c);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
  }
  room.buffer = tail;
  out.connect(ctx.destination);
  out.connect(room).connect(wet).connect(ctx.destination);

  const tone = (hz, at, long, loud, type = 'sine') => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.value = hz;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(loud, at + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, at + long);
    o.connect(g).connect(out);
    o.start(at);
    o.stop(at + long);
    return o;
  };
  // a bell: the note, and fainter ones above it that die sooner
  const bell = (hz, at, long, loud) => { tone(hz, at, long, loud); tone(hz * 2.76, at, long * 0.4, loud * 0.28); tone(hz * 5.4, at, long * 0.2, loud * 0.12); };

  const t = ctx.currentTime + 0.06;
  const drop = tone(420, t, 0.16, 0.5);
  drop.frequency.exponentialRampToValueAtTime(1250, t + 0.12);
  [587.33, 739.99, 880, 1174.66].forEach((hz, i) => bell(hz, t + 0.17 + i * 0.095, 0.7, 0.34));          // D F# A D
  [587.33, 880, 1174.66, 1479.98, 1760].forEach((hz) => bell(hz, t + 0.62, 2.4, 0.22));                  // and the chord
  [293.66, 440].forEach((hz) => tone(hz, t + 0.62, 1.8, 0.16, 'triangle'));
  [2349.32, 2959.96, 3520, 4698.63].forEach((hz, i) => tone(hz, t + 0.80 + i * 0.07, 0.6, 0.05));        // glitter
}
if (!location.search) chime(new AudioContext());
