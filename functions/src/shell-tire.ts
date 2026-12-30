/** Pressurized Reissner tire with two moving bead rings and nodal terrain contact. */
import {
  quaternionMultiply,
  quaternionNormalize,
  quaternionRotate,
} from '@danielsimonjr/mathts-functions';
import type { BodyHandle, ColliderHandle, World } from '@danielsimonjr/physjs-core';
import {
  bodyPose,
  colliderPose,
  directionToLocal,
  directionToWorld,
  pointToLocal,
  pointToWorld,
} from './collision/pose';
import { projectPointAndGetFeature, type QueryFilter } from './collision/queries';
import { add, cross, dot, length, neg, scale, sub } from './collision/vector';
import { rotaryMomentum } from './continuum/spatial-inertia';
import { fields, scalar, vector } from './continuum/common';
import {
  createSparseSpatialShell,
  stepSparseSpatialShell,
  type SparseSpatialShell,
  type SpatialShellElement,
} from './continuum/spatial-shell';
import type { SparseSpatialSolverOptions } from './continuum/spatial-linear';
import { velocityAtPoint } from './dynamics/actions';
import { PendingLoads } from './dynamics/pending-loads';
import { advanceOrientation, rotationVector } from './multibody/spherical';
import { getAngularVelocity, getBodyType, getLinearVelocity, isBodyEnabled } from './world/bodies';
import { readValue } from './world/validate';
import { interfaceIteration } from './shell-interface';
import { step } from './world/step';
import { restore, snapshot } from './world/snapshot';

/** Isotropic toroidal shell in the rim frame. Local +X is the axle. */
export interface ShellTireOptions {
  /** Radius of both beads in m. */
  readonly rimRadius: number;
  /** Section radius in m. Width is twice this value. */
  readonly height: number;
  /** Circumferential panels and panels from bead to bead. */
  readonly segments: number;
  readonly widthSegments: number;
  /** Shell thickness (m), Young's modulus (Pa), Poisson ratio and density (kg/m³). */
  readonly thickness: number;
  readonly young: number;
  readonly poisson: number;
  readonly density: number;
  /** Constant gauge pressure in Pa. Default zero. */
  readonly pressure?: number;
  /** Share panel pressure equally between corners or use consistent shape weights (default). */
  readonly pressureDistribution?: 'consistent' | 'equal';
  /** Optional discrete pads or area-integrated tread. */
  readonly contact?: {
    /** Pad coefficients per free node (default) or per m² of the curved reference surface. */
    readonly distribution?: 'node' | 'area';
    /** Midpoint samples per panel across the width for area integration. Defaults to one. */
    readonly widthSamples?: number;
    /** Circumferential contact samples per panel. Defaults to one. */
    readonly samples?: number;
    /** Pad radius in m. Defaults to half the shell thickness. */
    readonly radius?: number;
    /** Normal stiffness in N/m and damping in N s/m per node, or N/m³ and N s/m³ for area integration. */
    readonly stiffness: number;
    readonly damping: number;
    /** Cap on terrain friction coefficient, and friction transition speed in m/s. */
    readonly friction: number;
    readonly slipSpeed: number;
  };
}

/** World positions (xyz), material rotations (wxyz) and speeds (xyz, angular xyz), in node order. */
export interface ShellTireState {
  readonly time: number;
  readonly positions: readonly number[];
  readonly rotations: readonly number[];
  readonly velocities: readonly number[];
}

export interface ShellTire {
  readonly rim: BodyHandle;
  readonly options: ShellTireOptions;
  /** Reference mesh in rim coordinates. Keep its geometry and material data unchanged. */
  readonly reference: SparseSpatialShell;
  /** Carcass mass in kg, additional to the rim. */
  readonly mass: number;
  /** Current configuration. Use setShellTireState for validated replacement. */
  state: ShellTireState;
}

