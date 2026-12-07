export type RideTexture = 'roll' | 'wind' | 'grind' | 'skid';

/** Two trucks follow the same strip of pavement. Softer wheel rumble carries the occasional patch of grit. */
function pavementRoll(sampleRate: number) {
  const length = Math.round(sampleRate * 4);
  const fade = Math.round(sampleRate * .08);
  const pavement = new Float32Array(length + fade);
  const pole = (hz: number) => 1 - Math.exp(-2 * Math.PI * hz / sampleRate);
  const low = pole(65), body = pole(390), grain = pole(1700), urethane = pole(1000);
  const decay = Math.exp(-1 / (.012 * sampleRate));
  const energy = Math.sqrt(sampleRate / 48000);
  let seed = 147, rumble = 0, wheel = 0, grit = 0, roughness = 0, contact = 0;
  let nextPatch = Math.round(.3 * sampleRate);
  for (let i = 0; i < pavement.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    const noise = (seed >>> 0) / 2147483648 - 1;
    rumble += low * (noise - rumble);
    wheel += body * (noise - wheel);
    grit += grain * (noise - grit);
    if (i === nextPatch) {
      roughness = .5 + Math.abs(noise);
      nextPatch += Math.round((.19 + .73 * Math.abs(noise)) * sampleRate);
    }
    roughness *= decay;
    const surface = .95 * (wheel - rumble) + (.24 + roughness) * (grit - wheel);
    contact += urethane * (surface - contact);
    pavement[i] = energy * contact;
  }
  // Blend the continuation across the loop seam before the rear truck samples it.
  for (let i = 0; i < fade; i++) {
    const t = i / fade;
    pavement[i] = pavement[length + i]! * (1 - t) + pavement[i]! * t;
  }
  const roll = new Float32Array(length);
  const axleDelay = Math.round(.039 * sampleRate);
  for (let i = 0; i < length; i++) {
    roll[i] = .9 * pavement[i]! + .52 * pavement[(length + i - axleDelay) % length]!;
  }
  return roll;
}

/** Seamless, band-limited textures. No full-spectrum white-noise loops. */
export function synthesizeLoop(kind: RideTexture, sampleRate: number) {
  if (kind === 'roll') return pavementRoll(sampleRate);
  const duration = 2;
  const data = new Float32Array(sampleRate * duration);
  function partial(frequency: number, amplitude: number, phase = 0) {
    // Quantizing to complete cycles makes the loop boundary continuous.
    const hz = Math.round(frequency * duration) / duration;
    const step = 2 * Math.PI * hz / sampleRate;
    const sinStep = Math.sin(step), cosStep = Math.cos(step);
    let sin = Math.sin(phase), cos = Math.cos(phase);
    for (let i = 0; i < data.length; i++) {
      data[i] += sin * amplitude;
      const next = sin * cosStep + cos * sinStep;
      cos = cos * cosStep - sin * sinStep; sin = next;
    }
  }
  const bands = { wind: [80, 900, 0.15], grind: [280, 1600, 0.13], skid: [180, 1100, 0.12] } as const;
  const [low, high, level] = bands[kind];
  let seed = { wind: 811, grind: 373, skid: 991 }[kind];
  const rng = () => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return (seed >>> 0) / 4294967296; };
  for (let i = 0; i < 36; i++) {
    partial(low + (high - low) * rng() ** 2, level / 6, rng() * Math.PI * 2);
  }
  if (kind === 'grind') { partial(417, 0.085); partial(733, 0.05); partial(1181, 0.025); }
  if (kind === 'skid') { partial(420, 0.035); partial(870, 0.02); }
  let peak = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / sampleRate;
    const pulse = kind === 'wind' ? 0.90 + Math.cos(2 * Math.PI * 0.5 * t) * 0.10
      : 0.85 + Math.cos(2 * Math.PI * 23 * t) * 0.15;
    data[i] *= pulse; peak = Math.max(peak, Math.abs(data[i]!));
  }
  if (peak > 0.7) for (let i = 0; i < data.length; i++) data[i] *= 0.7 / peak;
  return data;
}
