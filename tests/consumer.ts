// Compile the public entry points in a consumer without workspace path aliases,
// ambient Node or Bun types, or skipped declaration checks.
import {
  addBody,
  addJoint,
  createWasmSoftStepper,
  createWorld,
  isBodyEnabled,
  loadScenario,
  setBodyEnabled,
  soilSample,
  type JointDescriptor,
  type ScenarioSoftSkin,
  type SoftSkin,
  type SoftSurfaceContact,
  type Soil,
  type TrackSuspension,
} from '@danielsimonjr/physjs';
import type { BodyHandle, CachedImpulse } from '@danielsimonjr/physjs-core';

export function rotor() {
  const world = createWorld({ dims: 3 });
  const body: BodyHandle = addBody(world, { type: 'dynamic', mass: 1, enabled: false });
  setBodyEnabled(world, body, !isBodyEnabled(world, body));
  const joint: JointDescriptor = {
    type: 'generic',
    bodyA: addBody(world, { type: 'static' }),
    bodyB: body,
    anchorA: [0, 0, 0],
    axis: [1, 0, 0],
    continuousAxis: 'AngX',
  };
  return { world, joint: addJoint(world, joint) };
}

export function sample(source: string, id: string): SoftSurfaceContact | undefined {
  const scene = loadScenario(source, 'yaml');
  const skin: SoftSkin = scene.softSkins.get(id)!;
  return createWasmSoftStepper()(scene.world, [...scene.softBodies.values()], 0.01, {
    surfaceContacts: { skins: [skin] },
  }).surfaceContacts?.[0];
}

export const setup: ScenarioSoftSkin = {
  id: 'mesh',
  body: 'sample',
  binding: { mode: 'refine', subdivisions: 2 },
};
export const idler: TrackSuspension = { stiffness: 1000, limits: [-0.05, 0.05] };
export const material = (soil: Soil): number | undefined => soilSample(soil, 0, 0)?.materialIndex;
export type LinkCache = CachedImpulse['articulation'];

// Reject accidental loss of handle branding while bundling the declarations.
type Distinct<A, B> = [A] extends [B] ? false : true;
export const branded: Distinct<ReturnType<typeof addJoint>, BodyHandle> = true;
