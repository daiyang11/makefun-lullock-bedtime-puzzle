// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh session for a fixed number of steps, steered by a simple autopilot that turns
// the dial toward the nearest unsettled star's home, so the frame is what a real session
// looks like at that moment — and the same seed always gives the same frame.
import { STEP } from './config.js';
import { angleGap, duskOf, easeDial, fadeGlow, turnDial } from './puzzle.js';
import { startBreath } from './breath.js';

/** How far the autopilot turns the dial in one step, radians: slow, like a tired hand. */
const AUTOPILOT_TURN = 0.09;

/** Steer the dial one step toward the nearest unsettled piece's home. */
function autopilot(puzzle) {
  let best = null;
  let bestGap = Infinity;
  for (const piece of puzzle.pieces) {
    if (piece.settled) continue;
    const gap = Math.abs(angleGap(piece.start + puzzle.angle, piece.home));
    if (gap < bestGap) {
      bestGap = gap;
      best = piece;
    }
  }
  if (best === null) return 0;
  const gap = angleGap(best.start + puzzle.angle, best.home);
  return Math.max(-AUTOPILOT_TURN, Math.min(AUTOPILOT_TURN, -gap));
}

/** Run the session forward for `seconds` of play, then return the phase it reached. */
function playForward(session, seconds, sound) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (session.phase === 'breath' || session.phase === 'done') break;
    const settled = turnDial(session.puzzle, autopilot(session.puzzle), STEP);
    for (const name of settled) session.onSettled(name, sound);
    fadeGlow(session.puzzle, STEP);
    session.time += STEP;
  }
  return session.phase;
}

/**
 * Set `session` to the named scene (start, play or end; any other name is start).
 * - start: the bright opening, the dial untouched, no star settled.
 * - play: mid-session, four stars settled, the scene already dimming.
 * - end: the last star settled and the breathing cue halfway through its first breath.
 */
export function stageShot(name, session, sound) {
  session.reset();
  if (name !== 'play' && name !== 'end') {
    return 'begin';
  }
  session.phase = 'play';
  if (name === 'play') {
    // Mid-session: turn the dial just far enough that four stars are home.
    playForward(session, 4.0, sound);
    return session.phase;
  }
  // End: turn until every star is home, then let the cue begin and breathe in.
  let guard = 0;
  while (session.puzzle.settled < session.puzzle.pieces.length && guard < 6000) {
    const settled = turnDial(session.puzzle, autopilot(session.puzzle), STEP);
    for (const n of settled) session.onSettled(n, sound);
    fadeGlow(session.puzzle, STEP);
    session.time += STEP;
    guard += 1;
  }
  startBreath(session.breath);
  session.phase = 'breath';
  session.breath.time = 2.0;
  session.breathFade = 1;
  return session.phase;
}
