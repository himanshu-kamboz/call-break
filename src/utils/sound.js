/**
 * Lightweight Web Audio API sound effects for offline card interactions.
 */

let audioCtx = null;

function getContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone({ freq = 440, duration = 0.08, type = 'sine', gain = 0.06, delay = 0 }) {
  try {
    const ctx = getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    amp.gain.setValueAtTime(0.001, now);
    amp.gain.exponentialRampToValueAtTime(gain, now + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(amp);
    amp.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // Ignore audio errors when blocked by browser autoplay rules
  }
}

export const soundFX = {
  buttonClick(enabled) {
    if (!enabled) return;
    playTone({ freq: 480, duration: 0.035, type: 'sine', gain: 0.035 });
  },
  cardSelect(enabled) {
    if (!enabled) return;
    playTone({ freq: 580, duration: 0.04, type: 'triangle', gain: 0.045 });
  },
  cardPlay(enabled) {
    if (!enabled) return;
    playTone({ freq: 250, duration: 0.055, type: 'triangle', gain: 0.075 });
    playTone({ freq: 175, duration: 0.045, type: 'sine', gain: 0.045, delay: 0.02 });
  },
  deal(enabled) {
    if (!enabled) return;
    playTone({ freq: 360, duration: 0.038, type: 'triangle', gain: 0.038 });
  },
  bid(enabled) {
    if (!enabled) return;
    playTone({ freq: 520, duration: 0.07, type: 'sine', gain: 0.05 });
  },
  trickWin(enabled) {
    if (!enabled) return;
    playTone({ freq: 440, duration: 0.08, type: 'sine', gain: 0.05 });
    playTone({ freq: 554, duration: 0.11, type: 'sine', gain: 0.055, delay: 0.07 });
  },
  roundComplete(enabled) {
    if (!enabled) return;
    playTone({ freq: 440, duration: 0.1, type: 'sine', gain: 0.06 });
    playTone({ freq: 554, duration: 0.1, type: 'sine', gain: 0.06, delay: 0.09 });
    playTone({ freq: 659, duration: 0.16, type: 'sine', gain: 0.07, delay: 0.18 });
  },
};