export interface ShellTireInput {
  /** Override the configured pressure for this step in Pa. */
  readonly pressure?: number;
  /** Additional external forces in N and couples in N m, world coordinates. */
  readonly loads?: readonly {
    readonly node: number;
    readonly force: readonly number[];
    readonly torque?: readonly number[];
  }[];
  /** Restrict surface queries to these body handles. Rim and sensors are always excluded. */
  readonly terrain?: readonly BodyHandle[];
  readonly solver?: SparseSpatialSolverOptions;
}

export interface ShellTireContact {
  /** First node of the sampled arc and interpolation fraction towards nextNode. */
  readonly node: number;
  readonly nextNode: number;
  readonly fraction: number;
  /** Area integration also uses node+1 and nextNode+1 across the panel. */
  readonly widthFraction?: number;
  /** Undeformed tread area in m² represented by this sample, for area integration. */
  readonly area?: number;
  readonly body: BodyHandle;
  readonly collider: ColliderHandle;
  readonly point: readonly number[];
  readonly normal: readonly number[];
  /** Positive penetration in m and force on the tire in N. */
  readonly depth: number;
  readonly normalForce: number;
  readonly force: readonly number[];
  /** Relative tire surface velocity in the tangent plane, m/s. */
  readonly slip: readonly number[];
  /** Nonnegative frictional power loss in W. */
  readonly slipPower: number;
}

function checked(input: ShellTireOptions) {
  fields('shell tire', input, [
    'rimRadius',
    'height',
    'segments',
    'widthSegments',
    'thickness',
    'young',
    'poisson',
    'density',
    'pressure',
    'pressureDistribution',
    'contact',
  ]);
  const { segments, widthSegments, poisson, contact: c } = input;
  if (
    !Number.isSafeInteger(segments) ||
    segments < 4 ||
    !Number.isSafeInteger(widthSegments) ||
    widthSegments < 2
  )
    throw new RangeError('expected at least 4 circumferential and 2 transverse shell panels');
  scalar('Poisson ratio', poisson, 'finite');
  if (!(poisson > -1 && poisson < 0.5)) throw new RangeError('invalid isotropic Poisson ratio');
  const thickness = scalar('thickness', input.thickness),
    height = scalar('height', input.height),
    rimRadius = scalar('rim radius', input.rimRadius);
  if (thickness >= 2 * Math.min(height, rimRadius))
    throw new RangeError('shell thickness exceeds tire section');
  if (c !== undefined)
    fields('shell tire contact', c, [
      'radius',
      'stiffness',
      'damping',
      'friction',
      'slipSpeed',
      'samples',
      'widthSamples',
      'distribution',
    ]);
  const pressureDistribution =
    input.pressureDistribution === undefined ? 'consistent' : input.pressureDistribution;
  if (pressureDistribution !== 'consistent' && pressureDistribution !== 'equal')
    throw new RangeError('Invalid tire pressure distribution');
  const area = c?.distribution === 'area';
  if (c?.distribution !== undefined && !area && c.distribution !== 'node')
    throw new RangeError('invalid tire contact distribution');
  if (
    c?.widthSamples !== undefined &&
    (!area || !Number.isSafeInteger(c.widthSamples) || c.widthSamples < 1)
  )
    throw new RangeError('widthSamples requires area integration and a positive count');
  const samples = c?.samples === undefined ? 1 : c.samples;
  if (!Number.isSafeInteger(samples) || samples < 1)
    throw new RangeError('expected a positive contact sample count');
  return Object.freeze({
    rimRadius,
    height,
    segments,
    widthSegments,
    thickness,
    poisson,
    young: scalar('Young modulus', input.young),
    density: scalar('density', input.density),
    pressureDistribution,
    pressure: scalar('pressure', input.pressure === undefined ? 0 : input.pressure, 'nonNegative'),
    ...(c !== undefined && {
      contact: Object.freeze({
        samples,
        ...(area && { distribution: 'area' as const, widthSamples: c.widthSamples ?? 1 }),
        radius: scalar('pad radius', c.radius === undefined ? thickness / 2 : c.radius),
        stiffness: scalar('pad stiffness', c.stiffness),
        damping: scalar('pad damping', c.damping, 'nonNegative'),
        friction: scalar('pad friction', c.friction, 'nonNegative'),
        slipSpeed: scalar('slip speed', c.slipSpeed),
      }),
    }),
  });
}

