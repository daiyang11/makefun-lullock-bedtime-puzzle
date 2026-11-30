// The closing breathing cue: once the last star has settled, the dial fades away and a
// single circle breathes with the player — slow in, slower out — for three breaths, then
// the night says goodnight. No counting, no hurry.
import { BREATH, FIELD, WORDS } from './config.js';
import { breathTone } from './sound.js';
import { withAlpha } from './random.js';

/** A fresh breathing cue, waiting for the last star to settle. */
export function makeBreath() {
  return {
    active: false,
    done: false,
    /** Seconds since the cue began; -1 means it has not begun. */
    time: -1,
    breath: 0,
    inhaling: true,
    toneStarted: false,
  };
}

/** Begin the cue: called once, when the last piece settles. */
export function startBreath(breath) {
  breath.active = true;
  breath.time = 0;
  breath.breath = 0;
  breath.inhaling = true;
  breath.toneStarted = false;
}

/** Step the cue forward; returns true on the moment the cue finishes. */
export function stepBreath(breath, sound, dt) {
  if (!breath.active || breath.done) return false;
  breath.time += dt;
  const cycle = BREATH.inhaleSeconds + BREATH.exhaleSeconds;
  const inCycle = breath.time % cycle;
  const inhaling = inCycle < BREATH.inhaleSeconds;
  if (inhaling !== breath.inhaling || !breath.toneStarted) {
    breath.inhaling = inhaling;
    breath.toneStarted = true;
    breathTone(sound, inhaling);
  }
  const done = breath.time >= cycle * BREATH.breaths;
  if (done) {
    breath.done = true;
    return true;
  }
  return false;
}

/** The circle's radius right now: it grows with the inhale, shrinks with the exhale. */
export function breathRadius(breath) {
  const cycle = BREATH.inhaleSeconds + BREATH.exhaleSeconds;
  const inCycle = Math.min(breath.time, cycle * BREATH.breaths) % cycle;
  if (inCycle < BREATH.inhaleSeconds) {
    const t = inCycle / BREATH.inhaleSeconds;
    return BREATH.minRadius + (BREATH.maxRadius - BREATH.minRadius) * easeInOut(t);
  }
  const t = (inCycle - BREATH.inhaleSeconds) / BREATH.exhaleSeconds;
  return BREATH.maxRadius - (BREATH.maxRadius - BREATH.minRadius) * easeInOut(t);
}

function easeInOut(t) {
  return t * t * (3 - 2 * t);
}

/** Paint the breathing circle and its words; `fade` eases the dial out as the cue comes in. */
export function drawBreath(ctx, breath, dusk, fade) {
  const cx = FIELD.width / 2;
  const cy = FIELD.height / 2 - 20;
  const radius = breathRadius(breath);
  const alpha = Math.min(1, fade);

  ctx.save();
  ctx.globalAlpha = alpha;
  // The halo: a wide, faint ring around the breathing circle.
  ctx.strokeStyle = withAlpha('#b3a6d9', 0.16);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 26, 0, Math.PI * 2);
  ctx.stroke();
  // The circle itself, warm and soft.
  ctx.fillStyle = withAlpha('#e8c37a', 0.22);
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = withAlpha('#f2e8cf', 0.75);
  ctx.lineWidth = 2;
  ctx.stroke();

  // The words: breathe in, breathe out — then, at the end, sleep well.
  ctx.fillStyle = withAlpha('#e8e4d8', 0.92);
  ctx.font = `300 30px ${'Georgia, "Times New Roman", serif'}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (!breath.done) {
    ctx.fillText(breath.inhaling ? WORDS.breatheIn : WORDS.breatheOut, cx, cy);
  } else {
    ctx.font = `300 40px ${'Georgia, "Times New Roman", serif'}`;
    ctx.fillText(WORDS.goodnight, cx, cy);
  }
  ctx.restore();
}
