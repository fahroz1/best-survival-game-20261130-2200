// Small WebAudio sounds, all synthesized — no audio files, no network.
// A chop thock, a pickup pluck, a hurt yelp, a craft chime, a wolf growl.
let ctx = null;
let muted = false;

export function isMuted() { return muted; }
export function toggleMute() { muted = !muted; return muted; }

function audio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function blip(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export const sfx = {
  chop() { blip(160, 0.09, 'square', 0.12, 90); },
  pickup() { blip(520, 0.12, 'sine', 0.14, 880); },
  hurt() { blip(220, 0.25, 'sawtooth', 0.16, 70); },
  craft() { blip(440, 0.1, 'triangle', 0.14); setTimeout(() => blip(660, 0.14, 'triangle', 0.14), 90); },
  eat() { blip(300, 0.08, 'sine', 0.12, 420); },
  growl() { blip(85, 0.5, 'sawtooth', 0.1, 55); },
  dawn() { blip(392, 0.3, 'triangle', 0.1, 523); setTimeout(() => blip(523, 0.4, 'triangle', 0.1), 140); },
  gameover() { blip(196, 0.5, 'triangle', 0.14, 98); setTimeout(() => blip(147, 0.7, 'triangle', 0.14), 220); },
};