const bead = (i: number, m: number) => i % (m + 1) === 0 || i % (m + 1) === m;
function mesh(o: ReturnType<typeof checked>) {
  const { segments: n, widthSegments: m, young: E, poisson: nu, density, thickness } = o;
  // The laminate solver applies the usual 5/6 shear correction. Convert
  // the unit transverse shear factor of the isotropic tire section.
  const G = E / (2 * (1 + nu));
  const layer = {
    density,
    thickness,
    young1: E,
    young2: E,
    poisson12: nu,
    shear12: G,
    shear13: 1.2 * G,
    shear23: 1.2 * G,
  };
  const nodes = Array.from({ length: n * (m + 1) }, (_, i) => {
    const angle = (2 * Math.PI * Math.floor(i / (m + 1))) / n;
    const meridian = Math.PI * ((i % (m + 1)) / m - 0.5);
    const r = o.rimRadius + o.height * Math.cos(meridian);
    return {
      position: [o.height * Math.sin(meridian), r * Math.sin(angle), r * Math.cos(angle)],
      fixed: Array<boolean>(6).fill(bead(i, m)),
    };
  });
  const elements = Array.from({ length: n * m }, (_, i): SpatialShellElement => {
    const a = i + Math.floor(i / m),
      b = (a + m + 1) % nodes.length;
    return {
      nodes: [b, a, a + 1, b + 1],
      formulation: 'reissner',
      layers: [layer],
      torqueFactor: 0.01,
      shearInterpolation: 'material',
      inertia: 'panel',
      pressure: o.pressure,
      pressureDistribution: o.pressureDistribution,
    };
  });
  return createSparseSpatialShell({ nodes, elements, gravity: [0, 0, 0] });
}

function tuple(a: ArrayLike<number>, offset: number, size = 3) {
  return Array.from({ length: size }, (_, k) => a[offset + k]!);
}

/** Build a tire initially moving with its rim. The body supplies the bearing and drive. */
export function createShellTire(world: World, rim: BodyHandle, input: ShellTireOptions): ShellTire {
  if (world.dims !== 3) throw new RangeError('shell tire requires 3D');
  const pose = bodyPose(world, rim),
    spin = getAngularVelocity(world, rim);
  const options = checked(input),
    reference = mesh(options);
  const positions: number[] = [],
    rotations: number[] = [],
    velocities: number[] = [];
  let mass = 0;
  for (let i = 0; i < reference.rest.length / 3; i++) {
    const p = pointToWorld(pose, tuple(reference.rest, 3 * i));
    positions.push(...p);
    rotations.push(...pose.rotation);
    velocities.push(...velocityAtPoint(world, rim, p), ...spin);
    mass += reference.mass[6 * i]!;
  }
  return { rim, options, reference, mass, state: { time: 0, positions, rotations, velocities } };
}

function copyState(t: ShellTire, state: ShellTireState) {
  fields('shell tire state', state, ['time', 'positions', 'rotations', 'velocities']);
  const count = t.reference.rest.length / 3;
  const read = (name: string, data: readonly number[], width: number) =>
    readValue(name, data, { components: width * count, rule: 'finite' });
  const rotations = read('rotations', state.rotations, 4);
  for (let i = 0; i < count; i++)
    if (Math.abs(Math.hypot(...tuple(rotations, 4 * i, 4)) - 1) > 1e-10)
      throw new RangeError('expected unit shell tire quaternions');
  return {
    time: scalar('shell tire time', state.time, 'nonNegative'),
    positions: read('positions', state.positions, 3),
    velocities: read('velocities', state.velocities, 6),
    rotations,
  };
}

/** Detached numeric checkpoint. Save the world separately or use snapshotScenario. */
export function getShellTireState(tire: ShellTire): ShellTireState {
  return copyState(tire, tire.state);
}

