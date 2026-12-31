import type { BodyHandle, World, InteractionGroups } from '@danielsimonjr/physjs-core';
import { groupsMatch, colliderAabb } from '../collision/broadphase';
import { colliderProxy } from '../collision/contacts';
import { pointProxy } from '../collision/proxy';
import { proximity } from '../collision/narrowphase';
import { bodyPose } from '../collision/pose';
import { applyAngularImpulse, applyImpulse, velocityAtPoint } from '../dynamics/actions';
import { worldInverseInertia } from '../dynamics/sample';
import { requireSlot, activeCollider } from '../world/handles';
import { getBodyType } from '../world/bodies';
import { readColumn } from '../world/storage';
import { step } from '../world/step';
import { cross, sub, dot, scale, add, neg, length } from '../collision/vector';
import { fields, scalar } from './common';
import { sample, type Fluid } from './fluid';
import {
  grainMaterial,
  granularNormalForce,
  granularResistanceTorque,
  pairGranularMaterial,
  stepGranular,
  type Granular,
} from './granular';

/**
 * Resolve discrete no-penetration contact between fluid particles and rigid
 * colliders. Momentum exchange uses the rigid body's full point velocity
 * and its inverse inertia in the world frame. Neither clock is advanced.
 */
export function coupleFluid(
  world: World,
  fluid: Fluid,
  particleRadius: number,
  groups?: InteractionGroups
): number {
  if (world.dims !== 3) throw new RangeError('Fluid coupling requires a 3D world');
  scalar('particleRadius', particleRadius);
  let contacts = 0;
  const { position: x, velocity: v, particleMass: m } = fluid;
  for (const c of world.colliders.byHandle.values()) {
    if (
      !activeCollider(world, c) ||
      c.sensor ||
      !groupsMatch(groups, c.collisionGroups) ||
      !groupsMatch(groups, c.solverGroups)
    )
      continue;
    const box = colliderAabb(world, c);
    const solid = colliderProxy(world, c);
    const body = bodyPose(world, c.body);
    const dynamic = getBodyType(world, c.body) === 'dynamic';
    const slot = requireSlot(world.bodies, c.body);
    const { inverseMass, inverseInertia } = world.bodies.fields;
    const inverse = Array.from(inverseInertia.subarray(3 * slot, 3 * slot + 3));
    const lock = world.locks?.get(c.body);
    for (let offset = 0; offset < x.length; offset += 3) {
      if (
        box.min.some(
          (lo, i) =>
            x[offset + i]! < lo - particleRadius || x[offset + i]! > box.max[i]! + particleRadius
        )
      )
        continue;
      const center = Array.from(x.subarray(offset, offset + 3));
      const { pointA, normal, separation } = proximity(solid, pointProxy(center));
      if (separation > particleRadius) continue;
      contacts++;
      // Separate only the particle. Applying a position impulse to a constrained
      // rigid body here would invalidate its other contacts and joint anchors.
      const projected = add(center, scale(normal, particleRadius - separation));
      if (fluid.bounds) {
        const { min, max } = fluid.bounds;
        for (let i = 0; i < 3; i++)
          projected[i] = Math.min(max[i]!, Math.max(min[i]!, projected[i]!));
      }
      x.set(projected, offset);
      const velocity = Array.from(v.subarray(offset, offset + 3));
      const approach = dot(sub(velocityAtPoint(world, c.body, pointA), velocity), normal);
      if (approach <= 0) continue;
      let effectiveInverse = 1 / m;
      if (dynamic) {
        const arm = cross(sub(pointA, body.position), normal);
        const free = lock
          ? normal.reduce((sum, x, i) => sum + (lock.translation[i] ? 0 : x * x), 0)
          : 1;
        effectiveInverse +=
          free * inverseMass[slot]! +
          dot(arm, worldInverseInertia(body.rotation, inverse, arm, lock?.rotation));
      }
      const impulse = scale(normal, ((1 + c.restitution) * approach) / effectiveInverse);
      applyImpulse(world, c.body, neg(impulse), pointA);
      v.set(add(velocity, scale(impulse, 1 / m)), offset);
    }
  }
  if (contacts) {
    const { density, pressure } = sample(fluid, x);
    fluid.density.set(density);
    fluid.pressure.set(pressure);
  }
  return contacts;
}

