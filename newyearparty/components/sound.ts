"use client";
// All sounds are synthesized with Web Audio: no audio files to load on a phone connection.

let ctx: AudioContext | null = null;
let enabled = true;

export function setSound(on: boolean) {
  enabled = on;
  try { localStorage.setItem("pgoat:sound", on ? "1" : "0"); } catch {}
}
export function soundOn(): boolean {
  try { const v = localStorage.getItem("pgoat:sound"); if (v !== null) enabled = v === "1"; } catch {}
  return enabled;
}

function ac(): AudioContext | null {
  if (!enabled || typeof window === "undefined") return null;
  try {
    ctx = ctx || new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, dur = 0.08, type: OscillatorType = "square", vol = 0.05, when = 0) {
  const a = ac(); if (!a) return;
  const t = a.currentTime + when, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
}

function noise(dur: number, vol: number, when = 0, hp = 800) {
  const a = ac(); if (!a) return;
  const n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  f.type = "highpass"; f.frequency.value = hp; g.gain.value = vol;
  s.buffer = buf; s.connect(f).connect(g).connect(a.destination); s.start(a.currentTime + when);
}

export const sfx = {
  tap: () => tone(880, 0.05, "triangle", 0.05),
  tick: (i: number) => tone(620 + (i % 4) * 90, 0.04, "square", 0.03),
  // "แบ๊ะะะ": a sawtooth with fast vibrato through a vowel-ish band-pass filter
  bleat: (pitch = 1) => {
    const a = ac(); if (!a) return;
    const t = a.currentTime, o = a.createOscillator(), lfo = a.createOscillator(), lg = a.createGain();
    const f = a.createBiquadFilter(), g = a.createGain();
    o.type = "sawtooth"; o.frequency.setValueAtTime(420 * pitch, t); o.frequency.linearRampToValueAtTime(360 * pitch, t + 0.7);
    lfo.frequency.value = 22; lg.gain.value = 28 * pitch; lfo.connect(lg).connect(o.frequency);
    f.type = "bandpass"; f.frequency.value = 1100; f.Q.value = 2.5;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.75);
    o.connect(f).connect(g).connect(a.destination);
    o.start(t); lfo.start(t); o.stop(t + 0.8); lfo.stop(t + 0.8);
  },
  drumroll: (seconds: number) => {
    const hits = Math.floor(seconds * 22);
    for (let i = 0; i < hits; i++) noise(0.05, 0.05 + (i / hits) * 0.08, i / 22, 300);
  },
  boom: () => { noise(0.5, 0.18, 0, 60); tone(70, 0.4, "sine", 0.2); },
  fanfare: () => {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, "triangle", 0.09, i * 0.12));
    tone(1319, 0.7, "triangle", 0.08, 0.55); tone(784, 0.7, "triangle", 0.05, 0.55);
  },
  whoosh: () => noise(0.35, 0.08, 0, 2000),
  chime: () => { tone(1047, 0.25, "sine", 0.07); tone(1568, 0.35, "sine", 0.05, 0.08); },
};