/** Restore all nodal positions, orientations and velocities atomically. */
export function setShellTireState(tire: ShellTire, state: ShellTireState) {
  tire.state = copyState(tire, state);
}

function motion(world: World, body: BodyHandle, dt: number) {
  const pose = bodyPose(world, body);
  const target = world.targets?.get(body);
  if (!target)
    return { pose, linear: getLinearVelocity(world, body), spin: getAngularVelocity(world, body) };
  return {
    pose,
    linear: scale(sub(target.position, pose.position), 1 / dt),
    spin: scale(rotationVector(quaternionMultiply(target.rotation, [...pose.inverse])), 1 / dt),
  };
}

// Preserve the circular reference profile between coarse crown nodes. Add
// the local arc height above the chord to each endpoint, then interpolate
// their deformed positions and velocities using the same material offsets.
function arc(tire: ShellTire, state: ShellTireState, node: number, next: number, t: number) {
  if (!t) return [{ index: node, weight: 1, offset: [0, 0, 0] }];
  const a = tuple(tire.reference.rest, 3 * node),
    b = tuple(tire.reference.rest, 3 * next);
  const angle = (2 * Math.PI * t) / tire.options.segments;
  const sin = Math.sin(angle),
    cos = Math.cos(angle);
  const center = [a[0]!, cos * a[1]! + sin * a[2]!, cos * a[2]! - sin * a[1]!];
  const height = sub(center, add(scale(a, 1 - t), scale(b, t)));
  const part = (index: number, weight: number) => ({
    index,
    weight,
    offset: quaternionRotate(tuple(state.rotations, 4 * index, 4), height),
  });
  return [part(node, 1 - t), part(next, t)];
}

type Sample = Pick<ShellTireContact, 'node' | 'nextNode' | 'fraction' | 'widthFraction' | 'area'>;

// Bilinear nodal motion plus the rotated difference between the smooth
// torus and the flat reference panel. Midpoints use the exact curved
// area of their parameter interval, independent of mesh aspect ratio.
function* patches(tire: ShellTire, state: ShellTireState, node: number) {
  const { segments: n, widthSegments: m, height: h, rimRadius: R, contact: c } = tire.options;
  if (!c) return;
  const nextNode = (node + m + 1) % (n * (m + 1));
  const nu = c.samples ?? 1;
  if (c.distribution !== 'area') {
    if (!bead(node, m))
      for (let k = 0; k < nu; k++) {
        const fraction = k / nu;
        yield {
          sample: { node, nextNode, fraction },
          parts: arc(tire, state, node, nextNode, fraction),
        };
      }
    return;
  }
  const i = Math.floor(node / (m + 1)),
    j = node % (m + 1);
  if (j === m) return;
  const nv = c.widthSamples ?? 1;
  const dtheta = (2 * Math.PI) / (n * nu),
    dphi = Math.PI / (m * nv);
  const ids = [node, nextNode, node + 1, nextNode + 1];
  const rest = ids.map((a) => tuple(tire.reference.rest, 3 * a));
  const rotations = ids.map((a) => tuple(state.rotations, 4 * a, 4));
  for (let k = 0; k < nu; k++)
    for (let l = 0; l < nv; l++) {
      const u = (k + 0.5) / nu,
        v = (l + 0.5) / nv;
      const theta = (2 * Math.PI * (i + u)) / n,
        phi0 = Math.PI * ((j + l / nv) / m - 0.5),
        phi = phi0 + 0.5 * dphi;
      const r = R + h * Math.cos(phi);
      const weights = [(1 - u) * (1 - v), u * (1 - v), (1 - u) * v, u * v];
      const offset = [h * Math.sin(phi), r * Math.sin(theta), r * Math.cos(theta)].map(
        (x, a) => x - weights.reduce((t, w, b) => t + w * rest[b]![a]!, 0)
      );
      const parts = ids.map((index, a) => ({
        index,
        weight: weights[a]!,
        offset: quaternionRotate(rotations[a]!, offset),
      }));
      const area = h * dtheta * (R * dphi + h * (Math.sin(phi0 + dphi) - Math.sin(phi0)));
      yield { sample: { node, nextNode, fraction: u, widthFraction: v, area }, parts };
    }
}

