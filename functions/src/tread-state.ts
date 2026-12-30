import type { TireInput } from './tires';

type Pair = readonly [number, number];

/** Integrated raised cosine with zero slope at either endpoint. */
export function sineStep(t: number) {
  return t <= 0 ? 0 : t >= 1 ? 1 : t - Math.sin(2 * Math.PI * t) / (2 * Math.PI);
}

/** Dahl traction in the road frame. Trial forces read entering strain and
 * only the accepted wheel speed determines the new displacement. */
export function prepareBristles(
  model: { readonly bristleStiffness?: number; readonly bristleDamping?: number },
  bristles: Pair,
  capacity: number,
  effectiveRadius: number,
  method: 'trapezoidal' | 'backwardEuler'
) {
  const k = model.bristleStiffness ?? 1e5,
    d = model.bristleDamping ?? 5e3;
  const rate = (z: number, v: number) => v - (k * z * Math.abs(v)) / capacity;
  const force = (vx: number, vy: number, blend: number): Pair => {
    if (capacity === 0 || blend === 1) return [0, 0];
    const bx = -k * bristles[0] - d * rate(bristles[0], vx);
    const by = -k * bristles[1] - d * rate(bristles[1], vy);
    const weight = ((1 - blend) * capacity) / Math.max(capacity, Math.hypot(bx, by));
    return [weight * bx, weight * by];
  };
  function advance(
    { longitudinalSpeed: u, lateralSpeed: v, angularSpeed: w }: TireInput,
    dt: number
  ): Pair {
    const move = (z: number, v: number) => {
      if (!capacity) return 0;
      if (method === 'backwardEuler') return (z + dt * v) / (1 + (dt * k * Math.abs(v)) / capacity);
      return z + (dt * rate(z, v)) / (1 + (0.5 * dt * k * Math.abs(v)) / capacity);
    };
    return [move(bristles[0], u - effectiveRadius * w), move(bristles[1], v)];
  }
  return { force, advance };
}