/** Options for two-way rigid-body granular DEM coupling. */
export interface GranularCouplingOptions {
  readonly groups?: InteractionGroups;
  /**
   * `'impulse'` (default): discrete no-penetration normal/friction/rolling impulse exchange.
   * `'penalty'` (requires `dt`): soft-sphere DEM force law (`hooke`/`hertz` + cohesion + friction + rolling)
   * applied over `dt` as equal-and-opposite linear and angular impulses.
   */
  readonly mode?: 'impulse' | 'penalty';
  /** Coupling step duration in s (required when `mode === 'penalty'`). */
  readonly dt?: number;
  /** Project overlapping grains outside colliders. Default `true` in `'impulse'`, `false` in `'penalty'`. */
  readonly projectPosition?: boolean;
  /** Override collider/grain restitution in [0, 1]. */
  readonly restitution?: number;
  /** Override sliding Coulomb friction coefficient (>= 0). */
  readonly friction?: number;
  /** Override rolling resistance coefficient (>= 0). */
  readonly rollingFriction?: number;
  /** Override spinning resistance coefficient (>= 0). */
  readonly spinningFriction?: number;
  /** Override constant cohesion force in N (>= 0). */
  readonly cohesion?: number;
  /** Override DMT surface energy in J/m^2 (>= 0). */
  readonly surfaceEnergy?: number;
}

/** Reaction force and torque applied to a rigid body over a coupled granular step. */
export interface GranularBoundaryLoad {
  readonly body: BodyHandle;
  readonly force: number[];
  readonly torque: number[];
}

/** Summary of a synchronized granular-rigid coupled step. */
export interface GranularCouplingReport {
  readonly contacts: number;
  readonly loads: readonly GranularBoundaryLoad[];
}

const GRANULAR_COUPLING_KEYS: string[] = [
  'groups',
  'mode',
  'dt',
  'projectPosition',
  'restitution',
  'friction',
  'rollingFriction',
  'spinningFriction',
  'cohesion',
  'surfaceEnergy',
];

function readNonNegativeOption(name: string, value: number | undefined): number | undefined {
  return value === undefined ? undefined : scalar(name, value, 'nonNegative');
}

function readRestitutionOption(value: number | undefined): number | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1)
    throw new RangeError('Expected restitution in [0, 1]');
  return value;
}

