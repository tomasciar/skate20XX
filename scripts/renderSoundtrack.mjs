// Rebuild the two original instrumentals with Node and ffmpeg. All voices are
// synthesized here, including the drum hits and the separately picked guitars.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const rate = 44100, tau = 2 * Math.PI;
let seed = 20;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const noise = () => random() * 2 - 1;
const hz = note => 440 * 2 ** ((note - 69) / 12);

function drum(kind, open = false) {
  const duration = { kick: 0.36, snare: 0.31, hat: open ? 0.38 : 0.105, crash: 1.3, tom: 0.32 }[kind];
  const out = new Float32Array(rate * duration);
  let previous = 0, mid = 0, body = 0, phase = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / rate, raw = noise();
    mid += 0.35 * (raw - mid);
    body += 0.07 * (raw - body);
    const sizzle = raw - previous, wire = mid - body;
    previous = raw;
    if (kind === 'kick' || kind === 'tom') {
      const kick = kind === 'kick';
      phase += tau * ((kick ? 48 : 108) + (kick ? 96 : 68) * Math.exp(-t * 40)) / rate;
      out[i] = Math.sin(phase) * Math.exp(-t * (kick ? 12 : 15)) +
        0.36 * wire * Math.exp(-t * 140);
    } else if (kind === 'snare') {
      const head = Math.sin(tau * 188 * t + 0.9 * Math.sin(tau * 53 * t)) +
        0.43 * Math.sin(tau * 328 * t);
      out[i] = 0.59 * head * Math.exp(-t * 33) +
        (wire * 1.55 + sizzle * 0.12) * Math.exp(-t * 19);
    } else {
      const metal = Math.sin(t * tau * 4890 + 2.7 * Math.sin(t * tau * 739)) *
        Math.sin(t * tau * 3465 + 1.2 * Math.sin(t * tau * 1277));
      const decay = kind === 'crash' ? 4.3 : open ? 14 : 57;
      out[i] = (0.08 * metal + 0.48 * sizzle + 0.34 * wire) * Math.exp(-t * decay);
    }
    out[i] *= Math.min(1, i / 18, (out.length - i) / 180);
  }
  return out;
}

// A pluck launches a triangular displacement with a short burst of pick noise.
// The delay line loses treble on each trip round the string. Fractional delay
// keeps both sides of each double-tracked power chord accurately intonated.
function string(note, duration, muted) {
  const period = rate / hz(note) - 0.5;
  const size = Math.ceil(period), fraction = size - period;
  const ring = new Float32Array(size);
  const pick = 0.14 + 0.08 * random();
  for (let i = 0; i < size; i++) {
    const u = i / size;
    ring[i] = (u < pick ? u / pick : (1 - u) / (1 - pick)) - 0.5 + 0.12 * noise();
  }
  let cursor = 0, previous = ring[size - 1];
  const out = new Float32Array(Math.ceil(duration * rate));
  const feedback = muted ? 0.976 : 0.998;
  for (let i = 0; i < out.length; i++) {
    const next = (cursor + 1) % size;
    const sample = ring[cursor] * (1 - fraction) + ring[next] * fraction;
    ring[cursor] = feedback * (previous + sample) * 0.5;
    previous = sample;
    cursor = next;
    out[i] = sample * Math.min(1, i / 38, (out.length - i) / 420);
  }
  return out;
}

function keys(note, duration, bell = false) {
  const out = new Float32Array(Math.ceil(duration * rate));
  const step = tau * hz(note) / rate;
  for (let i = 0; i < out.length; i++) {
    const t = i / rate, phase = i * step;
    const tine = (bell ? 2.5 : 1.5) * Math.exp(-t * 6);
    const tremolo = 0.92 + 0.08 * Math.sin(t * tau * 3.4);
    out[i] = Math.sin(phase + tine * Math.sin(phase * (bell ? 3.002 : 2.002))) *
      Math.exp(-t * 2.4) * tremolo * Math.min(1, i / 160, (out.length - i) / 1300);
  }
  return out;
}

function bass(note, duration) {
  const samples = new Float32Array(Math.ceil(duration * rate));
  const step = tau * hz(note) / rate;
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate, p = i * step;
    samples[i] = (Math.sin(p) + 0.35 * Math.sin(2 * p) + 0.17 * Math.sin(3 * p) +
      0.09 * Math.sin(5 * p) * Math.exp(-t * 9)) * Math.exp(-1.7 * t) *
      Math.min(1, i / 140, (samples.length - i) / 680);
  }
  return samples;
}

