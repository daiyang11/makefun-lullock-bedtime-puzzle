// Lullock: one slow session. The player turns the dial, the stars settle home one at a
// time, the sky deepens and the hum fades, and the night closes on a breathing cue.
// No score, no timer, no fail state, no fast action.
import { BREATH, DIAL, FIELD, FONT, SETTLE_PAUSE, STEP, TITLE_FONT, WORDS } from './config.js';
import { makeSky, drawSky } from './sky.js';
import { makePuzzle, drawPuzzle, duskOf, easeDial, fadeGlow, turnDial } from './puzzle.js';
import { makeSound, startSound, setPadLevel, chime, setMuted } from './sound.js';
import { makeBreath, startBreath, stepBreath, drawBreath } from './breath.js';
import { stageShot } from './shots.js';
import { withAlpha } from './random.js';

const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
const ctx = canvas.getContext('2d');

/** The whole session, in one object, so the screenshot scenes can reset and replay it. */
function makeSession() {
  const session = {
    sky: makeSky(20261130),
    puzzle: makePuzzle(),
    breath: makeBreath(),
    sound: makeSound(),
    phase: 'begin',
    time: 0,
    settlePause: -1,
    breathFade: 0,
    pendingTurn: 0,
    keyTurn: 0,
    lastPointerAngle: null,
    hintAlpha: 1,
  };
  return session;
}

const session = makeSession();

// A handle for testing and debugging (the playtest reads the dial's angle through it).
window.__lullock = session;

/** Start over: a fresh dial, a fresh sky, the night beginning again. */
session.reset = function reset() {
  session.puzzle = makePuzzle();
  session.breath = makeBreath();
  session.phase = 'begin';
  session.time = 0;
  session.settlePause = -1;
  session.breathFade = 0;
  session.pendingTurn = 0;
  session.keyTurn = 0;
  session.lastPointerAngle = null;
  session.hintAlpha = 1;
  setStatus('Lullock: drag the ring to settle the stars.');
};

/** A star settled home: chime, deepen the dusk, and, for the last one, count down to breath. */
session.onSettled = function onSettled(name, sound) {
  const index = session.puzzle.pieces.findIndex((p) => p.name === name);
  chime(sound, Math.max(0, index));
  setPadLevel(sound, duskOf(session.puzzle));
  setStatus(`${session.puzzle.settled} of 7 stars settled.`);
  if (session.puzzle.settled === session.puzzle.pieces.length) {
    session.settlePause = SETTLE_PAUSE;
  }
};

/** One fixed step of the session. */
session.update = function update(dt, sound) {
  session.time += dt;
  if (session.phase === 'play') {
    if (session.pendingTurn !== 0) {
      const settled = turnDial(session.puzzle, session.pendingTurn, dt);
      session.pendingTurn = 0;
      for (const name of settled) session.onSettled(name, sound);
    }
    if (session.keyTurn !== 0) {
      const settled = turnDial(session.puzzle, session.keyTurn * DIAL.maxSpeed * 0.7 * dt, dt);
      for (const name of settled) session.onSettled(name, sound);
    }
    const settled = easeDial(session.puzzle, dt);
    for (const name of settled) session.onSettled(name, sound);
    fadeGlow(session.puzzle, dt);
    session.hintAlpha = Math.max(0, 1 - session.puzzle.settled * 0.25);
    if (session.settlePause > 0) {
      session.settlePause -= dt;
      if (session.settlePause <= 0) {
        startBreath(session.breath);
        session.phase = 'breath';
        setStatus('All seven stars are home. Breathe in… breathe out…');
      }
    }
  } else if (session.phase === 'breath') {
    session.breathFade = Math.min(1, session.breathFade + dt * 0.8);
    fadeGlow(session.puzzle, dt);
    if (stepBreath(session.breath, sound, dt)) {
      session.phase = 'done';
      setStatus('Sleep well. Press begin again to play once more.');
    }
  }
};

