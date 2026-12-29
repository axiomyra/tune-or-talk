// Two example sounds made by code: a small tune, and a computer mumbling in made-up syllables.
(function (root) {
  const R = 16000, TAU = Math.PI * 2, noise = (s) => () => (s = s * 16807 % 2147483647) / 1073741823.5 - 1;
  function tune(sec = 6) {
    const x = new Float32Array(sec * R), hz = (m) => 440 * 2 ** ((m - 69) / 12), r = noise(5);
    const add = (t, len, f) => { const a = Math.round(t * R); for (let i = 0; i < len * R && a + i < x.length; i++) x[a + i] += f(i / R) * Math.min(1, i / 60); };
    const song = [64, 67, 71, 72, 71, 67, 64, 62, 60, 64, 67, 69, 67, 64, 62, 59], bass = [40, 40, 45, 43];
    for (let b = 0; b < sec * 2; b++) {
      let p = 0; add(b / 2, .25, (t) => { p += TAU * (48 + 80 * Math.exp(-t * 30)) / R; return Math.sin(p) * Math.exp(-t * 12) * .5; });
      add(b / 2 + .25, .06, (t) => r() * Math.exp(-t * 90) * .12);
      const f = hz(bass[(b >> 2) % 4]); add(b / 2, .46, (t) => (Math.sin(TAU * f * t) + .3 * Math.sin(TAU * f * 2 * t)) * Math.exp(-t * 2.5) * .28);
      for (const h of [0, 1]) { const g = hz(song[(b * 2 + h) % 16]); add(b / 2 + h / 4, .6, (t) => (Math.sin(TAU * g * t) + .35 * Math.sin(TAU * g * 2 * t) * Math.exp(-t * 9)) * Math.exp(-t * 5) * .24); }
    }
    return x;
  }
  function mumble(sec = 6, seed = 11) {
    const x = new Float32Array(sec * R), r = noise(seed), u = () => (r() + 1) / 2, vowels = [[730, 1090], [530, 1840], [390, 1990], [570, 840], [440, 1020], [300, 870]];
    let t = .08, left = 5, base = 128;
    while (t < sec - .35) {
      if (left-- <= 0) { t += .26 + u() * .24; left = 3 + Math.floor(u() * 5); base = 118 + u() * 26; }
      const len = .11 + u() * .11, A = vowels[Math.floor(u() * 6)], B = vowels[Math.floor(u() * 6)], f0 = base * (1 + u() * .22), f1 = f0 * (.8 + u() * .24), a = Math.round(t * R), n = Math.round(len * R), hiss = u() < .55; let ph = 0, hp = 0, s = [0, 0, 0, 0];
      if (hiss) for (let i = 0, m = Math.round((.05 + u() * .05) * R); i < m; i++) { const v = r(), k = a - m + i; if (k >= 0) x[k] += (v - hp) * .09 * Math.sin(Math.PI * i / m); hp = v; }
      for (let i = 0; i < n && a + i < x.length; i++) {
        const q = i / n; ph = (ph + (f0 + (f1 - f0) * q) / R) % 1; const src = (ph < .1 ? 1 - ph * 10 : 0) - .05 + r() * .015; let y = 0;
        [0, 1].forEach((j) => { const f = A[j] + (B[j] - A[j]) * q, w = Math.exp(-Math.PI * (j ? 110 : 80) / R), v = src * (1 - w) * 6 + 2 * w * Math.cos(TAU * f / R) * s[j * 2] - w * w * s[j * 2 + 1]; s[j * 2 + 1] = s[j * 2]; s[j * 2] = v; y += v * (j ? .6 : 1); });
        x[a + i] += y * Math.sin(Math.PI * q) ** .6 * .55;
      }
      t += len + .035 + (u() < .3 ? .05 : 0) + (hiss ? .03 : 0);
    }
    return x;
  }
  const api = { tune, mumble }; if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Examples = api;
})(typeof self !== 'undefined' ? self : this);
