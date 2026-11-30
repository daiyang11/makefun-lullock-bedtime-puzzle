// The night sky: a gradient that deepens with the dusk, a soft moon, and a field of stars
// that brighten as the sky darkens — the room getting darker while the stars come out.
import { FIELD, SKY } from './config.js';
import { makeRandom, mixHex, range, withAlpha } from './random.js';

/** Build the sky once: the stars' positions never change, only how bright they shine. */
export function makeSky(seed) {
  const random = makeRandom(seed);
  const stars = [];
  for (let i = 0; i < SKY.stars; i += 1) {
    stars.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height * 0.86,
      radius: range(random, 0.6, 1.9),
      twinkle: range(random, 0.25, 0.9),
      phase: random() * Math.PI * 2,
    });
  }
  const motes = [];
  for (let i = 0; i < 14; i += 1) {
    motes.push({
      x: random() * FIELD.width,
      y: range(random, 80, FIELD.height - 80),
      radius: range(random, 2.5, 5.5),
      drift: range(random, 2, 7),
      phase: random() * Math.PI * 2,
    });
  }
  return { stars, motes };
}

/** Paint the sky, the moon and the stars for `dusk` (0 is the bright opening, 1 is full night). */
export function drawSky(ctx, sky, dusk, time) {
  const top = mixHex(SKY.top[0], SKY.top[1], dusk);
  const horizon = mixHex(SKY.horizon[0], SKY.horizon[1], dusk);
  const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  gradient.addColorStop(0, top);
  gradient.addColorStop(1, horizon);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // The moon, high and pale, dimming a little as the night deepens.
  const moon = mixHex(SKY.moon[0], SKY.moon[1], dusk);
  ctx.save();
  ctx.globalAlpha = 0.9 - dusk * 0.25;
  ctx.fillStyle = moon;
  ctx.beginPath();
  ctx.arc(1064, 118, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.12;
  ctx.beginPath();
  ctx.arc(1064, 118, 66, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Stars: faint at the start, clearer as the sky darkens, each twinkling slowly.
  for (const star of sky.stars) {
    const glow = 0.25 + 0.55 * dusk;
    const alpha = glow * (0.55 + 0.45 * Math.sin(time * star.twinkle + star.phase));
    ctx.fillStyle = withAlpha('#e8ecf5', Math.max(0, alpha));
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fireflies drifting low, slow and unhurried.
  for (const mote of sky.motes) {
    const x = mote.x + Math.sin(time * 0.11 + mote.phase) * 26;
    const y = mote.y + Math.cos(time * 0.07 + mote.phase) * 14;
    const alpha = (0.10 + 0.16 * dusk) * (0.6 + 0.4 * Math.sin(time * 0.5 + mote.phase));
    ctx.fillStyle = withAlpha('#e8c37a', Math.max(0, alpha));
    ctx.beginPath();
    ctx.arc(x, y, mote.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}
