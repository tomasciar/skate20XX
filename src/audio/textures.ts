export type RideTexture = 'roll' | 'wind' | 'grind' | 'skid';

/** Two trucks follow the same strip of pavement. Softer wheel rumble carries the occasional patch of grit. */
function pavementRoll(sampleRate: number) {
  const length = Math.round(sampleRate * 4);
  const fade = Math.round(sampleRate * .08);
  const pavement = new Float32Array(length + fade);
  const pole = (hz: number) => 1 - Math.exp(-2 * Math.PI * hz / sampleRate);
  const low = pole(65), body = pole(390), grain = pole(1700), urethane = pole(920);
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
    const surface = .95 * (wheel - rumble) + (.22 + .75 * roughness) * (grit - wheel);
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

/** Prepare a bed of diffuse airflow for the wind's low partials. */
function fillAirflow(samples: Float32Array, sampleRate: number) {
  let seed = 8317;
  for (let i = 0; i < samples.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    samples[i] = (seed >>> 0) / 2147483648 - 1;
  }
  const pole = (hz: number) => 1 - Math.exp(-2 * Math.PI * hz / sampleRate);
  const low = pole(95), high = pole(650), soften = pole(430);
  const gain = .95 * Math.sqrt(sampleRate / 48000);
  let rumble = 0, air = 0, smooth = 0;
  // Prime the filters with the end of the noise so the breeze wraps without a seam.
  for (let i = -Math.round(.08 * sampleRate); i < samples.length; i++) {
    const noise = samples[i < 0 ? samples.length + i : i]!;
    rumble += low * (noise - rumble);
    air += high * (noise - air);
    smooth += soften * ((air - rumble) - smooth);
    if (i >= 0) samples[i] = gain * smooth;
  }
}

/** Seamless, band-limited textures. No full-spectrum white-noise loops. */
export function synthesizeLoop(kind: RideTexture, sampleRate: number) {
  if (kind === 'roll') return pavementRoll(sampleRate);
  const duration = kind === 'wind' ? 6 : 2;
  const data = new Float32Array(sampleRate * duration);
  if (kind === 'wind') fillAirflow(data, sampleRate);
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
  const bands = { wind: [80, 900, 0.085], grind: [280, 1600, 0.13], skid: [180, 1100, 0.12] } as const;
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
    const pulse = kind === 'wind' ? 1 : 0.85 + Math.cos(2 * Math.PI * 23 * t) * 0.15;
    data[i] *= pulse; peak = Math.max(peak, Math.abs(data[i]!));
  }
  if (peak > 0.7) for (let i = 0; i < data.length; i++) data[i] *= 0.7 / peak;
  return data;
}