function pad(
  world: World,
  sample: Sample,
  p: number[],
  v: number[],
  omega: number[],
  dt: number,
  c: NonNullable<ShellTireOptions['contact']>,
  filter: QueryFilter
): ShellTireContact | undefined {
  const hit = projectPointAndGetFeature(world, p, filter);
  if (!hit || hit.signedDistance >= c.radius!) return;
  const { point, normal, collider, body } = hit;
  const depth = c.radius! - hit.signedDistance;
  const road = motion(world, body, dt);
  const speed = add(road.linear, cross(road.spin, sub(point, road.pose.position)));
  const relative = sub(add(v, cross(omega, sub(point, p))), speed);
  const stress = Math.max(0, c.stiffness * depth - c.damping * dot(relative, normal));
  const normalForce = sample.area === undefined ? stress / (c.samples ?? 1) : stress * sample.area;
  if (!normalForce) return;
  const surface = world.colliders.byHandle.get(collider)!;
  const local = surface.surfaceVelocity;
  const belt = local ? directionToWorld(colliderPose(world, surface), local) : [0, 0, 0];
  const diff = sub(relative, belt);
  const slip = sub(diff, scale(normal, dot(diff, normal)));
  const rate = length(slip);
  const magnitude =
    Math.min(c.friction, surface.friction) * normalForce * Math.tanh(rate / c.slipSpeed);
  const force = sub(scale(normal, normalForce), scale(slip, rate ? magnitude / rate : 0));
  return {
    ...sample,
    body,
    collider,
    point,
    normal,
    depth,
    normalForce,
    force,
    slip,
    slipPower: magnitude * rate,
  };
}