function session(bpm, bars) {
  const beat = 60 / bpm;
  const length = Math.ceil(((bars * 4 + 1) * beat + 1.25) * rate);
  const left = new Float32Array(length), right = new Float32Array(length);
  const kit = new Map();
  for (const kind of ['kick', 'snare', 'tom', 'hat', 'open', 'crash']) {
    kit.set(kind, Array.from({ length: 4 }, () => drum(kind === 'open' ? 'hat' : kind, kind === 'open')));
  }
  function mix(bus, at, samples, level) {
    const offset = Math.round(at * rate);
    for (let i = 0; i < samples.length && i + offset < bus.length; i++) bus[i + offset] += samples[i] * level;
  }
  function place(when, samples, level, pan = 0, room = 0) {
    const at = when * beat;
    mix(left, at, samples, level * Math.sqrt((1 - pan) / 2));
    mix(right, at, samples, level * Math.sqrt((1 + pan) / 2));
    if (room) {
      mix(left, at + 0.041, samples, room * level);
      mix(right, at + 0.069, samples, room * level * 0.78);
    }
  }
  function hit(when, kind, level, pan = 0) {
    place(when + random() * 0.01, kit.get(kind)[Math.floor(random() * 4)], level, pan, kind === 'snare' ? 0.19 : 0.065);
  }
  function save(name, title) {
    const stereo = new Float32Array(length * 2);
    for (let i = 0; i < length; i++) {
      stereo[2 * i] = Math.tanh(left[i] * 1.25) * 0.9;
      stereo[2 * i + 1] = Math.tanh(right[i] * 1.25) * 0.9;
    }
    const file = fileURLToPath(new URL('../src/audio/tracks/' + name + '.mp3', import.meta.url));
    execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', String(rate), '-ac', '2',
      '-i', 'pipe:0', '-af', 'highpass=f=29,lowpass=f=15500,loudnorm=I=-16:TP=-1.5:LRA=8',
      '-ar', String(rate), '-codec:a', 'libmp3lame', '-q:a', '4', '-metadata', 'title=' + title,
      '-metadata', 'artist=skate20XX', file], { input: Buffer.from(stereo.buffer) });
  }
  return { beat, hit, place, save };
}

function doubleParked() {
  const song = session(174, 40);
  const { hit, place, beat } = song;
  function chord(at, root, beats, palm, level) {
    for (const side of [-1, 1]) {
      const duration = beats * beat;
      const stack = new Float32Array(Math.ceil(duration * rate));
      for (const [index, interval] of [0, 7, 12].entries()) {
        const strum = Math.round(rate * (0.0025 + random() * 0.0015) * index);
        const voice = string(root + interval + side * 0.024 + noise() * 0.012, duration, palm);
        for (let i = strum; i < stack.length; i++) stack[i] += voice[i - strum];
      }
      // Saturate the combined strings to model the intermodulation of one amp.
      let cabinet = 0, low = 0;
      for (let i = 0; i < stack.length; i++) {
        cabinet += 0.39 * (Math.tanh(3.6 * stack[i]) - cabinet);
        low += 0.017 * (cabinet - low);
        stack[i] = cabinet - low * 0.83;
      }
      place(at + (side === 1 ? 0.024 : 0) + random() * 0.008, stack, level, side * 0.78);
    }
  }
  for (let bar = 0; bar < 40; bar++) {
    const b = 4 * bar, chorus = (bar >= 12 && bar < 20) || bar >= 32, breakdown = bar >= 24 && bar < 28;
    const root = (chorus ? [47, 43, 50, 45] : breakdown ? [40, 40, 43, 45] : [40, 43, 50, 45])[bar % 4];
    const kicks = breakdown ? [0, 1.5] : [0, 2, bar % 2 ? 2.75 : 1.5];
    for (const pos of kicks) hit(b + pos, 'kick', 0.89);
    for (const pos of breakdown ? [2] : [1, 3]) hit(b + pos + 0.012, 'snare', 0.7 + 0.08 * random());
    for (let i = 0; i < (breakdown ? 4 : 8); i++) {
      hit(b + i * (breakdown ? 1 : 0.5), (i === 7 && bar % 2) || (chorus && i % 4 === 0) ? 'open' : 'hat',
        (i % 2 ? 0.13 : 0.21) + 0.025 * random(), 0.32);
    }
    if (bar % 4 === 0) hit(b, 'crash', chorus ? 0.49 : 0.35, -0.30);
    if (bar % 8 === 7) {
      hit(b + 3.25, 'snare', 0.27); hit(b + 3.5, 'tom', 0.58, -0.2); hit(b + 3.75, 'tom', 0.63, 0.18);
    }
    const strums = chorus ? [0, 1.5, 2.5, 3.5] : breakdown ? [0, 1.5] : [0, 0.5, 1, 1.5, 2.5, 3, 3.5];
    for (const [i, pos] of strums.entries()) {
      const gap = (strums[i + 1] ?? 4) - pos;
      const palm = !chorus && !breakdown && gap < 0.6;
      chord(b + pos, root, gap * (palm ? 0.77 : 0.96), palm, palm ? 0.31 : 0.28);
      const walk = !breakdown && pos === 3.5 && bar % 2 ? (bar % 4 === 3 ? 10 : 7) : 0;
      place(b + pos, bass(root - 12 + walk, gap * beat * 0.88), 0.52);
    }
    if (chorus || (bar >= 4 && bar < 8) || (bar >= 28 && bar < 32)) {
      const phrase = [[0, 7, 0.72], [0.75, 10, 0.68], [1.5, 12, 1], [3, 7, 0.63]];
      for (const [pos, interval, duration] of phrase) {
        const pitch = root + 12 + interval + (bar % 4 === 2 && pos === 3 ? 5 : 0);
        const voice = string(pitch, duration * beat, false);
        place(b + pos, voice, 0.49, -0.08, 0.2); place(b + pos + 0.75, voice, 0.095, 0.54);
      }
    }
  }
  chord(160, 40, 3.2, false, 0.31);
  hit(160, 'kick', 0.88); hit(160, 'crash', 0.46);
  place(160, bass(28, 1), 0.45);
  song.save('double-parked', 'Double Parked');
}

