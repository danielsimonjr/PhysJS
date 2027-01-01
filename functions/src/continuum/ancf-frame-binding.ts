/** Rigid couplings to the positions and material slopes of cable nodes. */
import type { BodyHandle, World } from '@danielsimonjr/physjs-core';
import { pointToLocal, pointToWorld, directionToLocal, directionToWorld } from '../collision/pose';
import { cross, sub, add, dot, length } from '../collision/vector';
import { originPose } from '../world/mass-frame';
import { getPosition, getAngularVelocity } from '../world/bodies';
import { fields, vector } from './common';
import {
  frameInput,
  guideInput,
  guideAxis,
  type AncfCableGuide,
  ancfCableFrameReactions,
  type AncfCableFrame,
  type AncfCableFrameReaction,
} from './ancf-cable-frame';
import type { AncfCable, SparseAncfCable } from './ancf-cable';
import type { ShellBodyLoad } from './shell-coupling';

type Cable = AncfCable | SparseAncfCable;

/** Bind components in the original authored body frame. Omitted coordinates
 * are captured from the current pose of the node and the rigid body. */
export interface AncfCableFrameBinding {
  readonly body: BodyHandle;
  readonly node: number;
  readonly mode?: 'position' | 'direction' | 'both';
  /** Body-local attachment position, in m. */
  readonly offset?: readonly number[];
  /** Body-local sliding guide through the attachment point. */
  readonly guide?: AncfCableGuide;
  /** Body-local tangent axis. Only parallelism is imposed. */
  readonly direction?: readonly number[];
}
export interface BoundCableFrame extends AncfCableFrameBinding {
  readonly mode: 'position' | 'direction' | 'both';
}
export interface AncfCableLinkReaction extends AncfCableFrameReaction {
  /** Index into the coupling's frames array. */
  readonly binding: number;
  readonly body: BodyHandle;
}

export function bindFrames(
  world: World,
  c: Cable,
  input: readonly AncfCableFrameBinding[],
  saved = false
) {
  if (
    world.dims !== 3 ||
    (c.type !== 'ancf-cable' && c.type !== 'sparse-ancf-cable') ||
    !Array.isArray(input) ||
    !input.length
  )
    throw new RangeError('Expected a 3D World, ANCF cable and frame bindings');
  const stride = c.dofsPerNode;
  const frames = Array.from(input, (f: AncfCableFrameBinding): BoundCableFrame => {
    fields('cable frame binding', f, ['node', 'body', 'mode', 'offset', 'direction', 'guide']);
    const { node, body, mode = 'position' } = f;
    const point = mode === 'position' || mode === 'both',
      axis = mode === 'direction' || mode === 'both';
    if (
      !Number.isSafeInteger(node) ||
      node < 0 ||
      stride * node >= c.rest.length ||
      (!point && !axis) ||
      (!point && (f.offset !== undefined || f.guide !== undefined)) ||
      (!axis && f.direction !== undefined) ||
      (saved &&
        ((point && f.offset === undefined) || (axis && f.direction === undefined) || !f.mode))
    )
      throw new RangeError('Invalid ANCF cable frame binding');
    const pose = originPose(world, body);
    const current = (k: number) =>
      [0, 1, 2].map((i) => c.rest[stride * node + k + i]! + c.displacement[stride * node + k + i]!);
    const offset = point
      ? vector(
          'cable frame offset',
          f.offset === undefined ? pointToLocal(pose, current(0)) : f.offset
        )
      : undefined;
    const direction = axis
      ? vector(
          'cable frame direction',
          f.direction === undefined ? directionToLocal(pose, current(3)) : f.direction
        )
      : undefined;
    if (direction) {
      const norm = Math.hypot(...direction);
      if (!(norm > 0 && Number.isFinite(norm)))
        throw new RangeError('Expected a nonzero cable frame direction');
      if (!saved) for (let k = 0; k < 3; k++) direction[k]! /= norm;
    }
    return Object.freeze({
      node,
      body,
      mode,
      ...(offset && { offset: Object.freeze(offset) }),
      ...(f.guide !== undefined && { guide: guideInput(f.guide, saved) }),
      ...(direction && { direction: Object.freeze(direction) }),
    });
  });
  // Validate all constraints even if a body is initially disabled.
  frameInput(c, [...(c.frames ?? []), ...frames.map((f) => frameTarget(world, f))]);
  return Object.freeze(frames);
}

function frameTarget(w: World, frame: BoundCableFrame): AncfCableFrame {
  const { body, node, offset, direction, guide } = frame;
  const p = originPose(w, body);
  return {
    node,
    ...(offset && { position: pointToWorld(p, offset) }),
    ...(guide && {
      guide:
        guide.type === 'line'
          ? { type: 'line', axis: directionToWorld(p, guide.axis) }
          : { type: 'plane', normal: directionToWorld(p, guide.normal) },
    }),
    ...(direction && { direction: directionToWorld(p, direction) }),
  };
}

export function linkTargets(
  world: World,
  w: World,
  c: Cable,
  frames: readonly BoundCableFrame[],
  active: Set<BodyHandle>,
  dt: number
) {
  const targets: AncfCableFrame[] = [...(c.frames ?? [])];
  const indices: number[] = [];
  for (const [i, f] of frames.entries()) {
    if (!active.has(f.body)) continue;
    if (dt * length(getAngularVelocity(w, f.body)) >= Math.PI)
      throw new RangeError('Reduce the cable coupling angular step');
    const next = frameTarget(w, f);
    const prior = frameTarget(world, f);
    if (
      (next.direction && dot(next.direction, prior.direction!) <= 0) ||
      (next.guide && dot(guideAxis(next.guide), guideAxis(prior.guide!)) <= 0)
    )
      throw new RangeError('Reduce the ANCF cable frame turn below 90 degrees');
    indices.push(i);
    targets.push(next);
  }
  return {
    targets,
    reactions(trial: Cable, byBody: Map<BodyHandle, ShellBodyLoad>): AncfCableLinkReaction[] {
      const rows = ancfCableFrameReactions(trial).slice(c.frames?.length ?? 0);
      return rows.map((row, i) => {
        const binding = indices[i]!,
          body = frames[binding]!.body;
        const load = byBody.get(body)!;
        // A sliding link acts at the current node, which may be far
        // from the local origin used to define its guide.
        const lever = sub(row.position, getPosition(w, body));
        load.force = sub(load.force, row.force);
        load.torque = sub(load.torque, add(row.torque, cross(lever, row.force)));
        return { ...row, binding, body };
      });
    },
  };
}
