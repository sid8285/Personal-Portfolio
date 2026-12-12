// A puppy bark, synthesised. Clean oscillators sound like a video game, so this builds the sound
// the way a throat does: a train of vocal-fold pulses, each a little off in timing and strength
// (jitter and shimmer are what make a voice sound alive), with breath noise riding on it and a
// rough, period-doubled middle. That raw voice is rendered sample by sample, then shaped by the
// mouth (formant filters that sweep open and shut) and given a short room echo.

const BARK_SECONDS = 0.3;

/** The raw voice of one bark: pulses with jitter, shimmer and breath, under the bark's envelope. */
function renderVoice(sampleRate: number, pitch: number): Float32Array {
  const length = Math.floor(sampleRate * BARK_SECONDS);
  const out = new Float32Array(length);
  const f0 = 520 * pitch; // a small dog's bark sits high
  let phase = 0;
  let period = 0;
  let jitter = 1;
  let shimmer = 1;
  let previousFlow = 0;
  let breathColour = 0;
  let peak = 0;

  for (let n = 0; n < length; n++) {
    const t = n / sampleRate;
    // Pitch jumps up as the bark starts, then falls away.
    const f = (t < 0.035 ? f0 * (0.8 + 0.45 * (t / 0.035)) : f0 * (1.25 - 0.62 * Math.min((t - 0.035) / 0.17, 1))) * jitter;
    phase += f / sampleRate;
    if (phase >= 1) {
      phase -= 1;
      period++;
      jitter = 1 + (Math.random() * 2 - 1) * 0.06;
      shimmer = 1 + (Math.random() * 2 - 1) * 0.25;
      if (t > 0.03 && t < 0.14 && period % 2) shimmer *= 0.55; // rough, growly middle
    }
    // Glottal flow (opens smoothly, snaps shut); its slope is what the ear hears as voice.
    const flow = phase < 0.4 ? 0.5 * (1 - Math.cos((Math.PI * phase) / 0.4)) : phase < 0.6 ? Math.cos((Math.PI * (phase - 0.4)) / 0.4) : 0;
    const voiced = (flow - previousFlow) * shimmer * (sampleRate / f);
    previousFlow = flow;
    // Breath: a puff at the start, then noise that pulses with the folds.
    breathColour = breathColour * 0.6 + (Math.random() * 2 - 1) * 0.4;
    const breath = breathColour * ((t < 0.015 ? 1.6 : 0.35) + 0.6 * flow);
    // Envelope: sharp onset, a short body, then a quick fall.
    const envelope = Math.min(1, t / 0.005) * (t < 0.07 ? 1 - (0.3 * t) / 0.07 : 0.7 * Math.exp(-(t - 0.07) / 0.035));
    out[n] = envelope * (voiced * 0.12 + breath);
    peak = Math.max(peak, Math.abs(out[n]));
  }
  for (let n = 0; n < length; n++) out[n] /= peak || 1;
  return out;
}

/** Mouth resonances: [closed, open, closing] Hz, Q, level. Includes a low chest resonance. */
const FORMANTS: [number, number, number, number, number][] = [
  [380, 420, 360, 3, 0.6],
  [700, 1200, 650, 4, 1.4],
  [1700, 2150, 1600, 6, 0.9],
  [3000, 3300, 2900, 8, 0.35],
];

const echoes = new WeakMap<BaseAudioContext, ConvolverNode>();

/** A small, shared room echo, so barks sit in the space instead of in your ear. */
function roomEcho(c: BaseAudioContext, out: AudioNode): ConvolverNode {
  let echo = echoes.get(c);
  if (!echo) {
    const seconds = 0.45;
    const impulse = c.createBuffer(2, Math.floor(c.sampleRate * seconds), c.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const data = impulse.getChannelData(channel);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 3.5);
    }
    echo = c.createConvolver();
    echo.buffer = impulse;
    const wet = c.createGain();
    wet.gain.value = 0.22;
    echo.connect(wet).connect(out);
    echoes.set(c, echo);
  }
  return echo;
}

/** Play one bark at context time `when` into `out`. `pitch` near 1 varies the dog a little. */
export function scheduleBark(c: BaseAudioContext, out: AudioNode, when: number, pitch: number, volume = 0.5) {
  const voice = c.createBuffer(1, Math.floor(c.sampleRate * BARK_SECONDS), c.sampleRate);
  voice.getChannelData(0).set(renderVoice(c.sampleRate, pitch));
  const source = c.createBufferSource();
  source.buffer = voice;

  const mouth = c.createGain();
  for (const [closed, open, closing, q, level] of FORMANTS) {
    const formant = c.createBiquadFilter();
    formant.type = "bandpass";
    formant.Q.value = q;
    formant.frequency.setValueAtTime(closed, when);
    formant.frequency.exponentialRampToValueAtTime(open, when + 0.035);
    formant.frequency.exponentialRampToValueAtTime(closing, when + 0.18);
    const gain = c.createGain();
    gain.gain.value = level;
    source.connect(formant).connect(gain).connect(mouth);
  }
  const soften = c.createBiquadFilter();
  soften.type = "lowpass";
  soften.frequency.value = 5200;
  const level = c.createGain();
  level.gain.value = volume;
  mouth.connect(soften).connect(level);
  level.connect(out);
  level.connect(roomEcho(c, out));
  source.start(when);
}
