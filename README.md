# Tune or Talk

Play it five seconds of sound. It says if it's music or speech, and shows the six clues it used. It runs in the browser, and your sound is never uploaded. Plain JavaScript, no libraries.

**Try it:** https://axiomyra.github.io/tune-or-talk/

## The six clues

1. Short quiet gaps, like the pauses between words
2. Loud and soft 3 to 8 times a second, the speed of syllables
3. Notes that stay on one pitch
4. Jumps between hum and hiss, like the "s" and the "o" in "so"
5. A beat that repeats
6. Deep bass

Each clue is one number. A small model (logistic regression) weighs them.

## How well it works

It learned from 197 five-second clips: 122 from our own soundtracks and 75 of text read by two computer voices. We kept whole soundtracks and whole texts back, five times over, and it got 193 of the 197 held-back clips right. The same two voices were in both parts, so expect it to do worse on real people.

## Use it in your code

```js
const { listen } = require('./listen.js');

const result = listen(samples); // Float32Array, one channel, 16,000 samples a second
console.log(result.answer); // 'tune', 'talk' or 'unsure'. The result is null for silence or very short sounds
```

To teach it with your own clips, put WAV files in `tune` and `talk` folders and run `node train.js <folder>`. The training sounds are not included here.

## Test it

```
node test.js
```

## Limits

It has not been tested on a large set of real recordings. Singing, rap, noisy rooms and speech over music can fool it, and it often answers "Not sure" when both play at once. The example mumble is made by code and isn't a real voice.

## Credits

The idea comes from a Python music and speech classifier by a member of our team. This version is written from scratch and uses none of its code or data. Fonts: Boldonse and Work Sans (SIL Open Font License, texts in `fonts/`).

## Licence

MIT. Made by [Axiomyra](https://www.axiomyra.workers.dev).
