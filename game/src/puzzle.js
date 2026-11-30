// The puzzle: one slow ring, the dial, carrying seven star pieces. The player turns the
// dial by dragging it (or with the arrow keys) and each piece settles into its fixed home
// slot as it drifts past it. Nothing here is timed or scored; the only progress is the
// dusk deepening, one settled star at a time.
import { DIAL, HOMES, PIECES, SPREAD } from './config.js';
import { withAlpha } from './random.js';

/** The smallest signed angle between two angles, in (-PI, PI]. */
export function angleGap(a, b) {
  let gap = (a - b) % (Math.PI * 2);
  if (gap > Math.PI) gap -= Math.PI * 2;
  if (gap <= -Math.PI) gap += Math.PI * 2;
  return gap;
}

/** A fresh puzzle: the dial at rest, every piece waiting away from its home. */
export function makePuzzle() {
  return {
    angle: 0,
    speed: 0,
    dragging: false,
    pieces: PIECES.map((piece, i) => ({
      name: piece.name,
      hue: piece.hue,
      // The piece's home, fixed on the rim, and where it starts: its home plus its own
      // stagger, so turning the dial walks the pieces home one at a time.
      home: HOMES[i],
      start: HOMES[i] + SPREAD[i],
      settled: false,
      glow: 0,
    })),
    settled: 0,
  };
}

/** The world angle of a piece: its start plus the dial's turn, unless it has settled home. */
export function pieceAngle(puzzle, piece) {
  return piece.settled ? piece.home : piece.start + puzzle.angle;
}

/** How much of the session is done: settled stars over all stars. */
export function duskOf(puzzle) {
  return puzzle.settled / puzzle.pieces.length;
}

/**
 * Turn the dial by `delta` radians this step, never faster than the gentle cap, and settle
 * any piece that drifts into its home. Returns the names of the pieces that settled.
 */
export function turnDial(puzzle, delta, dt) {
  const settled = [];
  const capped = Math.max(-DIAL.maxSpeed * dt, Math.min(DIAL.maxSpeed * dt, delta));
  puzzle.angle += capped;
  puzzle.speed = capped / dt;
  for (const piece of puzzle.pieces) {
    if (piece.settled) continue;
    if (Math.abs(angleGap(pieceAngle(puzzle, piece), piece.home)) < DIAL.snapWindow) {
      piece.settled = true;
      piece.glow = 1;
      puzzle.settled += 1;
      settled.push(piece.name);
    }
  }
  return settled;
}

/** Let the dial's spin ease out once the player lets go. */
export function easeDial(puzzle, dt) {
  if (puzzle.dragging || Math.abs(puzzle.speed) < 0.001) {
    puzzle.speed = 0;
    return [];
  }
  puzzle.speed *= Math.exp(-DIAL.damping * dt);
  return turnDial(puzzle, puzzle.speed * dt, dt);
}

/** Let each settled piece's glow fade back to its resting light. */
export function fadeGlow(puzzle, dt) {
  for (const piece of puzzle.pieces) {
    if (piece.glow > 0) piece.glow = Math.max(0, piece.glow - dt * 0.25);
  }
}

/** Paint the dial, its home slots and its pieces, at the given dusk. */
export function drawPuzzle(ctx, puzzle, dusk, time) {
  const { x, y, radius, rim } = DIAL;
  const dim = 1 - dusk * 0.45;

  // The dial's face: a soft disc, darker as the night deepens.
  ctx.save();
  ctx.fillStyle = withAlpha('#2c3550', 0.55 * dim + 0.2);
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = withAlpha('#8fa0c4', 0.35 * dim + 0.08);
  ctx.lineWidth = 2;
  ctx.stroke();

  // The seven home slots on the rim, faint crescents waiting for their star.
  for (let i = 0; i < HOMES.length; i += 1) {
    const a = HOMES[i];
    const hx = x + Math.cos(a) * radius;
    const hy = y + Math.sin(a) * radius;
    const settled = puzzle.pieces[i].settled;
    ctx.strokeStyle = settled ? withAlpha(puzzle.pieces[i].hue, 0.9) : withAlpha('#c8d0e4', 0.4 * dim + 0.1);
    ctx.lineWidth = settled ? 3 : 1.5;
    ctx.beginPath();
    ctx.arc(hx, hy, 17, 0, Math.PI * 2);
    ctx.stroke();
    if (settled) {
      ctx.fillStyle = withAlpha(puzzle.pieces[i].hue, 0.25 + 0.35 * puzzle.pieces[i].glow);
      ctx.beginPath();
      ctx.arc(hx, hy, 24 + 8 * puzzle.pieces[i].glow, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // The pieces riding the dial: soft orbs with a small star cut inside.
  for (const piece of puzzle.pieces) {
    if (piece.settled) continue;
    const a = pieceAngle(puzzle, piece);
    const px = x + Math.cos(a) * radius;
    const py = y + Math.sin(a) * radius;
    const breathe = 1 + 0.06 * Math.sin(time * 0.9 + a * 3);
    ctx.fillStyle = withAlpha(piece.hue, 0.28 * dim + 0.12);
    ctx.beginPath();
    ctx.arc(px, py, 26 * breathe, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = withAlpha(piece.hue, 0.85 * dim + 0.15);
    ctx.beginPath();
    ctx.arc(px, py, 13 * breathe, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = withAlpha('#fff8e6', 0.9);
    ctx.beginPath();
    ctx.arc(px - 3, py - 3, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // The settled pieces, resting in their homes, twinkling gently.
  for (const piece of puzzle.pieces) {
    if (!piece.settled) continue;
    const a = piece.home;
    const px = x + Math.cos(a) * radius;
    const py = y + Math.sin(a) * radius;
    const twinkle = 0.8 + 0.2 * Math.sin(time * 1.1 + a * 5);
    ctx.fillStyle = withAlpha(piece.hue, (0.75 + 0.25 * piece.glow) * twinkle);
    drawStar(ctx, px, py, 15 + 6 * piece.glow, 6.5 + 2.5 * piece.glow);
  }

  // The dial's hub: a small crescent moon at its centre.
  ctx.fillStyle = withAlpha('#f2e8cf', 0.75 * dim + 0.15);
  ctx.beginPath();
  ctx.arc(x, y, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = withAlpha('#2c3550', 0.85);
  ctx.beginPath();
  ctx.arc(x + 11, y - 6, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A four-point star, drawn as two thin diamonds. */
function drawStar(ctx, x, y, outer, inner) {
  ctx.beginPath();
  ctx.moveTo(x, y - outer);
  ctx.lineTo(x + inner, y - inner);
  ctx.lineTo(x + outer, y);
  ctx.lineTo(x + inner, y + inner);
  ctx.lineTo(x, y + outer);
  ctx.lineTo(x - inner, y + inner);
  ctx.lineTo(x - outer, y);
  ctx.lineTo(x - inner, y - inner);
  ctx.closePath();
  ctx.fill();
}
