import {
  quaternionConjugate,
  quaternionFromAxisAngle,
  quaternionMultiply,
  quaternionRotate as rotate,
} from '@danielsimonjr/mathts-functions';
import type { BodyHandle, World } from '@danielsimonjr/physjs-core';
import { neg, sub } from '../collision/vector';
import type { SolvedContact } from '../dynamics/solver';
import { mimicGraph } from '../joints/mimic';
import { createScenario } from '../scenario';
import type { UrdfRobot } from '../urdf';
import { getBodyType } from '../world/bodies';
import { isPlanar, PLANAR_VIEWS } from '../world/planar';
import { setKinematicTarget } from '../world/targets';
import { applyMultibodyImpulse, forwardKinematics, type MultibodyFrame } from './dynamics';
import { createMultibody, type Multibody, type MultibodyLink } from './model';

/** Build from the imported home pose, independent of the current state of the URDF world. */
export function multibodyFromUrdf(robot: UrdfRobot): Multibody {
  const { assets, joints, world } = robot.scenario;
  const bodies = new Map(assets.map((asset) => [asset.id, asset.body]));
  const root = bodies.get(robot.root)!;
  const links: MultibodyLink[] = [];
  const specs = new Map((joints ?? []).map((j) => [j.id, j]));
  const { home, edges } = mimicGraph(specs);
  for (const j of joints ?? []) {
    if (j.type !== 'hinge' && j.type !== 'prismatic' && j.type !== 'fixed')
      throw new RangeError('unsupported multibody URDF joint');
    const a = bodies.get(j.bodyA)!,
      b = bodies.get(j.bodyB)!;
    // Fixed roots have no reduced body. Express their children directly
    // in world coordinates, including the imported root pose.
    const fixedRoot = j.bodyA === robot.root && root.type === 'static';
    const parentInverse = fixedRoot ? [1, 0, 0, 0] : quaternionConjugate(Array.from(a.rotation!));
    const child = Array.from(b.rotation!);
    const anchor = Array.from(j.anchorA);
    const axis = j.axis && rotate(parentInverse, Array.from(j.axis));
    const resting = quaternionMultiply(parentInverse, child);
    const edge = edges.get(j.id);
    const q = home.get(j.id);
    links.push({
      id: j.bodyB,
      ...(j.bodyA !== robot.root && { parent: j.bodyA }),
      type: j.type,
      mass: b.mass!,
      inertia: b.inertia!,
      origin: fixedRoot ? anchor : rotate(parentInverse, sub(anchor, Array.from(a.position!))),
      rotation: j.initialAngle
        ? quaternionMultiply(quaternionFromAxisAngle(axis!, -j.initialAngle), resting)
        : resting,
      center: rotate(
        quaternionConjugate(child),
        sub(Array.from(b.position!), Array.from(j.anchorB ?? anchor))
      ),
      ...(axis && { axis }),
      ...(edge && { mimic: { ...edge, joint: specs.get(edge.joint)!.bodyB } }),
      ...(q !== undefined && { coordinate: q }),
      ...(j.limits && {
        limits: j.limits,
        coordinate: q ?? Math.max(j.limits[0]!, Math.min(0, j.limits[1]!)),
      }),
    });
  }
  return createMultibody({
    links,
    gravity: world.gravity!,
    ...(root.type === 'dynamic' && {
      floatingBase: {
        id: robot.root,
        mass: root.mass!,
        inertia: root.inertia!,
        position: root.position!,
        rotation: root.rotation!,
      },
    }),
  });
}

/** Use the URDF collision geometry in a fresh world without duplicating the joints. */
export function createUrdfMultibodyScene(robot: UrdfRobot) {
  const multibody = multibodyFromUrdf(robot);
  const frames = new Map(forwardKinematics(multibody).map((frame) => [frame.id, frame]));
  const { assets, world, instances } = robot.scenario;
  const loaded = createScenario({
    version: 1,
    world,
    instances,
    assets: assets.map((asset) => {
      if (asset.body.type === 'static') return asset;
      const frame = frames.get(asset.id)!;
      return {
        ...asset,
        body: { type: 'kinematic-position', position: frame.position, rotation: frame.rotation },
      };
    }),
  });
  const bodies = new Map(loaded.bodies);
  const root = bodies.get(robot.root)!;
  if (!frames.has(robot.root)) bodies.delete(robot.root);
  return { multibody, world: loaded.world, bodies, root };
}

/** Check the mapping between links and world bodies. */
export function validateMapping(m: Multibody, bodies: ReadonlyMap<string, BodyHandle>) {
  const ids = new Set(m.links.map((link) => link.id));
  const mapped = new Map<BodyHandle, string>();
  for (const [id, handle] of bodies) {
    if (!ids.has(id)) throw new RangeError('unknown link ' + id);
    if (mapped.has(handle)) throw new RangeError('body mapped to multiple links');
    mapped.set(handle, id);
  }
  return mapped;
}

/** Queue the current COM poses for kinematic-position bodies on the next world step. */
export function setMultibodyTargets(
  world: World,
  m: Multibody,
  bodies: ReadonlyMap<string, BodyHandle>
): void {
  validateMapping(m, bodies);
  for (const { handle, position, rotation } of linkPoses(world, forwardKinematics(m), bodies))
    setKinematicTarget(world, handle, position, rotation);
}

/** Validate all projections before publishing the new poses. */
export function linkPoses(
  world: World,
  frames: MultibodyFrame[],
  bodies: ReadonlyMap<string, BodyHandle>
) {
  const targets = [];
  for (const { id, position, rotation } of frames) {
    const handle = bodies.get(id);
    if (handle === undefined) continue;
    if (getBodyType(world, handle) !== 'kinematic-position')
      throw new RangeError('expected kinematic-position body');
    if (isPlanar(world)) {
      if (Math.abs(position[2]!) > 1e-10 || Math.hypot(rotation[1]!, rotation[2]!) > 1e-10)
        throw new RangeError('multibody pose outside the XY plane');
      targets.push({
        handle,
        position: PLANAR_VIEWS.vector.project(position),
        rotation: PLANAR_VIEWS.angle.project(rotation),
      });
    } else targets.push({ handle, position, rotation });
  }
  return targets;
}

/** Optional postSolve hook. Feeds solved proxy reactions into the *next* multibody step. */
export function multibodyContactFeedback(
  m: Multibody,
  bodies: ReadonlyMap<string, BodyHandle>
): (result: SolvedContact) => void {
  const mapped = validateMapping(m, bodies);
  return ({ contact, position, impulse }) => {
    const a = mapped.get(contact.bodyA),
      b = mapped.get(contact.bodyB);
    if (a !== undefined) applyMultibodyImpulse(m, a, neg(impulse), position);
    if (b !== undefined) applyMultibodyImpulse(m, b, impulse, position);
  };
}