function prepareTire(world: World, tire: ShellTire, dt: number, input: ShellTireInput) {
  scalar('dt', dt);
  fields('shell tire input', input, ['pressure', 'loads', 'terrain', 'solver']);
  const { rim, options: o, reference: base } = tire;
  if (world.dims !== 3 || !isBodyEnabled(world, rim))
    throw new RangeError('expected an enabled 3D rim');
  const entering = motion(world, rim, dt);
  const { pose } = entering;
  const state = copyState(tire, tire.state);
  const n = base.rest.length / 3;
  const pressure = scalar(
    'pressure',
    input.pressure === undefined ? o.pressure : input.pressure,
    'nonNegative'
  );
  if (input.terrain !== undefined && !Array.isArray(input.terrain))
    throw new TypeError('terrain must be an array');
  const terrain = input.terrain && new Set(input.terrain);
  if (terrain) for (const b of terrain) getBodyType(world, b);
  const filter: QueryFilter = {
    excludeBody: rim,
    excludeSensors: true,
    ...(terrain && { predicate: (_, c) => terrain.has(c.body) }),
  };
  // Solve in an inertial frame frozen at the entering rim pose. Translational
  // and angular velocities are absolute, only their component axes change.
  const local = (v: readonly number[]) => directionToLocal(pose, v);
  const global = (v: readonly number[]) => directionToWorld(pose, v);
  const loads = base.load.slice();
  const contacts: ShellTireContact[] = [];
  let force = [0, 0, 0],
    torque = [0, 0, 0];
  // Sum external impulses and subtract the change of shell momentum.
  // Constant internal gas pressure closes through the rim, so it supplies
  // no external wrench to the assembly.
  function wrench(p: number[], f: readonly number[], m: readonly number[]) {
    force = add(force, f);
    torque = add(torque, add(cross(sub(p, pose.position), f), m));
  }
  function load(i: number, f: readonly number[], m: readonly number[]) {
    const p = tuple(state.positions, 3 * i);
    wrench(p, f, m);
    loads.set(add(tuple(loads, 6 * i), local(f)), 6 * i);
    loads.set(add(tuple(loads, 6 * i + 3), local(m)), 6 * i + 3);
  }
  if (input.loads !== undefined) {
    if (!Array.isArray(input.loads)) throw new TypeError('expected tire loads');
    for (const row of input.loads) {
      fields('tire node load', row, ['node', 'force', 'torque']);
      if (!Number.isInteger(row.node) || row.node < 0 || row.node >= n)
        throw new RangeError('invalid tire node');
      load(
        row.node,
        vector('node force', row.force),
        row.torque === undefined ? [0, 0, 0] : vector('node torque', row.torque)
      );
    }
  }
  for (let i = 0; i < n; i++) {
    load(i, scale(Array.from(world.gravity), base.mass[6 * i]!), [0, 0, 0]);
    if (o.contact)
      for (const { sample, parts } of patches(tire, state, i)) {
        let center = [0, 0, 0],
          speed = [0, 0, 0],
          angular = [0, 0, 0];
        for (const { index, weight, offset } of parts) {
          const w = tuple(state.velocities, 6 * index + 3);
          center = add(center, scale(add(tuple(state.positions, 3 * index), offset), weight));
          speed = add(
            speed,
            scale(add(tuple(state.velocities, 6 * index), cross(w, offset)), weight)
          );
          angular = add(angular, scale(w, weight));
        }
        const hit = pad(world, sample, center, speed, angular, dt, o.contact, filter);
        if (!hit) continue;
        contacts.push(hit);
        // Adjoint of the velocity interpolation above. This preserves the
        // applied wrench and power even when the endpoints rotate differently.
        for (const { index, weight, offset } of parts) {
          const f = scale(hit.force, weight);
          load(index, f, cross(add(offset, sub(hit.point, center)), f));
        }
      }
  }
  // Tread forces are explicit. Sample them once per step even if the
  // coupled rigid solve retries the same configuration several times.
  const enteringForce = force,
    enteringTorque = torque;
  const initial = state;
  return (trial: World, prediction?: { linear: number[]; spin: number[] }) => {
    const { linear, spin } = prediction ?? entering;
    if (length(spin) * dt >= Math.PI) throw new RangeError('reduce shell tire angular step');
    force = enteringForce;
    torque = enteringTorque;
    const state = copyState(tire, initial);
    const shift = scale(local(linear), dt),
      turn = scale(local(spin), dt);
    const end = advanceOrientation([1, 0, 0, 0], turn, 1);
    const work: SparseSpatialShell = {
      ...base,
      time: state.time,
      displacement: base.displacement.slice(),
      rotation: base.rotation.slice(),
      velocity: base.velocity.slice(),
      reaction: base.reaction.slice(),
      pressure: base.pressure.slice().fill(pressure),
      previousPressure: base.previousPressure.slice(),
      load: loads.slice(),
      previousLoad: base.previousLoad.slice(),
      previousTorque: base.previousTorque.slice(),
      prescribed: base.prescribed.slice(),
      previousTarget: base.previousTarget.slice(),
    };
    const pending = new PendingLoads(trial);
    for (let i = 0; i < n; i++) {
      const p = tuple(state.positions, 3 * i),
        v = tuple(state.velocities, 6 * i),
        omega = tuple(state.velocities, 6 * i + 3);
      const r = tuple(base.rest, 3 * i);
      work.displacement.set(sub(pointToLocal(pose, p), r), 3 * i);
      work.rotation.set(
        quaternionMultiply([...pose.inverse], tuple(state.rotations, 4 * i, 4)),
        4 * i
      );
      work.velocity.set([...local(v), ...local(omega)], 6 * i);
      if (bead(i, o.widthSegments)) {
        work.prescribed.set([...add(shift, sub(quaternionRotate(end, r), r)), ...turn], 6 * i);
      }
    }
    for (const hit of contacts)
      if (getBodyType(trial, hit.body) === 'dynamic')
        pending.atPoint(hit.body, neg(hit.force), hit.point);
    const report = stepSparseSpatialShell(work, dt, { absoluteTolerance: 1e-6, ...input.solver });
    let kinetic = 0;
    for (let i = 0; i < n; i++) {
      const p = tuple(state.positions, 3 * i),
        v = tuple(state.velocities, 6 * i),
        omega = tuple(state.velocities, 6 * i + 3);
      const x = pointToWorld(pose, add(tuple(base.rest, 3 * i), tuple(work.displacement, 3 * i)));
      const u = global(tuple(work.velocity, 6 * i)),
        w = global(tuple(work.velocity, 6 * i + 3));
      const m = base.mass[6 * i]!;
      const orientation = quaternionNormalize(
        quaternionMultiply([...pose.rotation], tuple(work.rotation, 4 * i, 4))
      );
      const oldSpin = rotaryMomentum(base, i, tuple(state.rotations, 4 * i, 4), omega);
      const newSpin = rotaryMomentum(base, i, orientation, w);
      wrench(
        p,
        scale(sub(v, u), m / dt),
        add(scale(sub(oldSpin, newSpin), 1 / dt), scale(cross(sub(p, x), u), m / dt))
      );
      kinetic += 0.5 * (m * dot(u, u) + dot(w, newSpin));
      state.positions.splice(3 * i, 3, ...x);
      state.rotations.splice(4 * i, 4, ...orientation);
      state.velocities.splice(6 * i, 6, ...u, ...w);
    }
    state.time = work.time;
    if (![...force, ...torque, kinetic].every(Number.isFinite))
      throw new RangeError('shell tire overflow');
    if (getBodyType(trial, rim) === 'dynamic') pending.add(rim, force, torque);
    pending.commit();
    return {
      state,
      report: {
        force,
        torque,
        contacts,
        kinetic,
        iterations: report.iterations,
        residual: report.residual,
      },
    };
  };
}

