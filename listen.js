// Tune or Talk: measures six things about a sound and says if it is music or speech. No libraries.
(function (root) {
  const RATE = 16000, SIZE = 1024, HOP = 256; // 64 ms windows, 62.5 a second
  const CLUES = [
    { key: 'gaps', label: 'Short quiet gaps', talk: 'People pause between words', tune: 'Music rarely stops' },
    { key: 'pulse', label: 'Loud and soft, 3 to 8 times a second', talk: 'That is the speed of syllables', tune: 'Not at the speed of syllables' },
    { key: 'hold', label: 'Notes that stay on one pitch', talk: 'A voice keeps sliding', tune: 'Notes hold still' },
    { key: 'hiss', label: 'Jumps between hum and hiss', talk: 'Like the s and the o in "so"', tune: 'The mix stays even' },
    { key: 'beat', label: 'A beat that repeats', talk: 'Speech has no steady beat', tune: 'You could tap along' },
    { key: 'deep', label: 'Deep bass', talk: 'Voices have little of it', tune: 'Drums and bass live here' },
  ];
  const cosT = new Float32Array(SIZE / 2), sinT = new Float32Array(SIZE / 2), hann = new Float32Array(SIZE);
  for (let i = 0; i < SIZE / 2; i++) { cosT[i] = Math.cos(2 * Math.PI * i / SIZE); sinT[i] = Math.sin(2 * Math.PI * i / SIZE); }
  for (let i = 0; i < SIZE; i++) hann[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / SIZE);
  function spectrum(x, at, re, im) {
    for (let i = 0, j = 0; i < SIZE; i++) { re[j] = (x[at + i] || 0) * hann[i]; im[j] = 0; let b = SIZE >> 1; while (j & b) { j ^= b; b >>= 1; } j |= b; }
    for (let n = 2; n <= SIZE; n <<= 1) for (let s = 0, h = n >> 1, k = SIZE / n; s < SIZE; s += n) for (let i = 0; i < h; i++) { const c = cosT[i * k], d = -sinT[i * k], p = s + i, q = p + h, a = re[q] * c - im[q] * d, b = re[q] * d + im[q] * c; re[q] = re[p] - a; im[q] = im[p] - b; re[p] += a; im[p] += b; }
    const out = new Float32Array(SIZE / 2); for (let i = 0; i < SIZE / 2; i++) out[i] = Math.hypot(re[i], im[i]); return out;
  }
  const mean = (a) => a.reduce((s, v) => s + v, 0) / (a.length || 1), dev = (a) => { const m = mean(a); return Math.sqrt(mean(a.map((v) => (v - m) ** 2))); };

  // samples: one channel at 16,000 a second. Returns the six clues, plus frames for drawing.
  function measure(samples) {
    const frames = [], re = new Float32Array(SIZE), im = new Float32Array(SIZE); let last = null;
    for (let at = 0; at + SIZE <= samples.length; at += HOP) {
      const s = spectrum(samples, at, re, im), hz = RATE / SIZE; let e = 0, deep = 0, high = 0, flux = 0, top = 0, note = 0;
      for (let i = 1; i < s.length; i++) { const p = s[i] * s[i]; e += p; if (i * hz < 120) deep += p; if (i * hz > 2500) high += p; if (last) flux += Math.max(0, Math.log1p(s[i]) - Math.log1p(last[i])); if (i * hz > 90 && i * hz < 2000 && s[i] > top) { top = s[i]; note = i; } }
      const a = s[note - 1] || 0, b = s[note + 1] || 0, off = top ? (b - a) / (2 * (2 * top - a - b) || 1) : 0;
      frames.push({ loud: Math.sqrt(e) / SIZE, deep: deep / (e + 1e-9), high: high / (e + 1e-9), flux, pitch: note ? 12 * Math.log2((note + off) * hz / 440) : 0, strong: top * top / (e + 1e-9), s }); last = s;
    }
    if (frames.length < 60) return null;
    const loud = frames.map((f) => f.loud), sorted = [...loud].sort((a, b) => a - b), high = sorted[Math.floor(sorted.length * 0.9)];
    if (high < 1e-4) return null; // silence
    const heard = frames.filter((f) => f.loud > high * 0.08), fps = RATE / HOP;
    const gaps = loud.filter((v) => v < high * 0.08).length / loud.length;
    // how much of the loudness movement sits at syllable speed
    const lev = loud.map((v) => Math.log(v + high * 0.02)), m = mean(lev); let syll = 0, all = 0;
    for (let f = 0.5; f <= 16; f += 0.25) { let c = 0, d = 0; lev.forEach((v, i) => { const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / lev.length), p = 2 * Math.PI * f * i / fps; c += (v - m) * w * Math.cos(p); d += (v - m) * w * Math.sin(p); }); const p = c * c + d * d; all += p; if (f >= 3 && f <= 8) syll += p; }
    let run = 0, held = 0; for (let i = 1; i < frames.length; i++) { const f = frames[i], g = frames[i - 1]; if (f.loud > high * 0.08 && f.strong > 0.08 && Math.abs(f.pitch - g.pitch) < 0.18) { run++; if (run === 7) held += 7; else if (run > 7) held++; } else run = 0; }
    // beat: does the pattern of attacks line up with itself later?
    const fl = frames.map((f) => f.flux), fm = mean(fl), zero = mean(fl.map((v) => (v - fm) ** 2)) + 1e-9; let beat = 0;
    for (let lag = Math.round(fps * 0.24); lag <= Math.min(fps * 1.1, fl.length / 2); lag++) { let c = 0; for (let i = lag; i < fl.length; i++) c += (fl[i] - fm) * (fl[i - lag] - fm); beat = Math.max(beat, c / (fl.length - lag) / zero); }
    return { gaps, pulse: syll / (all + 1e-9), hold: held / heard.length, hiss: dev(heard.map((f) => Math.sqrt(f.high))), beat, deep: mean(heard.map((f) => f.deep)), frames, seconds: samples.length / RATE };
  }
  // Learned by train.js from our own soundtracks and computer-read speech.
  const LEARNED = /*LEARNED*/{"mean":[0.1658,0.2238,0.2756,0.1712,0.354,0.2299],"dev":[0.1759,0.1365,0.2733,0.0984,0.1818,0.2102],"weight":[0.8791,-0.4312,-1.3222,0.566,-0.6288,-1.0856],"bias":-1.4016}/*END*/;
  function judge(m, L = LEARNED) {
    const parts = CLUES.map((c, i) => L.weight[i] * Math.max(-2.5, Math.min(2.5, (m[c.key] - L.mean[i]) / L.dev[i]))), s = L.bias + parts.reduce((a, b) => a + b, 0), talk = 1 / (1 + Math.exp(-s));
    return { talk, tune: 1 - talk, answer: talk > 0.65 ? 'talk' : talk < 0.35 ? 'tune' : 'unsure', parts };
  }
  function listen(samples) { const m = measure(samples); return m && { ...judge(m), clues: m }; }
  const api = { RATE, HOP, CLUES, measure, judge, listen, LEARNED };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Listen = api;
})(typeof self !== 'undefined' ? self : this);
