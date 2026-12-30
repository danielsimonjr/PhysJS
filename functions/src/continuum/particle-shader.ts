/** Grid buckets are chained by 1-based particle indices. Check the full cell
 * coordinates after hashing so a collision cannot double-count a neighbor. */
function neighbors(body: string) {
  return /* wgsl */ `
  let center = cell(p.x.xyz);
  for (var z = -1i; z <= 1i; z++) {
    for (var y = -1i; y <= 1i; y++) {
      for (var x = -1i; x <= 1i; x++) {
        let targetCell = center + vec3i(x,y,z);
        var link = atomicLoad(&heads[bucket(targetCell)]);
        while (link != 0u) {
          let j = link - 1u;
          link = links[j];
          if (i == j) { continue; }
          let other = source[j];
          if (any(cell(other.x.xyz) != targetCell)) { continue; }
          let delta = p.x.xyz - other.x.xyz;
          let r = safeLength(delta);
          if (r < params.grid.x) {
            ${body}
          }
        }
      }
    }
  }`;
}

/** Each invocation updates one particle from immutable input. No floating-point atomics. */
export const particleShader = /* wgsl */ `
struct Parameters {
  gravityDt: vec4f,
  material: vec4f, // radius, mass, stiffness, viscosity or damping
  extra: vec4f, // rest density, wall restitution, friction, moment of inertia
  lower: vec4f, // w = 1 for a bounded model
  upper: vec4f,
  grid: vec4f, // support, Poly6 self, Spiky factor, viscosity factor
}
struct Particle { x: vec4f, v: vec4f, w: vec4f }
@group(0) @binding(0) var<uniform> params: Parameters;
@group(0) @binding(1) var<storage,read> source: array<Particle>;
@group(0) @binding(2) var<storage,read_write> destination: array<Particle>;
@group(0) @binding(3) var<storage,read_write> samples: array<vec2f>;
@group(0) @binding(4) var<storage,read_write> heads: array<atomic<u32>>;
@group(0) @binding(5) var<storage,read_write> links: array<u32>;

// Keep the squared components in range even for very large or very small
// separations. The ordinary path uses a single built-in vector length.
fn safeLength(v: vec3f) -> f32 {
  let a = abs(v);
  let scale = max(a.x, max(a.y,a.z));
  if (scale > 1e18 || (scale > 0.0 && scale < 1e-18)) {
    return scale * length(v / scale);
  }
  return length(v);
}
fn cell(x: vec3f) -> vec3i { return vec3i(floor(x / params.grid.x)); }
fn bucket(c: vec3i) -> u32 {
  let k = bitcast<vec3u>(c) * vec3u(73856093u, 19349663u, 83492791u);
  return 1u + ((k.x ^ k.y ^ k.z) % (arrayLength(&heads) - 1u));
}

// The status word at heads[0] persists across all requested substeps.
fn invalid(v: vec3f) -> bool {
  return any((bitcast<vec3u>(v) & vec3u(0x7f800000u)) == vec3u(0x7f800000u));
}
fn publish(i: u32, x: vec3f, v: vec3f, w: vec3f) {
  if (invalid(x) || invalid(v) || invalid(w) || any(abs(x / params.grid.x) > vec3f(1048576.0))) {
    atomicOr(&heads[0], 2u);
    destination[i] = source[i];
    return;
  }
  destination[i] = Particle(vec4f(x,0.0), vec4f(v,0.0), vec4f(w,0.0));
}

@compute @workgroup_size(64)
fn buildGrid(@builtin(global_invocation_id) index: vec3u) {
  let i = index.x;
  if (i >= arrayLength(&source)) { return; }
  if (i == 0u) { atomicAdd(&heads[0],4u); }
  links[i] = atomicExchange(&heads[bucket(cell(source[i].x.xyz))], i+1u);
}

@compute @workgroup_size(64)
fn sampleFluid(@builtin(global_invocation_id) index: vec3u) {
  let i = index.x;
  if (i >= arrayLength(&source)) { return; }
  let p = source[i];
  var rho = params.grid.y;
  ${neighbors(`
    let ratio = r / params.grid.x;
    let u = 1.0 - ratio * ratio;
    rho += params.grid.y * u*u*u;
  `)}
  let pressure = params.material.z * max(0.0, rho - params.extra.x);
  if (invalid(vec3f(rho,pressure,0.0)) || rho <= 0.0) { atomicOr(&heads[0], 2u); }
  samples[i] = vec2f(rho,pressure);
}

${fluidKernel(false)}
struct Load { force: vec3f, moment: vec3f }
fn reaction(p: Particle, other: Particle, normal: vec3f, depth: f32, pair: bool) -> Load {
  let count = select(1.0,2.0,pair);
  let arm = params.material.x - depth/count;
  let lever = -arm * normal;
  var relative = p.v.xyz + cross(p.w.xyz,lever);
  if (pair) { relative -= other.v.xyz + cross(other.w.xyz,-lever); }
  let speed = dot(normal,relative);
  let pressure = max(0.0, params.material.z * depth - params.material.w * speed);
  let slip = relative - speed * normal;
  let tangent = safeLength(slip);
  var drag = 0.0;
  if (tangent > 0.0) {
    let inverse = count * (1.0 / params.material.y + arm * (arm / params.extra.w));
    drag = min(params.extra.z * pressure / tangent, 1.0 / (params.gravityDt.w * inverse));
  }
  let f = pressure * normal - drag * slip;
  return Load(f, cross(lever,f));
}

@compute @workgroup_size(64)
fn advanceGranular(@builtin(global_invocation_id) index: vec3u) {
  let i = index.x;
  if (i >= arrayLength(&source)) { return; }
  let p = source[i];
  var f = vec3f(0.0);
  var torque = vec3f(0.0);
  ${neighbors(`
    if (r == 0.0) {
      atomicOr(&heads[0], 1u);
    } else {
      let load = reaction(p,other,delta/r,params.grid.x-r,true);
      f += load.force;
      torque += load.moment;
    }
  `)}
  if (params.lower.w != 0.0) {
    for (var d=0u; d<3u; d++) {
      var axis = vec3f(0.0);
      axis[d] = 1.0;
      let lo = params.lower[d] + params.material.x - p.x[d];
      let hi = p.x[d] + params.material.x - params.upper[d];
      if (lo > 0.0) {
        let load = reaction(p,p,axis,lo,false);
        f += load.force;
        torque += load.moment;
      }
      if (hi > 0.0) {
        let load = reaction(p,p,-axis,hi,false);
        f += load.force;
        torque += load.moment;
      }
    }
  }
  let dt = params.gravityDt.w;
  let v = p.v.xyz + dt * (params.gravityDt.xyz + f / params.material.y);
  let w = p.w.xyz + dt * torque / params.extra.w;
  publish(i, p.x.xyz + dt * v, v, w);
}
`;