/** Advance the carcass and queue its reactions before one world step of the same duration. */
export function applyShellTire(
  world: World,
  tire: ShellTire,
  dt: number,
  input: ShellTireInput = {}
) {
  const { state, report } = prepareTire(world, tire, dt, input)(world);
  tire.state = state;
  return report;
}

/** One dynamic spindle and its shell. Positive torque acts about the rim's local +X. */
export interface ShellSpindle {
  readonly tire: ShellTire;
  readonly input?: ShellTireInput;
  /** Applied torque in N m. Positive about rim +X. Defaults to zero. */
  readonly driveTorque?: number;
  /** Optional body taking the opposite drive torque. Omission denotes an external drive. */
  readonly stator?: BodyHandle;
}

/** End-pose coupling controls. The shell and rigid solver keep their own tolerances. */
export interface ShellSpindleOptions {
  /** Maximum end-pose discrepancy in metres, including bead motion due to spin. */
  readonly tolerance?: number;
  /** Number of trial rigid and shell steps before failing atomically. Default 16. */
  readonly maxIterations?: number;
  /** Synchronous rigid advance, e.g. createWasmStepper(). Runs on private trial worlds. */
  readonly advance?: typeof step;
}

/** Advance all mounted shells and the rigid world by one coupled interval.
 * Tread loads use the entering geometry and velocities. The end pose of each
 * spindle includes the response of the shell, road, drive, joints and contacts.
 * A failed trial or coupling iteration leaves the world and tires untouched.
 */