function afterTheLastTrain() {
  const song = session(94, 32);
  const { hit, place, beat } = song;
  const voicings = [[55, 58, 62, 65], [53, 57, 60, 64], [51, 55, 58, 62], [50, 55, 57, 62]];
  const hook = [[0.5, 74], [1.75, 72], [2.5, 70], [3.25, 67]];
  function piano(at, chord, length, gain) {
    for (const [index, note] of chord.entries()) {
      const voice = keys(note, length * beat);
      place(at + index * 0.014, voice, gain, -0.62 + index * 0.34, 0.16);
    }
  }
  for (let bar = 0; bar < 32; bar++) {
    const b = bar * 4, index = bar % 4, reduced = bar < 2 || (bar >= 16 && bar < 20);
    const chord = voicings[index], root = [31, 29, 27, 26][index];
    piano(b, chord, reduced ? 3.3 : 1.43, 0.19);
    if (!reduced) piano(b + (index % 2 ? 2.82 : 2.53), chord, 0.79, 0.145);
    if (bar >= 2) {
      for (const pos of reduced ? [0, 2.55] : [0, index % 2 ? 1.79 : 1.54, 2.54, ...(index === 3 ? [3.77] : [])]) {
        hit(b + pos, 'kick', pos === 0 ? 0.98 : 0.78);
      }
      for (const pos of [1.035, 3.045]) hit(b + pos, 'snare', reduced ? 0.47 : 0.72, -0.055);
      if (index === 1) hit(b + 2.81, 'snare', 0.18);
      for (let i = 0; i < 8; i++) {
        const pos = i * 0.5 + (i % 2 ? 0.06 : 0);
        hit(b + pos, index === 3 && i === 7 ? 'open' : 'hat', i % 2 ? 0.12 : 0.23, 0.3);
      }
      if (bar % 8 === 7) { hit(b + 3.75, 'hat', 0.11, 0.32); hit(b + 3.88, 'hat', 0.14, 0.35); }
    }
    for (const [pos, interval, beats] of [[0, 0, 1.25], [1.56, 7, 0.39], [2.53, 0, 0.83], [3.56, index === 3 ? 12 : 7, 0.36]]) {
      if (reduced && pos > 0) continue;
      place(b + pos + 0.014, bass(root + interval, beats * beat), 0.52);
    }
    if ((bar >= 4 && bar < 12) || bar >= 20) {
      for (const [pos, note] of hook) {
        if (index % 2 && pos === 0.5) continue;
        const phrase = keys(note + [0, -2, -4, -5][index], 0.8 * beat, true);
        place(b + pos + 0.025, phrase, 0.21, -0.12, 0.22);
        place(b + pos + 0.775, phrase, 0.047, 0.58);
      }
    }
  }
  piano(128, voicings[0], 2.5, 0.15);
  place(128, bass(31, 1.2), 0.43);
  song.save('after-the-last-train', 'After the Last Train');
}

doubleParked();
afterTheLastTrain();
