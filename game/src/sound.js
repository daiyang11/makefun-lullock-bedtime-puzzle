// The sound of the night: everything is synthesized with the Web Audio API, no audio
// files at all. A soft pad hums underneath the whole session and fades as the dusk
// deepens; each settled star answers with one quiet chime; the breathing cue breathes
// with a low swell. Nothing here is ever loud.
import { BREATH } from './config.js';

/** The pentatonic notes the settled stars chime, one per star, low to high. */
const CHIME_NOTES = [523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 1046.5];

/** Build the sound engine, silent until the player begins (browsers need a gesture). */
export function makeSound() {
  return {
    ctx: null,
    padGain: null,
    padOscillators: [],
    muted: false,
    started: false,
  };
}

/** Start the audio after the player's first gesture; safe to call twice. */
export function startSound(sound) {
  if (sound.started) return;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  const ctx = new AudioContext();
  sound.ctx = ctx;
  sound.started = true;

  // The pad: two slow sines a fifth apart, through a low-pass filter, very quiet.
  const padGain = ctx.createGain();
  padGain.gain.value = 0.0;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const oscA = ctx.createOscillator();
  oscA.type = 'sine';
  oscA.frequency.value = 130.81;
  const oscB = ctx.createOscillator();
  oscB.type = 'sine';
  oscB.frequency.value = 196.0;
  const oscC = ctx.createOscillator();
  oscC.type = 'triangle';
  oscC.frequency.value = 261.63;
  const oscCGain = ctx.createGain();
  oscCGain.gain.value = 0.25;
  oscA.connect(filter);
  oscB.connect(filter);
  oscC.connect(oscCGain);
  oscCGain.connect(filter);
  filter.connect(padGain);
  padGain.connect(ctx.destination);
  oscA.start();
  oscB.start();
  oscC.start();
  sound.padGain = padGain;
  sound.padOscillators = [oscA, oscB, oscC];

  // A slow swell on the pad, like slow breathing, so the hum never sits still.
  const lfo = ctx.createOscillator();
  lfo.type = 'sine';
  lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.012;
  lfo.connect(lfoGain);
  lfoGain.connect(padGain.gain);
  lfo.start();

  setPadLevel(sound, 0);
}

/** The pad's level for a dusk (0 is the bright opening, 1 is full night): it fades out. */
export function setPadLevel(sound, dusk) {
  if (!sound.ctx || !sound.padGain) return;
  const level = sound.muted ? 0 : 0.05 * (1 - dusk * 0.85);
  sound.padGain.gain.setTargetAtTime(level, sound.ctx.currentTime, 1.2);
}

/** One soft chime for the star that just settled, `index` 0-6, low to high. */
export function chime(sound, index) {
  if (!sound.ctx || sound.muted) return;
  const ctx = sound.ctx;
  const note = CHIME_NOTES[Math.min(index, CHIME_NOTES.length - 1)];
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(0.14, ctx.currentTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 2.4);
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.value = note;
  const fifth = ctx.createOscillator();
  fifth.type = 'sine';
  fifth.frequency.value = note * 2;
  const fifthGain = ctx.createGain();
  fifthGain.gain.value = 0.25;
  osc.connect(gain);
  fifth.connect(fifthGain);
  fifthGain.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  fifth.start();
  osc.stop(ctx.currentTime + 2.5);
  fifth.stop(ctx.currentTime + 2.5);
}

/** One low swell for a single breath phase, called once when the phase starts: it rises
 * through an inhale and falls away through an exhale, then stops. */
export function breathTone(sound, inhaling) {
  if (!sound.ctx || sound.muted) return;
  const ctx = sound.ctx;
  const seconds = inhaling ? BREATH.inhaleSeconds : BREATH.exhaleSeconds;
  const gain = ctx.createGain();
  const now = ctx.currentTime;
  if (inhaling) {
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.05, now + seconds);
  } else {
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.linearRampToValueAtTime(0.0001, now + seconds);
  }
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.value = 98;
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + seconds + 0.1);
}

/** Mute or unmute everything, keeping the pad's place. */
export function setMuted(sound, muted) {
  sound.muted = muted;
  if (!sound.ctx) return;
  if (sound.padGain) {
    sound.padGain.gain.setTargetAtTime(0, sound.ctx.currentTime, 0.3);
  }
}
