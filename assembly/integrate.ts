// Scratch rows use 13 doubles each. No managed allocations or host imports.
/** Return the start address of the body buffer. */
export function start(): usize {
  return __heap_base;
}

// [v.xyz, force.xyz, inverseMass, gravityScale, damping, w.xyz, angularDamping]
/** Update packed velocities with gravity over one time step. */
export function velocity(count: i32, dt: f64, gx: f64, gy: f64, gz: f64): void {
  let p = __heap_base;
  for (let i = 0; i < count; i++, p += 104) {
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
      const w = f64x2.add(v128.load(p, 72), f64x2.splat(0));
      v128.store(p, f64x2.mul(w, f64x2.splat(a)), 72);
    } else {
      store<f64>(p, (load<f64>(p) + (gx * scale + load<f64>(p, 24) * im) * dt) * f);
      store<f64>(p, (load<f64>(p, 8) + (gy * scale + load<f64>(p, 32) * im) * dt) * f, 8);
    }
    store<f64>(p, (load<f64>(p, 16) + (gz * scale + load<f64>(p, 40) * im) * dt) * f, 16);
    for (let k: usize = ASC_FEATURE_SIMD ? 88 : 72; k < 96; k += 8) {
      store<f64>(p + k, (load<f64>(p + k) + 0.0) * a);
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