function coupleGranularInternal(
  world: World,
  granular: Granular,
  options?: GranularCouplingOptions,
  recordLoads?: Map<BodyHandle, { force: number[]; torque: number[] }>
): number {
  if (world.dims !== 3) throw new RangeError('Granular coupling requires a 3D world');
  if (options !== undefined) fields('granular coupling options', options, GRANULAR_COUPLING_KEYS);
  const mode = options?.mode ?? 'impulse';
  if (mode !== 'impulse' && mode !== 'penalty')
    throw new RangeError("Expected coupling mode 'impulse' or 'penalty'");
  const dt = mode === 'penalty' ? scalar('dt', options?.dt) : options?.dt;
  if (mode === 'impulse' && dt !== undefined) scalar('dt', dt);
  if (options?.projectPosition !== undefined && typeof options.projectPosition !== 'boolean')
    throw new TypeError('projectPosition must be a boolean');
  const projectPosition = options?.projectPosition ?? mode === 'impulse';
  const overrideRestitution = readRestitutionOption(options?.restitution);
  const overrideFriction = readNonNegativeOption('friction', options?.friction);
  const overrideRolling = readNonNegativeOption('rollingFriction', options?.rollingFriction);
  const overrideSpinning = readNonNegativeOption('spinningFriction', options?.spinningFriction);
  const overrideCohesion = readNonNegativeOption('cohesion', options?.cohesion);
  const overrideEnergy = readNonNegativeOption('surfaceEnergy', options?.surfaceEnergy);

  let contacts = 0;
  const { position: x, velocity: v, spin: w, radii, masses, inertias } = granular;
  const count = x.length / 3;
  const groups = options?.groups;

  const accumulateLoad = (
    body: BodyHandle,
    impulse: readonly number[],
    torqueImpulse: readonly number[]
  ) => {
    if (!recordLoads || !dt) return;
    let entry = recordLoads.get(body);
    if (!entry) {
      entry = { force: [0, 0, 0], torque: [0, 0, 0] };
      recordLoads.set(body, entry);
    }
    for (let k = 0; k < 3; k++) {
      entry.force[k] = entry.force[k]! + impulse[k]! / dt;
      entry.torque[k] = entry.torque[k]! + torqueImpulse[k]! / dt;
    }
  };

  for (const c of world.colliders.byHandle.values()) {
    if (
      !activeCollider(world, c) ||
      c.sensor ||
      !groupsMatch(groups, c.collisionGroups) ||
      !groupsMatch(groups, c.solverGroups)
    )
      continue;
    const box = colliderAabb(world, c);
    const solid = colliderProxy(world, c);
    const body = bodyPose(world, c.body);
    const dynamic = getBodyType(world, c.body) === 'dynamic';
    const slot = requireSlot(world.bodies, c.body);
    const { inverseMass, inverseInertia } = world.bodies.fields;
    const invMassBody = dynamic ? inverseMass[slot]! : 0;
    const inverse = Array.from(inverseInertia.subarray(3 * slot, 3 * slot + 3));
    const lock = world.locks?.get(c.body);

    const freeAlong = (dir: readonly number[]) =>
      !dynamic
        ? 0
        : (lock ? dir.reduce((sum, d, k) => sum + (lock.translation[k] ? 0 : d * d), 0) : 1) *
          invMassBody;
    const rotInvAlong = (axis: readonly number[]) =>
      dynamic ? dot(axis, worldInverseInertia(body.rotation, inverse, axis, lock?.rotation)) : 0;

    for (let i = 0; i < count; i++) {
      const r = radii[i]!;
      const mat = grainMaterial(granular, i);
      const pad =
        r + (mode === 'penalty' && granular.cohesionModel !== 'none' ? mat.cohesionRange : 0);
      const offset = 3 * i;
      if (box.min.some((lo, d) => x[offset + d]! < lo - pad || x[offset + d]! > box.max[d]! + pad))
        continue;

      const center = Array.from(x.subarray(offset, offset + 3));
      const { pointA, normal, separation } = proximity(solid, pointProxy(center));
      const penetration = r - separation;
      const activeGap =
        mode === 'penalty' && granular.cohesionModel !== 'none' ? -mat.cohesionRange : 0;
      if (mode === 'impulse' ? separation > r : !(penetration > activeGap)) continue;

      contacts++;
      const mi = masses[i]!;
      const Ii = inertias[i]!;
      const wi = Array.from(w.subarray(offset, offset + 3));
      const vi = Array.from(v.subarray(offset, offset + 3));

      let grainCenter = center;
      if (projectPosition && penetration > 0) {
        const projected = add(center, scale(normal, penetration));
        if (granular.bounds) {
          const { min, max } = granular.bounds;
          for (let d = 0; d < 3; d++)
            projected[d] = Math.min(max[d]!, Math.max(min[d]!, projected[d]!));
        }
        x.set(projected, offset);
        grainCenter = projected;
      }

      // Shared contact point p_c = pointA guarantees exact angular momentum conservation
      // when linear impulse J is applied to grain at p_c and -J to body at p_c.
      const leverGrain = sub(pointA, grainCenter);
      const leverBody = sub(pointA, body.position);

      const vGrainPoint = add(vi, cross(wi, leverGrain));
      const vBodyPoint = velocityAtPoint(world, c.body, pointA);
      const relVel = sub(vGrainPoint, vBodyPoint);
      const normalSpeed = dot(relVel, normal); // negative when approaching

      const mu =
        overrideFriction ??
        (mat.friction > 0 && c.friction > 0
          ? Math.sqrt(mat.friction * c.friction)
          : Math.max(mat.friction, c.friction));
      const muRoll =
        overrideRolling ??
        Math.max(
          mat.rollingFriction,
          c.rollingResistance ?? 0,
          c.rollingFriction ? c.rollingFriction / r : 0
        );
      const muSpin =
        overrideSpinning ??
        Math.max(
          mat.spinningFriction,
          c.rollingResistance ?? 0,
          c.spinningFriction ? c.spinningFriction / r : 0
        );
      const e = overrideRestitution ?? Math.min(mat.restitution, c.restitution);

      if (mode === 'impulse') {
        const approach = -normalSpeed;
        if (approach <= 0) continue;
        const armN = cross(leverBody, normal);
        const effInvN = 1 / mi + freeAlong(normal) + rotInvAlong(armN);
        const jn = ((1 + e) * approach) / effInvN;

        let jt = [0, 0, 0];
        const slip = sub(relVel, scale(normal, normalSpeed));
        const slipMag = length(slip);
        if (mu > 0 && slipMag > 0 && jn > 0) {
          const tDir = scale(slip, 1 / slipMag);
          const armGrainT = cross(leverGrain, tDir);
          const armBodyT = cross(leverBody, tDir);
          const effInvT =
            1 / mi + dot(armGrainT, armGrainT) / Ii + freeAlong(tDir) + rotInvAlong(armBodyT);
          const jMag = Math.min(mu * jn, slipMag / effInvT);
          jt = scale(tDir, -jMag);
        }

        const totalJ = add(scale(normal, jn), jt);
        applyImpulse(world, c.body, neg(totalJ), pointA);
        v.set(add(vi, scale(totalJ, 1 / mi)), offset);
        const wiAfter = add(wi, scale(cross(leverGrain, totalJ), 1 / Ii));
        const bodySpin = readColumn(world.bodies, 'angularVelocity', slot, [0, 0, 0]);
        const relSpin = sub(wiAfter, bodySpin);
        const spinRate = dot(relSpin, normal);
        const twistVec = scale(normal, spinRate);
        const rollVec = sub(relSpin, twistVec);
        const rollMag = length(rollVec);
        let resImp = [0, 0, 0];
        if (muRoll > 0 && rollMag > 0 && jn > 0) {
          const rDir = scale(rollVec, 1 / rollMag);
          const invRot = 1 / Ii + rotInvAlong(rDir);
          const cap = Math.min(muRoll * r * jn, rollMag / invRot);
          resImp = add(resImp, scale(rDir, -cap));
        }
        if (muSpin > 0 && Math.abs(spinRate) > 0 && jn > 0) {
          const invRot = 1 / Ii + rotInvAlong(normal);
          const cap = Math.min(muSpin * r * jn, Math.abs(spinRate) / invRot);
          resImp = add(resImp, scale(normal, -cap * Math.sign(spinRate)));
        }

        if (resImp[0] || resImp[1] || resImp[2]) applyAngularImpulse(world, c.body, neg(resImp));
        w.set(add(wiAfter, scale(resImp, 1 / Ii)), offset);
        continue;
      }

      // Penalty DEM mode over dt: equal-and-opposite force*dt and torque*dt impulses.
      const baseEff = pairGranularMaterial(mat);
      const eff = {
        ...baseEff,
        restitution: overrideRestitution ?? baseEff.restitution,
        friction: mu,
        rollingFriction: muRoll,
        spinningFriction: muSpin,
        cohesion: overrideCohesion ?? baseEff.cohesion,
        surfaceEnergy: overrideEnergy ?? baseEff.surfaceEnergy,
      };
      const effMass = invMassBody > 0 ? 1 / (1 / mi + invMassBody) : mi;
      const { normalForce, load } = granularNormalForce(
        granular.contactModel,
        granular.cohesionModel,
        eff,
        penetration,
        normalSpeed,
        r,
        effMass
      );

      const slip = sub(relVel, scale(normal, normalSpeed));
      const slipMag = length(slip);
      let ft = [0, 0, 0];
      if (mu > 0 && load > 0 && slipMag > 0) {
        const tDir = scale(slip, 1 / slipMag);
        const armGrainT = cross(leverGrain, tDir);
        const armBodyT = cross(leverBody, tDir);
        const effInvT =
          1 / mi + dot(armGrainT, armGrainT) / Ii + freeAlong(tDir) + rotInvAlong(armBodyT);
        const fMag = Math.min(mu * load, slipMag / (dt! * effInvT));
        ft = scale(tDir, -fMag);
      }

      const totalF = add(scale(normal, normalForce), ft);
      const totalJ = scale(totalF, dt!);

      applyImpulse(world, c.body, neg(totalJ), pointA);
      v.set(add(vi, scale(totalJ, 1 / mi)), offset);
      const wiAfter = add(wi, scale(cross(leverGrain, totalJ), 1 / Ii));
      const bodySpin = readColumn(world.bodies, 'angularVelocity', slot, [0, 0, 0]);
      const relSpin = sub(wiAfter, bodySpin);
      const rollVec = sub(relSpin, scale(normal, dot(relSpin, normal)));
      const rollMag = length(rollVec);
      const invRotRoll =
        1 / Ii +
        (dynamic && rollMag > 0 ? Math.max(rotInvAlong(scale(rollVec, 1 / rollMag)), 0) : 0);
      const invRotSpin = 1 / Ii + (dynamic ? Math.max(rotInvAlong(normal), 0) : 0);
      const resTorque = granularResistanceTorque(
        normal,
        relSpin,
        load,
        r,
        muRoll,
        muSpin,
        dt!,
        invRotRoll,
        invRotSpin
      );
      const resImp = scale(resTorque, dt!);

      if (resImp[0] || resImp[1] || resImp[2]) applyAngularImpulse(world, c.body, neg(resImp));
      w.set(add(wiAfter, scale(resImp, 1 / Ii)), offset);

      const bodyTorqueImp = add(cross(leverBody, neg(totalJ)), neg(resImp));
      accumulateLoad(c.body, neg(totalJ), bodyTorqueImp);
    }
  }
  return contacts;
}

