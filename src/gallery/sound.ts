import { music } from "@/data/music";
import { rooms } from "@/data/rooms";

// All gallery sound, synthesised with Web Audio (no files to download): paw-steps that follow the
// puppy's speed, a soft pad per room (or your own music track, see src/data/music.ts), little UI
// cues and a bark. Sound is on by default; nothing is created until the Enter click (the user
// gesture browsers require), and a visitor who turns it off is remembered.

const STORAGE_KEY = "sid-portfolio:sound";
const VOLUME = 0.9;

export function soundWanted(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

export function rememberSound(on: boolean) {
  try {
    window.localStorage.setItem(STORAGE_KEY, on ? "on" : "off");
  } catch {
    // Not remembered; fine.
  }
}

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noise: AudioBuffer | null = null;
let enabled = false;

function audio(): AudioContext | null {
  if (!enabled) return null;
  if (!ctx) {
    const Context = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Context) return null;
    ctx = new Context();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return ctx;
}

/** Turn sound on or off. Turning it on must happen inside a click or key handler. */
export function setSoundOn(on: boolean) {
  enabled = on || enabled; // once created, keep the context; just fade it
  const c = audio();
  if (!c || !master) return;
  if (on) void c.resume();
  master.gain.setTargetAtTime(on ? VOLUME : 0, c.currentTime, 0.08);
  enabled = on;
  if (track) {
    if (on) void track.play().catch(() => {});
    else window.setTimeout(() => !enabled && track?.pause(), 400); // after the fade-out
  }
}

function tone(freq: number, at: number, duration: number, { type = "sine" as OscillatorType, volume = 0.1, glideTo = 0 } = {}) {
  const c = audio();
  if (!c || !master) return;
  const start = c.currentTime + at;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, start + duration);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain).connect(master);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export type Cue = "prompt" | "open" | "close" | "link" | "room";

export function playCue(cue: Cue, roomIndex = 0) {
  switch (cue) {
    case "prompt":
      tone(880, 0, 0.09, { volume: 0.06 });
      tone(1175, 0.07, 0.12, { volume: 0.06 });
      break;
    case "open":
      tone(440, 0, 0.16, { type: "triangle", volume: 0.09, glideTo: 880 });
      break;
    case "close":
      tone(660, 0, 0.14, { type: "triangle", volume: 0.07, glideTo: 330 });
      break;
    case "link":
      [523, 659, 784].forEach((f, i) => tone(f, i * 0.07, 0.18, { type: "triangle", volume: 0.07 }));
      break;
    case "room": {
      const scale = [262, 294, 330, 392, 440, 523, 587, 659];
      const root = scale[roomIndex % scale.length];
      tone(root, 0, 0.25, { volume: 0.06 });
      tone(root * 1.5, 0.1, 0.35, { volume: 0.05 });
      break;
    }
  }
}

// ---------------------------------------------------------------------------------------------
// Bark. A real bark is a short, rough, voiced burst whose pitch jumps up and falls away while the
// mouth opens and shuts. So: a sawtooth "voice" with that pitch contour and a fast wobble for
// roughness, soft-clipped for grit, plus a breath of noise, all shaped by three vocal-tract
// formant filters whose frequencies sweep with the mouth, under a sharp attack and quick decay.
// ---------------------------------------------------------------------------------------------

let growl: Float32Array | null = null;

function growlCurve() {
  if (!growl) {
    growl = new Float32Array(1024);
    for (let i = 0; i < growl.length; i++) growl[i] = Math.tanh(3 * ((i / (growl.length - 1)) * 2 - 1));
  }
  return growl;
}

/** Formants: [closed, open, closing] frequency in Hz, Q, level. */
const FORMANTS: [number, number, number, number, number][] = [
  [650, 1150, 600, 5, 3.2],
  [1700, 2100, 1600, 7, 1.6],
  [2900, 3200, 2800, 9, 0.7],
];

