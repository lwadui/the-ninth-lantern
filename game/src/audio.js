// The Ninth Lantern — WebAudio synthesis. No audio files: every sound is
// a few oscillators shaped to feel like ember, glass and tide.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, { type = 'sine', gain = 0.12, slide = 0, delay = 0 } = {}) {
  const ac = ensureCtx();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, { gain = 0.08, delay = 0, freq = 900 } = {}) {
  const ac = ensureCtx();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export function sfx(name) {
  if (muted) return;
  switch (name) {
    case 'click': tone(660, 0.07, { type:'triangle', gain:0.06 }); break;
    case 'card': noise(0.12, { gain:0.05, freq:1800 }); tone(440, 0.1, { type:'triangle', gain:0.05, slide:220 }); break;
    case 'hit': noise(0.16, { gain:0.14, freq:500 }); tone(150, 0.18, { type:'sawtooth', gain:0.08, slide:-70 }); break;
    case 'bigHit': noise(0.3, { gain:0.18, freq:320 }); tone(90, 0.35, { type:'sawtooth', gain:0.12, slide:-40 }); break;
    case 'block': tone(320, 0.14, { type:'square', gain:0.05 }); tone(480, 0.12, { type:'triangle', gain:0.06, delay:0.03 }); break;
    case 'hurt': tone(220, 0.22, { type:'sawtooth', gain:0.1, slide:-110 }); break;
    case 'coin': tone(1180, 0.09, { type:'triangle', gain:0.07 }); tone(1560, 0.14, { type:'triangle', gain:0.07, delay:0.07 }); break;
    case 'power': [392, 523, 659].forEach((f, i) => tone(f, 0.22, { type:'triangle', gain:0.08, delay:i * 0.08 })); break;
    case 'kill': tone(520, 0.4, { type:'triangle', gain:0.1, slide:-380 }); noise(0.3, { gain:0.06, freq:700 }); break;
    case 'bell': tone(196, 1.1, { type:'sine', gain:0.16 }); tone(294, 0.9, { type:'sine', gain:0.07 }); tone(392, 0.7, { type:'sine', gain:0.04 }); break;
    case 'win': [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.4, { type:'triangle', gain:0.1, delay:i * 0.13 })); break;
    case 'lose': [392, 330, 262, 196].forEach((f, i) => tone(f, 0.45, { type:'triangle', gain:0.1, delay:i * 0.16 })); break;
    case 'draw': noise(0.08, { gain:0.035, freq:2400 }); break;
    default: break;
  }
}
