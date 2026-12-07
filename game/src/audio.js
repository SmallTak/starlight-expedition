// audio.js — all sound is synthesized with WebAudio oscillators: no audio
// files, no network, nothing to ship. Created lazily on the first player
// interaction (browsers block audio before that) and silent until then.

/** Fresh audio state; call ensure() from a user gesture. */
export function createAudio() {
  return { ctx: null, muted: false, thrustOsc: null, thrustGain: null };
}

/** Create the AudioContext if the browser allows it yet. Safe to call often. */
export function ensureAudio(audio) {
  if (audio.ctx) {
    if (audio.ctx.state === 'suspended') audio.ctx.resume();
    return;
  }
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audio.ctx = new Ctx();
  } catch {
    audio.ctx = null;
  }
}

/** One short beep: frequency in Hz, length in seconds, 'sine' or 'square'. */
export function beep(audio, freq, seconds, type = 'sine', volume = 0.08) {
  if (!audio.ctx || audio.muted) return;
  try {
    const osc = audio.ctx.createOscillator();
    const gain = audio.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, audio.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.ctx.currentTime + seconds);
    osc.connect(gain).connect(audio.ctx.destination);
    osc.start();
    osc.stop(audio.ctx.currentTime + seconds);
  } catch {
    // Sound is garnish: never let it break the game.
  }
}

/** A two-note chime for a completed discovery. */
export function discoveryChime(audio) {
  beep(audio, 660, 0.18, 'sine', 0.09);
  setTimeout(() => beep(audio, 990, 0.3, 'sine', 0.09), 130);
}

/** A low warning buzz for hull damage. */
export function damageBuzz(audio) {
  beep(audio, 110, 0.25, 'square', 0.07);
}

/** Start/stop the soft engine hum while thrusting. */
export function setThrustHum(audio, on) {
  if (!audio.ctx || audio.muted) return;
  try {
    if (on && !audio.thrustOsc) {
      const osc = audio.ctx.createOscillator();
      const gain = audio.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = 55;
      gain.gain.value = 0.03;
      osc.connect(gain).connect(audio.ctx.destination);
      osc.start();
      audio.thrustOsc = osc;
      audio.thrustGain = gain;
    } else if (!on && audio.thrustOsc) {
      audio.thrustOsc.stop();
      audio.thrustOsc = null;
      audio.thrustGain = null;
    }
  } catch {
    audio.thrustOsc = null;
  }
}
