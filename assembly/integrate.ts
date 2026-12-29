// Scratch rows use 13 doubles each. No managed allocations or host imports.
export function start(): usize {
  return __heap_base;
}

// [v.xyz, force.xyz, inverseMass, gravityScale, damping, w.xyz, angularDamping]
export function velocity(count: i32, dt: f64, gx: f64, gy: f64, gz: f64): void {
  let p = __heap_base;
  for (let i = 0; i < count; i++, p += 104) {
    const im = load<f64>(p, 48);
    const scale = load<f64>(p, 56);
    const f = 1.0 / (1.0 + dt * load<f64>(p, 64));
    const a = 1.0 / (1.0 + dt * load<f64>(p, 96));
    store<f64>(p, (load<f64>(p) + (gx * scale + load<f64>(p, 24) * im) * dt) * f);
    store<f64>(p, (load<f64>(p, 8) + (gy * scale + load<f64>(p, 32) * im) * dt) * f, 8);
    store<f64>(p, (load<f64>(p, 16) + (gz * scale + load<f64>(p, 40) * im) * dt) * f, 16);
    for (let k: usize = 72; k < 96; k += 8) {
      store<f64>(p + k, (load<f64>(p + k) + 0.0) * a);
    }
  }
}

// [x.xyz, v.xyz] packed at a shorter stride after the solver.
export function position(count: i32, dt: f64): void {
  let p = __heap_base;
  for (let i = 0; i < count; i++, p += 48) {
    for (let k: usize = 0; k < 24; k += 8) {
      store<f64>(p + k, load<f64>(p + k) + load<f64>(p + k, 24) * dt);
    }
  }
}
