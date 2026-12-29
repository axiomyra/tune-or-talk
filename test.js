// node test.js
const assert = require('assert'), L = require('./listen.js'), E = require('./examples.js');
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok  ' + name); };
const five = (x, at = 0) => x.subarray(at * L.RATE, (at + 5) * L.RATE), tune = L.listen(five(E.tune())), talk = L.listen(five(E.mumble()));
ok('the example tune is heard as music', () => assert.strictEqual(tune.answer, 'tune'));
ok('the mumbling is heard as speech', () => assert.strictEqual(talk.answer, 'talk'));
ok('most other mumbles are heard as speech too', () => { let c = 0; for (let s = 1; s <= 10; s++) if (L.listen(five(E.mumble(6, s * 97))).talk > 0.5) c++; assert(c >= 8, c + ' of 10'); });
ok('turning the volume down does not change the answer', () => { for (const x of [five(E.tune()), five(E.mumble())]) assert(Math.abs(L.listen(x).talk - L.listen(x.map((v) => v * 0.2)).talk) < 0.12); });
ok('a held note is steady, and a sliding one is not', () => { const s = (f) => { let p = 0; return Float32Array.from({ length: 48000 }, (_, i) => { p += 2 * Math.PI * f(i / 16000) / 16000; return Math.sin(p) * 0.4; }); }; assert(L.measure(s(() => 440)).hold > 0.9); assert(L.measure(s((t) => 440 * 2 ** (Math.sin(2 * Math.PI * 2 * t) / 2))).hold < 0.2); });
ok('a click track has a beat, plain noise does not', () => { let r = 3; const rnd = () => (r = r * 16807 % 2147483647) / 1073741823 - 1; const click = Float32Array.from({ length: 80000 }, (_, i) => rnd() * Math.exp(-(i % 8000) / 400)), hush = Float32Array.from({ length: 80000 }, () => rnd() * 0.3); assert(L.measure(click).beat > 0.6); assert(L.measure(hush).beat < 0.2); });
ok('silence and very short sounds get no answer', () => { assert.strictEqual(L.listen(new Float32Array(80000)), null); assert.strictEqual(L.listen(new Float32Array(500)), null); });
ok('the two chances add up to one', () => assert(Math.abs(tune.talk + tune.tune - 1) < 1e-12));
for (const [k, r] of [['tune', tune], ['mumble', talk]]) console.log(k.padEnd(7), 'talk', r.talk.toFixed(2), Object.fromEntries(L.CLUES.map((c) => [c.key, +r.clues[c.key].toFixed(2)])));
console.log(n + ' tests passed');