/**
 * Two-way contact coupling between granular DEM particles and rigid-body colliders.
 * Exchanges equal-and-opposite normal, Coulomb friction and rolling/spinning resistance
 * impulses at the shared contact point, conserving total linear and angular momentum.
 * Neither clock is advanced.
 */
export function coupleGranular(
  world: World,
  granular: Granular,
  options?: GranularCouplingOptions
): number {
  return coupleGranularInternal(world, granular, options);
}

/**
 * Advance a coupled rigid-body + granular DEM system synchronously over `dt`
 * using penalty DEM forces and equal-and-opposite rigid impulses.
 */
export function stepCoupledGranular(
  world: World,
  granular: Granular,
  dt: number,
  options?: Omit<GranularCouplingOptions, 'mode' | 'dt'> & {
    readonly substeps?: number;
    readonly advance?: typeof step;
  }
): GranularCouplingReport {
  if (world.dims !== 3) throw new RangeError('Granular coupling requires a 3D world');
  scalar('dt', dt);
  const substeps = options?.substeps ?? 1;
  if (!Number.isSafeInteger(substeps) || substeps < 1)
    throw new RangeError('Expected a positive integer substep count');
  const advanceWorld = options?.advance ?? step;
  const h = scalar('substep dt', dt / substeps);
  const { substeps: _s, advance: _a, ...couplingRest } = options ?? {};
  const loadsMap = new Map<BodyHandle, { force: number[]; torque: number[] }>();
  let totalContacts = 0;
  for (let s = 0; s < substeps; s++) {
    stepGranular(granular, h, 1);
    totalContacts += coupleGranularInternal(
      world,
      granular,
      { ...couplingRest, mode: 'penalty', dt: h },
      loadsMap
    );
    advanceWorld(world, h);
  }
  const loads: GranularBoundaryLoad[] = [];
  for (const [body, entry] of loadsMap) {
    loads.push({
      body,
      force: entry.force.map((x) => x / substeps),
      torque: entry.torque.map((x) => x / substeps),
    });
  }
  return { contacts: totalContacts, loads };
}