/** Draw one frame: the sky, the dial, the breathing cue, and the words over them. */
session.draw = function draw() {
  const dusk = duskOf(session.puzzle);
  drawSky(ctx, session.sky, dusk, session.time);
  if (session.phase !== 'breath' && session.phase !== 'done') {
    drawPuzzle(ctx, session.puzzle, dusk, session.time);
  } else {
    ctx.save();
    ctx.globalAlpha = 1 - session.breathFade;
    drawPuzzle(ctx, session.puzzle, dusk, session.time);
    ctx.restore();
  }
  if (session.breath.active) drawBreath(ctx, session.breath, dusk, session.breathFade);

  // The night deepens over everything as the dusk grows.
  if (dusk > 0) {
    ctx.fillStyle = `rgba(4, 6, 16, ${(dusk * 0.22).toFixed(3)})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  drawWords(ctx, session, dusk);
};

/** The words on screen: title, hint, and the quiet buttons. */
function drawWords(ctx, session, dusk) {
  const fade = 1 - dusk * 0.5;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (session.phase === 'begin') {
    ctx.fillStyle = withAlpha('#e8e4d8', 0.95);
    ctx.font = `300 64px ${TITLE_FONT}`;
    ctx.fillText(WORDS.title, FIELD.width / 2, 108);
    ctx.fillStyle = withAlpha('#c8cdd9', 0.85);
    ctx.font = `300 22px ${FONT}`;
    ctx.fillText(WORDS.subtitle, FIELD.width / 2, 152);
    drawButton(ctx, FIELD.width / 2, 620, 240, 56, WORDS.begin);
  } else if (session.phase === 'play') {
    ctx.fillStyle = withAlpha('#dfe3ea', 0.75 * session.hintAlpha * fade + 0.1);
    ctx.font = `300 20px ${FONT}`;
    ctx.fillText(WORDS.hint, FIELD.width / 2, 668);
    ctx.fillStyle = withAlpha('#c8cdd9', 0.5 * fade + 0.08);
    ctx.font = `300 15px ${FONT}`;
    ctx.fillText(`${session.puzzle.settled} of 7 stars home`, FIELD.width / 2, 40);
  } else if (session.phase === 'done') {
    drawButton(ctx, FIELD.width / 2, 620, 220, 52, WORDS.again);
  }

  // The sound toggle, top right: a small moon that is full when sound is on.
  const muted = session.sound.muted;
  ctx.fillStyle = withAlpha('#e8e4d8', 0.55 * fade + 0.1);
  ctx.font = `300 15px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(muted ? 'sound off' : 'sound on', FIELD.width - 28, 40);
  ctx.textAlign = 'center';
}

/** A soft rounded button, drawn on the canvas. */
function drawButton(ctx, cx, cy, w, h, label) {
  ctx.save();
  ctx.fillStyle = 'rgba(232, 195, 122, 0.14)';
  ctx.strokeStyle = 'rgba(232, 195, 122, 0.65)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, cx - w / 2, cy - h / 2, w, h, h / 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f2e8cf';
  ctx.font = `300 22px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, cx, cy + 1);
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function setStatus(text) {
  statusLine.textContent = text;
}

// ---- input: drag the ring, or turn it with the arrow keys ----

function logicalPoint(event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = FIELD.width / rect.width;
  const scaleY = FIELD.height / rect.height;
  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY,
  };
}

function angleAt(point) {
  return Math.atan2(point.y - DIAL.y, point.x - DIAL.x);
}

function inButton(point, cx, cy, w, h) {
  return Math.abs(point.x - cx) <= w / 2 && Math.abs(point.y - cy) <= h / 2;
}

function beginNight() {
  startSound(session.sound);
  setPadLevel(session.sound, 0);
  session.phase = 'play';
  setStatus('Drag the ring, gently — settle each star into its home.');
}

canvas.addEventListener('pointerdown', (event) => {
  const point = logicalPoint(event);
  if (session.phase === 'begin') {
    if (inButton(point, FIELD.width / 2, 620, 240, 56)) beginNight();
    else beginNight();
    return;
  }
  if (session.phase === 'done' && inButton(point, FIELD.width / 2, 620, 220, 52)) {
    session.reset();
    return;
  }
  if (session.phase !== 'play') return;
  if (point.x > FIELD.width - 130 && point.y < 70) {
    setMuted(session.sound, !session.sound.muted);
    setPadLevel(session.sound, duskOf(session.puzzle));
    return;
  }
  session.puzzle.dragging = true;
  session.lastPointerAngle = angleAt(point);
  canvas.setPointerCapture(event.pointerId);
});

canvas.addEventListener('pointermove', (event) => {
  if (!session.puzzle.dragging || session.lastPointerAngle === null) return;
  const angle = angleAt(logicalPoint(event));
  let delta = angle - session.lastPointerAngle;
  if (delta > Math.PI) delta -= Math.PI * 2;
  if (delta < -Math.PI) delta += Math.PI * 2;
  session.pendingTurn += delta;
  session.lastPointerAngle = angle;
});

function endDrag() {
  session.puzzle.dragging = false;
  session.lastPointerAngle = null;
}
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

window.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') {
    if (session.phase === 'begin') {
      event.preventDefault();
      beginNight();
    } else if (session.phase === 'done') {
      session.reset();
    }
    return;
  }
  if (event.key === 'ArrowLeft') session.keyTurn = 1;
  if (event.key === 'ArrowRight') session.keyTurn = -1;
  if (event.key === 'm' || event.key === 'M') {
    setMuted(session.sound, !session.sound.muted);
    setPadLevel(session.sound, duskOf(session.puzzle));
  }
});
window.addEventListener('keyup', (event) => {
  if (event.key === 'ArrowLeft' && session.keyTurn === 1) session.keyTurn = 0;
  if (event.key === 'ArrowRight' && session.keyTurn === -1) session.keyTurn = 0;
});

// ---- boot: fit the canvas, stage a screenshot scene if asked, run the loop ----

function fitCanvas() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(FIELD.width * scale * dpr);
  canvas.height = Math.round(FIELD.height * scale * dpr);
  canvas.style.width = `${Math.round(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.round(FIELD.height * scale)}px`;
  ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  // A screenshot scene: the real rules, played forward, no waiting for a gesture.
  session.phase = 'play';
  stageShot(shot, session, session.sound);
  if (session.phase === 'play' && session.puzzle.settled === session.puzzle.pieces.length) {
    startBreath(session.breath);
    session.phase = 'breath';
  }
  session.draw();
} else {
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    accumulator += elapsed;
    while (accumulator >= STEP) {
      session.update(STEP, session.sound);
      accumulator -= STEP;
    }
    session.draw();
    requestAnimationFrame(frame);
  }
  session.reset();
  requestAnimationFrame(frame);
}
