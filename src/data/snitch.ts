/** The golden snitch's left wing, on a 120 by 56 sheet with the ball at 60, 33. The pages and the game both draw from this. */
// A wing is an arched arm with long, thin feathers fanned along it. The longest are at the tip.
const arm = (t: number) => { const u = 1 - t, q = (a: number, b: number, c: number, d: number) => u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; return [q(52, 47, 38, 25), q(27, 13, 8, 10)]; };
export const feathers = Array.from({ length: 10 }, (_, i) => {
  const t = i / 9, [x, y] = arm(0.12 + t * 0.88), long = 9 + t * 15, wide = 1.7 + t * 0.7, turn = ((112 + t * 66) * Math.PI) / 180;
  const at = (l: number, w: number) => `${(x + Math.cos(turn) * l - Math.sin(turn) * w).toFixed(1)} ${(y + Math.sin(turn) * l + Math.cos(turn) * w).toFixed(1)}`;
  return { leaf: `M${at(0, 0)}C${at(long * 0.3, wide)} ${at(long * 0.75, wide)} ${at(long, -0.6)}C${at(long * 0.7, -wide)} ${at(long * 0.3, -wide)} ${at(0, 0)}z`, vein: `M${at(1, 0)}L${at(long * 0.8, 0)}` };
});
export const spine = 'M53 28C47 13 38 7 25 9.200c-1.5.3-1.4 1.9.2 1.900C36 10.4 43 15 49 30z';
/** Where the wing joins the ball. */
export const SHOULDER = [52, 29] as const;
