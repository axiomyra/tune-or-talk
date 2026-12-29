// node train.js <folder>  (folder/tune/*.wav and folder/talk/*.wav, one channel, 16 bit, 16,000 a second)
// The part of the file name before the first "_" is the group. Whole groups are kept back for the test.
const fs = require('fs'), path = require('path'), L = require('./listen.js');
const read = (f) => { const b = fs.readFileSync(f); let p = 12; while (b.toString('latin1', p, p + 4) !== 'data') p += 8 + b.readUInt32LE(p + 4); const n = Math.min(b.readUInt32LE(p + 4), b.length - p - 8) >> 1, x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = b.readInt16LE(p + 8 + i * 2) / 32768; return x; };
const dir = process.argv[2], rows = [];
for (const kind of ['tune', 'talk']) for (const f of fs.readdirSync(path.join(dir, kind)).filter((n) => n.endsWith('.wav'))) {
  const x = read(path.join(dir, kind, f)), len = 5 * L.RATE;
  for (let at = 0, k = 0; at + len <= x.length && k < 6; at += len, k++) { const m = L.measure(x.subarray(at, at + len)); if (m) rows.push({ f: `${f}#${k}`, group: kind + f.split('_')[0], y: kind === 'talk' ? 1 : 0, x: L.CLUES.map((c) => m[c.key]) }); }
}
function fit(set) {
  const n = L.CLUES.length, mean = [], dev = []; for (let i = 0; i < n; i++) { const v = set.map((r) => r.x[i]); mean[i] = v.reduce((a, b) => a + b) / v.length; dev[i] = Math.sqrt(v.reduce((a, b) => a + (b - mean[i]) ** 2, 0) / v.length) || 1; }
  const count = [0, 1].map((y) => set.filter((r) => r.y === y).length), w = Array(n).fill(0); let bias = 0;
  for (let k = 0; k < 4000; k++) { const g = Array(n).fill(0); let gb = 0; for (const r of set) { const j = L.judge(Object.fromEntries(L.CLUES.map((c, i) => [c.key, r.x[i]])), { mean, dev, weight: w, bias }), e = (j.talk - r.y) / count[r.y] / 2; gb += e; r.x.forEach((v, i) => { g[i] += e * Math.max(-2.5, Math.min(2.5, (v - mean[i]) / dev[i])); }); } bias -= 0.5 * gb; for (let i = 0; i < n; i++) w[i] -= 0.5 * (g[i] + 0.02 * w[i]); }
  return { mean, dev, weight: w, bias };
}
const test = (set, m) => set.map((r) => ({ ...r, ...L.judge(Object.fromEntries(L.CLUES.map((c, i) => [c.key, r.x[i]])), m) }));
const groups = [...new Set(rows.map((r) => r.group))], all = [];
for (let k = 0; k < 5; k++) { const out = new Set(groups.filter((_, i) => i % 5 === k)); all.push(...test(rows.filter((r) => out.has(r.group)), fit(rows.filter((r) => !out.has(r.group))))); }
const right = all.filter((r) => (r.talk > 0.5 ? 1 : 0) === r.y).length;
console.log(`${rows.length} clips (${rows.filter((r) => !r.y).length} tune, ${rows.filter((r) => r.y).length} talk) from ${groups.length} groups. Held-back clips right: ${right} of ${all.length}`);
all.filter((r) => (r.talk > 0.5 ? 1 : 0) !== r.y).forEach((r) => console.log('  wrong:', r.f, r.talk.toFixed(2)));
const M = fit(rows), round = (v) => +v.toFixed(4), J = { mean: M.mean.map(round), dev: M.dev.map(round), weight: M.weight.map(round), bias: round(M.bias) };
console.log(JSON.stringify(J)); const file = path.join(__dirname, 'listen.js'), src = fs.readFileSync(file, 'utf8'); fs.writeFileSync(file, src.replace(/\/\*LEARNED\*\/.*?\/\*END\*\//s, () => `/*LEARNED*/${JSON.stringify(J)}/*END*/`));
