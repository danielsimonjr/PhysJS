// Integration rows use up to 16 doubles each. No managed allocations or host imports.
/** Return the start address of the body buffer. */
export function start(): usize {
  return __heap_base;
}

// [v.xyz, force.xyz, inverseMass, gravityScale, damping, w.xyz, angularDamping, angularAcceleration.xyz]
/** Update packed velocities with gravity over one time step. */
export function velocity(count: i32, dt: f64, gx: f64, gy: f64, gz: f64): void {
  let p = __heap_base;
  for (let i = 0; i < count; i++, p += 128) {
    const im = load<f64>(p, 48);
    const scale = load<f64>(p, 56);
    const f = 1.0 / (1.0 + dt * load<f64>(p, 64));
    const a = 1.0 / (1.0 + dt * load<f64>(p, 96));
    if (ASC_FEATURE_SIMD) {
      // X and Y are contiguous in both spatial and planar worlds. Keep the
      // same operation order as scalar WASM, without relaxed multiply-add.
      const g = f64x2.replace_lane(f64x2.splat(gx), 1, gy);
      const acceleration = f64x2.add(
        f64x2.mul(g, f64x2.splat(scale)),
        f64x2.mul(v128.load(p, 24), f64x2.splat(im))
      );
      const v = f64x2.add(v128.load(p), f64x2.mul(acceleration, f64x2.splat(dt)));
      v128.store(p, f64x2.mul(v, f64x2.splat(f)));
      const w = f64x2.add(v128.load(p, 72), f64x2.mul(v128.load(p, 104), f64x2.splat(dt)));
      v128.store(p, f64x2.mul(w, f64x2.splat(a)), 72);
    } else {
      store<f64>(p, (load<f64>(p) + (gx * scale + load<f64>(p, 24) * im) * dt) * f);
      store<f64>(p, (load<f64>(p, 8) + (gy * scale + load<f64>(p, 32) * im) * dt) * f, 8);
    }
    store<f64>(p, (load<f64>(p, 16) + (gz * scale + load<f64>(p, 40) * im) * dt) * f, 16);
    for (let k: usize = ASC_FEATURE_SIMD ? 88 : 72; k < 96; k += 8) {
      store<f64>(p + k, (load<f64>(p + k) + load<f64>(p + k, 32) * dt) * a);
    }
  }
}

// [x.xyz, v.xyz] packed at a shorter stride after the solver.
/** Advance packed positions from the current velocities. */
export function position(count: i32, dt: f64): void {
  let p = __heap_base;
  for (let i = 0; i < count; i++, p += 48) {
    if (ASC_FEATURE_SIMD) {
      const delta = f64x2.mul(v128.load(p, 24), f64x2.splat(dt));
      v128.store(p, f64x2.add(v128.load(p), delta));
    }
    for (let k: usize = ASC_FEATURE_SIMD ? 16 : 0; k < 24; k += 8) {
      store<f64>(p + k, load<f64>(p + k) + load<f64>(p + k, 24) * dt);
    }
  }
}

// Two independent projected Gauss-Seidel rows, interleaved by field.
// [target, impulse, mass, softness, lower, upper, Jv.xyz, Ja.xyz, Jb.xyz,
//  va.xyz, vb.xyz, wa.xyz, wb.xyz]. The new impulse replaces column 1.
// The two lanes are separate constraints. Preserve the three scalar sums
// and the order of the terms in rowSpeed, including its final addition.
export function projectPair(): void {
  const p = __heap_base;
  if (ASC_FEATURE_SIMD) {
    const zero = f64x2.splat(0.0);
    let linear = zero,
      a = zero,
      b = zero;
    for (let k: usize = 0; k < 48; k += 16) {
      const q = p + k;
      const dv = f64x2.sub(v128.load(q, 288), v128.load(q, 240));
      linear = f64x2.add(linear, f64x2.mul(v128.load(q, 96), dv));
      a = f64x2.add(a, f64x2.mul(v128.load(q, 144), v128.load(q, 336)));
      b = f64x2.add(b, f64x2.mul(v128.load(q, 192), v128.load(q, 384)));
    }
    const speed = f64x2.add(f64x2.sub(f64x2.add(linear, b), a), zero);
    const previous = v128.load(p, 16);
    const residual = f64x2.sub(
      f64x2.sub(v128.load(p), speed),
      f64x2.mul(v128.load(p, 48), previous)
    );
    const next = f64x2.add(previous, f64x2.mul(v128.load(p, 32), residual));
    v128.store(p, f64x2.min(v128.load(p, 80), f64x2.max(v128.load(p, 64), next)), 16);
  } else {
    for (let r = p; r < p + 16; r += 8) {
      let linear = 0.0,
        a = 0.0,
        b = 0.0;
      for (let k: usize = 0; k < 48; k += 16) {
        const q = r + k;
        linear += load<f64>(q, 96) * (load<f64>(q, 288) - load<f64>(q, 240));
        a += load<f64>(q, 144) * load<f64>(q, 336);
        b += load<f64>(q, 192) * load<f64>(q, 384);
      }
      const speed = linear + b - a + 0.0;
      const previous = load<f64>(r, 16);
      const residual = load<f64>(r) - speed - load<f64>(r, 48) * previous;
      const next = previous + load<f64>(r, 32) * residual;
      store<f64>(r, min(load<f64>(r, 80), max(load<f64>(r, 64), next)), 16);
    }
  }
}