export function stepShellTires(
  world: World,
  dt: number,
  batch: readonly ShellSpindle[],
  options: ShellSpindleOptions = {}
) {
  scalar('dt', dt);
  fields('spindle options', options, ['tolerance', 'maxIterations', 'advance']);
  const { tolerance = 1e-9, maxIterations = 16, advance = step } = options;
  scalar('spindle tolerance', tolerance);
  if (!Number.isSafeInteger(maxIterations) || maxIterations < 1)
    throw new RangeError('invalid spindle iteration count');
  if (typeof advance !== 'function') throw new TypeError('expected synchronous rigid step');
  if (!Array.isArray(batch) || !batch.length)
    throw new RangeError('expected a nonempty spindle batch');
  const seen = new Set<ShellTire>();
  const initial: number[] = [];
  const data = batch.map((entry: ShellSpindle) => {
    fields('spindle', entry, ['tire', 'input', 'driveTorque', 'stator']);
    const { tire, input = {}, driveTorque = 0, stator } = entry;
    if (seen.has(tire)) throw new RangeError('duplicate tire in spindle step');
    seen.add(tire);
    const { rim, options: o } = tire;
    if (getBodyType(world, rim) !== 'dynamic' || !isBodyEnabled(world, rim))
      throw new RangeError('expected enabled dynamic spindle');
    if (stator !== undefined && (stator === rim || !isBodyEnabled(world, stator)))
      throw new RangeError('expected a distinct enabled stator');
    const pose = bodyPose(world, rim);
    const axis = directionToWorld(pose, [1, 0, 0]);
    const torque = scale(axis, scalar('drive torque', driveTorque, 'finite'));
    // The furthest bead is one section radius from the wheel mid-plane.
    const radius = Math.hypot(o.rimRadius, o.height);
    initial.push(
      ...scale(getLinearVelocity(world, rim), dt),
      ...scale(getAngularVelocity(world, rim), dt * radius)
    );
    const solve = prepareTire(world, tire, dt, input);
    return { tire, rim, stator, pose, axis, radius, torque, driveTorque, solve };
  });
  const iteration = interfaceIteration(initial);
  for (let count = 1; count <= maxIterations; count++) {
    const trial = structuredClone(world);
    const pending = new PendingLoads(trial);
    const guess = iteration.motion;
    for (const { rim, stator, driveTorque, torque } of data) {
      if (driveTorque) {
        pending.add(rim, [0, 0, 0], torque);
        if (stator !== undefined && getBodyType(trial, stator) === 'dynamic')
          pending.add(stator, [0, 0, 0], neg(torque));
      }
    }
    pending.commit();
    const results = data.map(({ radius, solve }, i) => {
      return solve(trial, {
        linear: scale(tuple(guess, 6 * i), 1 / dt),
        spin: scale(tuple(guess, 6 * i + 3), 1 / (radius * dt)),
      });
    });
    advance(trial, dt);
    if (trial.steps !== world.steps + 1 || trial.time !== world.time + dt)
      throw new RangeError('expected one synchronous rigid step');
    let residual = 0;
    const errors: number[] = [];
    const reports = data.map(({ rim, pose, radius, driveTorque, stator, axis }, i) => {
      const end = bodyPose(trial, rim);
      const turn = rotationVector(quaternionMultiply([...end.rotation], [...pose.inverse]));
      const linear = sub(sub(end.position, pose.position), tuple(guess, 6 * i));
      const angular = sub(scale(turn, radius), tuple(guess, 6 * i + 3));
      if (length(getAngularVelocity(trial, rim)) * dt >= Math.PI)
        throw new RangeError('reduce spindle angular step');
      errors.push(...linear, ...angular);
      const error = length(linear) + length(angular);
      residual = Math.max(error, residual);
      // A position-driven body clears its reported speed after reaching
      // the target. Use the prescribed motion for both endpoints.
      const prescribed =
        stator !== undefined && world.targets?.has(stator)
          ? motion(world, stator, dt).spin
          : undefined;
      const speed = (w: World) =>
        dot(axis, getAngularVelocity(w, rim)) -
        (stator === undefined ? 0 : dot(axis, prescribed ?? getAngularVelocity(w, stator)));
      return {
        ...results[i]!.report,
        driveTorque,
        driveWork: scalar(
          'drive work',
          driveTorque * dt * 0.5 * (speed(world) + speed(trial)),
          'finite'
        ),
        error,
      };
    });
    if (residual <= tolerance) {
      restore(world, snapshot(trial));
      for (const [i, { tire }] of data.entries()) tire.state = results[i]!.state;
      return { iterations: count, residual, reports };
    }
    iteration.advance(errors);
  }
  throw new RangeError('spindle coupling did not converge');
}
