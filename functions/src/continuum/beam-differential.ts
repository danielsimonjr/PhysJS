// A jet stores value, gradient, and (when needed) the lower triangle of
// the Hessian with respect to Cartesian displacements and left rotations.
export type Jet = Float64Array;
export type Vector = Jet[];

/** Arithmetic for the local coordinates of one spatial element. */
export function beamDifferential(n: number, secondOrder = true, reuse = false) {
  const offset = n + 1,
    size = offset + (secondOrder ? (n * (n + 1)) / 2 : 0);
  // Higher-order members use a private scratch area during assembly.
  // Only numerical values leave the element, never the mutable jets.
  const scratch: Jet[] = [];
  let idx = 0;
  function allocate() {
    if (!reuse) return new Float64Array(size);
    let x = scratch[idx];
    if (!x) {
      x = new Float64Array(size);
      scratch.push(x);
    }
    idx++;
    return x;
  }
  function variable(x: number, i = -1) {
    const z = allocate();
    if (reuse) z.fill(0);
    z[0] = x;
    if (i >= 0) z[1 + i] = 1;
    return z;
  }

  function linear(a: Jet, b: Jet, factor = 1) {
    const z = allocate();
    for (let i = 0; i < size; i++) z[i] = a[i]! + factor * b[i]!;
    return z;
  }

  function product(a: Jet, b: Jet) {
    const z = allocate();
    const x = a[0]!,
      y = b[0]!;
    z[0] = x * y;
    let k = offset;
    for (let i = 1; i <= n; i++) {
      z[i] = a[i]! * y + x * b[i]!;
      if (secondOrder)
        for (let j = 1; j <= i; j++, k++)
          z[k] = a[k]! * y + x * b[k]! + a[i]! * b[j]! + a[j]! * b[i]!;
    }
    return z;
  }

  function unary(a: Jet, value: number, first: number, second: number) {
    const z = allocate();
    z[0] = value;
    let k = offset;
    for (let i = 1; i <= n; i++) {
      z[i] = first * a[i]!;
      if (secondOrder)
        for (let j = 1; j <= i; j++, k++) z[k] = first * a[k]! + second * a[i]! * a[j]!;
    }
    return z;
  }

  const combine = (a: Vector, b: Vector, factor = 1) => a.map((v, i) => linear(v, b[i]!, factor));
  const scale = (v: Vector, a: Jet) => v.map((x) => product(x, a));
  const dot = (v: Vector, w: Vector) =>
    linear(linear(product(v[0]!, w[0]!), product(v[1]!, w[1]!)), product(v[2]!, w[2]!));
  function cross(v: Vector, w: Vector) {
    return v.map((_, k) => {
      const i = (k + 1) % 3,
        j = (k + 2) % 3;
      return linear(product(v[i]!, w[j]!), product(v[j]!, w[i]!), -1);
    });
  }
  const values = (v: Vector) => v.map((x) => x[0]!);

  function inverseLength(squared: Jet) {
    const x = squared[0]!,
      v = 1 / Math.sqrt(x);
    return unary(squared, v, (-0.5 * v) / x, (0.75 * v) / (x * x));
  }

  // In a small neighborhood of the current pose, the unit quaternion of
  // a left spatial increment is [1-|d|²/8,d/2] to second order.
  function orientationJet(q: number[], first: number) {
    const d = [0, 1, 2].map((i) => variable(0, first + i));
    const r = q.slice(1).map((x) => variable(x));
    const half = linear(variable(1), dot(d, d), -0.125);
    return [
      linear(product(half, variable(q[0]!)), dot(d, r), -0.5),
      ...combine(combine(scale(r, half), d, 0.5 * q[0]!), cross(d, r), 0.5),
    ];
  }

  function actionsFromEnergy(energy: Jet, factor: number) {
    const endActions = Array.from(energy.slice(1, offset), (v) => v * factor);
    const tangent = Array.from({ length: n }, () => new Array<number>(n));
    let index = offset;
    for (let i = 0; i < n; i++)
      for (let j = 0; j <= i; j++) tangent[i]![j] = tangent[j]![i] = factor * energy[index++]!;
    // The pullback Hessian is symmetric. Convert to the derivative of
    // physical world moments under left increments, H - [M]× / 2.
    for (let start = 3; start < n; start += 6)
      for (let i = 0; i < 3; i++) {
        const j = start + ((i + 1) % 3),
          l = start + ((i + 2) % 3);
        const h = 0.5 * endActions[start + i]!;
        tangent[j]![l]! += h;
        tangent[l]![j]! -= h;
      }
    return { endActions, tangent };
  }

  return {
    variable,
    linear,
    product,
    unary,
    combine,
    scale,
    dot,
    cross,
    values,
    inverseLength,
    orientationJet,
    actionsFromEnergy,
    offset,
    mark: () => idx,
    reset: (n = 0) => {
      idx = n;
    },
  };
}
