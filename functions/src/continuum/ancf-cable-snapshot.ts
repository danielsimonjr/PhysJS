import type { World } from '@danielsimonjr/physjs-core';
import { originPose } from '../world/mass-frame';
import { encodeEnvelope, decodeEnvelope, snapshot, restore } from '../world/snapshot';
import { fields, scalar, finite, vector } from './common';
import { ancfCableSection, type AncfCableFrame, type AncfCableContact } from './ancf-cable';
import { checkHinges } from './ancf-hinges';
import { contactInput } from './ancf-contact';
import { frameInput, guideAxis } from './ancf-cable-frame';
import { bindFrames, type BoundCableFrame } from './ancf-frame-binding';
import type { AncfCableCoupling } from './ancf-coupling';

type Cable = AncfCableCoupling['cable'];
const buffers = [
  'displacement',
  'velocity',
  'reaction',
  'prescribed',
  'previousLoad',
  'load',
] as const;
type State = Record<(typeof buffers)[number], Float64Array>;
const version = 'PhysJS-ANCF-cable-World-1';
interface Saved {
  version: typeof version;
  world: Uint8Array;
  reference: string;
  time: number;
  state: State;
  targets: readonly AncfCableFrame[] | undefined;
  contact: AncfCableContact | undefined;
  frames: readonly BoundCableFrame[] | undefined;
  bindings: AncfCableCoupling['bindings'];
}

// Force history, support targets and current probe centers are state.
// Material data, quadrature reference, sphere radii and segment selection
// must agree. No dense solver or MathTS CSR storage is serialized.
function reference(c: Cable) {
  const { sphereContact: s } = c;
  const probes = s && {
    ...s,
    spheres: s.spheres.map(({ radius, elements }) => ({ radius, elements })),
  };
  return JSON.stringify(
    [
      Array.from(c.rest),
      c.free,
      Array.from(c.mass),
      c.totalMass,
      c.damping,
      c.elements,
      c.initialBalance,
      c.selfContact,
      probes,
      ...(c.hinges?.length ? [c.hinges] : []),
      ...(c.springs?.length ? [{ springs: c.springs }] : []),
    ],
    (_, v: unknown) =>
      v && typeof v === 'object' && !Array.isArray(v)
        ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
        : v
  );
}

function validate(c: Cable, state: State) {
  fields('cable state', state, [...buffers]);
  for (const key of buffers) {
    if (!(state[key] instanceof Float64Array) || state[key].length !== c[key].length)
      throw new RangeError('Incompatible ANCF cable checkpoint ' + key);
    finite(state[key]);
  }
  for (const i of c.free)
    if (state.prescribed[i] !== 0) throw new RangeError('Motion requires fixed cable coordinates');
  const trial = { ...c, ...state };
  checkHinges(trial);
  for (let i = 0; i < c.elements.length; i++) ancfCableSection(trial, i, 0.5);
}

function sphereBindings(world: World, c: Cable, bindings: Saved['bindings']) {
  if (!Array.isArray(bindings)) throw new TypeError('Expected saved sphere bindings');
  const available = new Set(c.sphereContact?.spheres.keys());
  return Object.freeze(
    Array.from(bindings, (b: Saved['bindings'][number]) => {
      fields('cable binding', b, ['sphere', 'body', 'offset']);
      const { sphere, body } = b;
      if (!available.delete(sphere)) throw new RangeError('Expected distinct saved spheres');
      originPose(world, body);
      return Object.freeze({
        sphere,
        body,
        offset: Object.freeze(vector('cable sphere offset', b.offset)),
      });
    })
  );
}

/** Whole rigid state, captured constraints, current probes and cable state.
 * Last-contact diagnostics are recomputed by the next accepted step. */
export function snapshotAncfCableCoupling(c: AncfCableCoupling): ArrayBuffer {
  const { world, cable, frames, bindings } = c;
  const state = Object.fromEntries(buffers.map((k) => [k, cable[k]])) as State;
  validate(cable, state);
  if (frames) bindFrames(world, cable, frames, true);
  if (cable.frames) frameInput(cable, cable.frames);
  if (cable.sphereContact) contactInput(cable.sphereContact, cable.elements.length);
  sphereBindings(world, cable, bindings);
  if (!frames?.length && !bindings.length) throw new RangeError('Empty cable coupling');
  return encodeEnvelope({
    version,
    world: new Uint8Array(snapshot(world)),
    reference: reference(cable),
    time: scalar('time', cable.time, 'nonNegative'),
    state,
    targets: cable.frames,
    contact: cable.sphereContact,
    frames,
    bindings,
  } satisfies Saved);
}

/** Restore a trusted local checkpoint atomically on a compatible World and
 * reference cable. Switching dense/sparse storage is supported. */
export function restoreAncfCableCoupling(
  world: World,
  cable: Cable,
  bytes: ArrayBuffer | Uint8Array
): AncfCableCoupling {
  const x = decodeEnvelope(bytes) as Saved;
  fields('ANCF cable checkpoint', x, [
    'version',
    'world',
    'reference',
    'time',
    'state',
    'targets',
    'contact',
    'frames',
    'bindings',
  ]);
  if (
    x.version !== version ||
    world.dims !== 3 ||
    !(x.world instanceof Uint8Array) ||
    x.reference !== reference(cable)
  )
    throw new RangeError('Incompatible ANCF cable coupling checkpoint');
  scalar('time', x.time, 'nonNegative');
  validate(cable, x.state);
  const trial = structuredClone(world);
  restore(trial, x.world);
  const s = { ...cable, ...x.state };
  if (x.targets === undefined) delete s.frames;
  else {
    // Check against current constraints, retaining the exact captured components.
    // Normalizing an already normalized direction can change the last bit.
    frameInput(s, x.targets);
    for (const frame of x.targets) {
      if (frame.direction) Object.freeze(frame.direction);
      if (frame.position) Object.freeze(frame.position);
      if (frame.guide) {
        Object.freeze(guideAxis(frame.guide));
        Object.freeze(frame.guide);
      }
      Object.freeze(frame);
    }
    s.frames = Object.freeze(x.targets);
  }
  if (x.contact === undefined) delete s.sphereContact;
  else {
    contactInput(x.contact, s.elements.length);
    s.sphereContact = x.contact;
  }
  if (x.reference !== reference(s)) throw new RangeError('Incompatible saved cable probes');
  const frames = x.frames === undefined ? undefined : bindFrames(trial, s, x.frames, true);
  const bindings = sphereBindings(trial, s, x.bindings);
  if (!frames?.length && !bindings.length) throw new RangeError('Empty cable coupling');
  restore(world, x.world);
  for (const key of buffers) cable[key].set(x.state[key]);
  cable.time = x.time;
  if (s.frames) cable.frames = s.frames;
  else delete cable.frames;
  if (s.sphereContact) cable.sphereContact = s.sphereContact;
  else delete cable.sphereContact;
  delete cable.lastContact;
  delete cable.lastSelfContact;
  return Object.freeze({ world, cable, bindings, ...(frames && { frames }) });
}