function bark(at: number, pitch: number) {
  const c = audio();
  if (!c || !master || !noise) return;
  const t = c.currentTime + at;
  const end = t + 0.24;
  const f0 = 440 * pitch; // a puppy: higher than a big dog's woof

  const voice = c.createOscillator();
  voice.type = "sawtooth";
  voice.frequency.setValueAtTime(f0 * 0.8, t);
  voice.frequency.exponentialRampToValueAtTime(f0 * 1.25, t + 0.03);
  voice.frequency.exponentialRampToValueAtTime(f0 * 0.68, t + 0.17);
  const wobble = c.createOscillator();
  wobble.frequency.value = 50 + Math.random() * 25;
  const wobbleDepth = c.createGain();
  wobbleDepth.gain.value = f0 * 0.09;
  wobble.connect(wobbleDepth).connect(voice.frequency);

  const drive = c.createGain();
  drive.gain.value = 2.2;
  const shaper = c.createWaveShaper();
  shaper.curve = growlCurve();
  voice.connect(drive).connect(shaper);

  const breath = c.createBufferSource();
  breath.buffer = noise;
  const breathTone = c.createBiquadFilter();
  breathTone.type = "highpass";
  breathTone.frequency.value = 900;
  const breathLevel = c.createGain();
  breathLevel.gain.value = 0.45;
  breath.connect(breathTone).connect(breathLevel);

  const envelope = c.createGain();
  envelope.gain.setValueAtTime(0.0001, t);
  envelope.gain.exponentialRampToValueAtTime(0.24, t + 0.008);
  envelope.gain.exponentialRampToValueAtTime(0.15, t + 0.05);
  envelope.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
  envelope.connect(master);

  for (const [closed, open, closing, q, level] of FORMANTS) {
    const formant = c.createBiquadFilter();
    formant.type = "bandpass";
    formant.Q.value = q;
    formant.frequency.setValueAtTime(closed, t);
    formant.frequency.exponentialRampToValueAtTime(open, t + 0.035);
    formant.frequency.exponentialRampToValueAtTime(closing, t + 0.17);
    const gain = c.createGain();
    gain.gain.value = level;
    shaper.connect(formant);
    breathLevel.connect(formant);
    formant.connect(gain).connect(envelope);
  }

  voice.start(t);
  wobble.start(t);
  breath.start(t, Math.random() * 0.05, 0.25);
  voice.stop(end);
  wobble.stop(end);
}

/** When each bark in one outburst starts (seconds from now): one, two or sometimes three. */
export function barkPattern(): number[] {
  const roll = Math.random();
  const count = roll < 0.4 ? 1 : roll < 0.85 ? 2 : 3;
  const offsets = [0];
  for (let i = 1; i < count; i++) offsets.push(offsets[i - 1] + 0.2 + Math.random() * 0.1);
  return offsets;
}

export function playBarks(offsets: number[]) {
  const pitch = 0.94 + Math.random() * 0.12;
  offsets.forEach((at, i) => bark(at, pitch * (1 - i * 0.04)));
}

/** One soft paw tap: a short band-passed noise burst. */
export function pawStep(left: boolean) {
  const c = audio();
  if (!c || !master || !noise) return;
  const source = c.createBufferSource();
  source.buffer = noise;
  const filter = c.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = (left ? 1100 : 1350) + Math.random() * 200;
  filter.Q.value = 1.4;
  const gain = c.createGain();
  const start = c.currentTime;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(0.12, start + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.06);
  source.connect(filter).connect(gain).connect(master);
  source.start(start, Math.random() * 0.2, 0.08);
}

// ---------------------------------------------------------------------------------------------
// Ambience: your music track if one is set, otherwise two quiet detuned sines (a root and its
// fifth) per room, crossfaded on room change.
// ---------------------------------------------------------------------------------------------

let pad: { gain: GainNode; oscillators: OscillatorNode[] } | null = null;

const HALL_ROOT = 98;
const ROOM_ROOTS = [131, 147, 165, 175, 196, 110, 123, 87];

export const roomIndex = (roomId: string) => rooms.findIndex((room) => room.id === roomId);

/** Your own track (src/data/music.ts), looped under everything else; replaces the synth pad. */
let track: HTMLAudioElement | null = null;

function startMusic(c: AudioContext) {
  if (track || !music || !master) return;
  track = new Audio(music.src);
  track.loop = true;
  const level = c.createGain();
  level.gain.value = music.volume ?? 0.35;
  c.createMediaElementSource(track).connect(level).connect(master);
  void track.play().catch(() => {});
}

export function setAmbience(roomId: string) {
  const c = audio();
  if (!c || !master) return;
  if (music) return startMusic(c);
  const index = roomIndex(roomId);
  const root = index >= 0 ? ROOM_ROOTS[index % ROOM_ROOTS.length] : HALL_ROOT;
  const now = c.currentTime;

  if (pad) {
    const old = pad;
    old.gain.gain.setTargetAtTime(0, now, 0.4);
    old.oscillators.forEach((osc) => osc.stop(now + 2));
  }
  const gain = c.createGain();
  gain.gain.value = 0;
  gain.gain.setTargetAtTime(0.03, now, 0.6);
  const filter = c.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 700;
  filter.connect(gain).connect(master);
  const oscillators = [root, root * 1.003, root * 1.5].map((freq) => {
    const osc = c.createOscillator();
    osc.type = "sine";
    osc.frequency.value = freq;
    osc.connect(filter);
    osc.start(now);
    return osc;
  });
  pad = { gain, oscillators };
}