function fluidKernel(coupled: boolean) {
  return /* wgsl */ `
@compute @workgroup_size(64)
fn ${coupled ? 'advanceBoundaryFluid' : 'advanceFluid'}(@builtin(global_invocation_id) index: vec3u) {
  let i = index.x;
  if (i >= arrayLength(&source)) { return; }
  let p = source[i];
  var acceleration = params.gravityDt.xyz;
  ${
    coupled
      ? `let rigid = p.x.w != 0.0;
  if (rigid) { acceleration = vec3f(0.0); }
  let velocity = select(p.v.xyz, ghost[i].xyz, rigid);`
      : 'let velocity = p.v.xyz;'
  }
  let a = samples[i];
  ${neighbors(`
    ${
      coupled
        ? `if (rigid && other.x.w != 0.0) { continue; }
    let neighborVelocity = select(other.v.xyz, ghost[j].xyz, other.x.w != 0.0);`
        : 'let neighborVelocity = other.v.xyz;'
    }
    let b = samples[j];
    let q = 1.0 - r / params.grid.x;
    if (r > 0.0) {
      // Divide the Spiky factor and pressure by density separately. Forming
      // p / rho² can overflow before the small kernel factor is applied.
      let term = (a.y / a.x) * (params.grid.z / a.x) + (b.y / b.x) * (params.grid.z / b.x);
      acceleration += term * q*q * (delta / r);
    }
    acceleration += (params.grid.w * q / a.x / b.x) * (neighborVelocity - velocity);
  `)}
  ${
    coupled
      ? `if (rigid) {
    // The raw marker acceleration is the per-mass force from fluid only.
    let force = acceleration * params.material.y;
    if (invalid(force)) { atomicOr(&heads[0],2u); }
    destination[i] = Particle(p.x, vec4f(velocity,0.0), vec4f(force,0.0));
    return;
  }`
      : ''
  }
  let dt = params.gravityDt.w;
  var v = p.v.xyz + dt * acceleration;
  var x = p.x.xyz + dt * v;
  if (params.lower.w != 0.0) {
    let clamped = clamp(x, params.lower.xyz, params.upper.xyz);
    v = select(v, -params.extra.y * v, x != clamped);
    x = clamped;
  }
  publish(i, x, v, vec3f(0.0));
}

`;
}

/** Boundary acceleration and a marker flag travel in Particle.w and Particle.x.w.
 * Only this pipeline needs the extra velocity buffer. */
export const boundaryShader = /* wgsl */ `
@group(0) @binding(6) var<storage,read_write> ghost: array<vec4f>;

@compute @workgroup_size(64)
fn extrapolateBoundary(@builtin(global_invocation_id) index: vec3u) {
  let i = index.x;
  if (i >= arrayLength(&source)) { return; }
  let p = source[i];
  if (p.x.w == 0.0) {
    ghost[i] = p.v;
    return;
  }
  var weight = 0.0;
  var velocity = vec3f(0.0);
  var pressure = 0.0;
  ${neighbors(`
    if (other.x.w != 0.0) { continue; }
    let ratio = r / params.grid.x;
    let u = 1.0 - ratio * ratio;
    let w = u*u*u;
    weight += w;
    velocity += w * other.v.xyz;
    let fluid = samples[j];
    let head = dot(params.gravityDt.xyz - p.w.xyz, delta);
    pressure += w * (fluid.y + fluid.x * head);
  `)}
  if (weight > 0.0) {
    velocity = 2.0 * p.v.xyz - velocity / weight;
    pressure /= weight;
  }
  let rho = params.extra.x + pressure / params.material.z;
  if (invalid(velocity) || invalid(vec3f(pressure,rho,0.0)) || rho <= 0.0) {
    atomicOr(&heads[0], 2u);
  }
  ghost[i] = vec4f(velocity,0.0);
  samples[i] = vec2f(rho,pressure);
}
${fluidKernel(true)}
`;
