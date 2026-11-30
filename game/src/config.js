// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
// Lullock is a wind-down, not a challenge: nothing here is fast, loud or bright.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The dial: the ring the player turns. */
export const DIAL = {
  x: 640,
  y: 352,
  radius: 208,
  rim: 14,
  /** Fastest the dial is ever allowed to turn, radians per second: a slow, sleepy turn. */
  maxSpeed: 0.55,
  /** How quickly the dial's spin eases out once the player lets go. */
  damping: 2.2,
  /** How far, in radians, a piece may sit from its home before it settles. */
  snapWindow: 0.07,
};

/** The seven star pieces that ride the dial, each with its own soft hue. */
export const PIECES = [
  { name: 'gold', hue: '#e8c37a' },
  { name: 'rose', hue: '#d9a0a8' },
  { name: 'sage', hue: '#a8c0a0' },
  { name: 'lilac', hue: '#b3a6d9' },
  { name: 'sky', hue: '#9db8d9' },
  { name: 'peach', hue: '#e0b48f' },
  { name: 'mint', hue: '#a8d0c0' },
];

/** The seven home slots, fixed angles around the dial (radians, 0 is east). */
export const HOMES = [0.45, 1.35, 2.24, 3.14, 4.04, 4.93, 5.83];

/** How far each piece starts from its home, in radians: staggered, so the pieces settle
 * one at a time as the dial turns, the nearest first. */
export const SPREAD = [0.35, 0.9, 1.5, 2.1, 2.7, 3.3, 3.9];

/** The breathing cue at the end of the session. */
export const BREATH = {
  inhaleSeconds: 4,
  exhaleSeconds: 6,
  breaths: 3,
  minRadius: 46,
  maxRadius: 118,
};

/** How long the last settled piece glows before the breathing cue begins. */
export const SETTLE_PAUSE = 1.6;

/** The sky: colours at full dusk (0, the bright opening) and at full night (1). */
export const SKY = {
  top: ['#2e3a5c', '#070a18'],
  horizon: ['#6b7ba6', '#141b31'],
  moon: ['#f2e8cf', '#c9c2ab'],
  stars: 150,
};

/** The text shown on screen, all of it soft and unhurried. */
export const WORDS = {
  title: 'Lullock',
  subtitle: 'a slow puzzle for switching off',
  hint: 'drag the ring, gently — settle each star into its home',
  begin: 'begin the night',
  again: 'begin again',
  breatheIn: 'breathe in',
  breatheOut: 'breathe out',
  goodnight: 'sleep well',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const TITLE_FONT = 'Georgia, "Times New Roman", serif';
