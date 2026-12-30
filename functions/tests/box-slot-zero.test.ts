import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  step,
  createWasmStepper,
  replayBoxRecording,
  decodeBoxSnapshot,
  replayBoxCommands,
  seekFrame,
  checksum,
  setColliderMaterial,
  type BoxSurface,
  inspectBoxRecording,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const load = (name: string) =>
  readFileSync(new URL('./fixtures/slot-zero-' + name + '.b3rec', import.meta.url));
const high = 0xfedcba9876543210n;
const wasm = createWasmStepper();

// Box3D 0.1.0. Both triangles reference material 1. Each of three native
// ray casts is followed by one 10 ms frame. The third follows replacement.
for (const [name, id, primitive] of [
  ['mesh', 25n, 'sphere'],
  ['mesh-edited', 123n, 'sphere'],
  ['mesh-image', 25n, 'sphere'],
  ['mesh-image-edited', 123n, 'sphere'],
  ['grid', high, 'capsule'],
  ['compound', 25n, 'capsule'],
  ['compound-image', 25n, 'capsule'],
] as const) {
  it('preserves the unused first Box3D material through ' + name + ' replacement', () => {
    const bytes = load(name);
    for (const advance of [step, wasm]) {
      const r = replayBoxRecording(bytes, { advance });
      for (const field of ['native', 'evaluated'] as const) {
        expect(r.queries.map((q) => q[field].hits[0]!.userMaterialId)).toEqual([75n, 75n, id]);
        expect(r.queries.map((q) => q[field].hits[0]!.point![1])).toEqual([
          0,
          0,
          primitive === 'sphere' ? 0.5 : 0.75,
        ]);
      }
      const h = [...r.shapes.values()][0]!;
      const active = r.world.colliders.byHandle.get(h)!;
      expect(active.shape.type).toBe(primitive);
      expect(active.friction).toBe(id === 25n ? 0.25 : 0.375);
      expect(active.restitution).toBe(id === 25n ? 0 : 0.5);
      expect(active.rollingResistance).toBe(id === high ? 0.125 : 0);
      expect(r.surfaces.size).toBe(1);
      expect(r.surfaces.get(h)).toEqual({
        userMaterialId: id,
        tangentVelocity: [0, 0, id === 25n ? 0 : 1.5],
      });
      const first = r.surfaceHistory.get(1)!;
      const second = r.surfaceHistory.get(2)!;
      expect(first.get(h)!.unusedSlotZero!.surface.userMaterialId).toBe(25n);
      expect(first.get(h)!.unusedSlotZero!.friction).toBe(0.25);
      expect(second.get(h)!.unusedSlotZero!.surface.userMaterialId).toBe(id);
      expect(second.get(h)!.unusedSlotZero!.surface.tangentVelocity).toEqual([
        0,
        0,
        id === 25n ? 0 : 1.5,
      ]);
      expect([...second.values()].filter((s) => s.unusedSlotZero)).toHaveLength(1);
      seekFrame(r.world, r.history, 2);
      for (const [handle, s] of second) {
        expect(s.userMaterialId).toBe(75n);
        expect(s.materialIndex).toBe(1);
        expect(r.world.colliders.byHandle.get(handle)!.friction).toBe(0.75);
      }
    }
  });
}

it('resumes on WASM before or after editing a dormant Box3D palette entry', () => {
  const bytes = load('mesh-image-edited');
  const image = decodeBoxSnapshot(bytes);
  const original = replayBoxRecording(bytes);
  const final = checksum(original.world);
  for (const index of [1, 2]) {
    seekFrame(original.world, original.history, index);
    const source = checksum(original.world);
    const remaining = commandsAfterFrame(bytes, index);
    const resumed = replayBoxCommands(remaining, original.world, {
      ...image,
      ...original.massHistory.get(index)!,
      surfaces: original.surfaceHistory.get(index)!,
      shapeFilters: original.filterHistory.get(index)!,
      advance: wasm,
    });
    expect(checksum(resumed.world)).toBe(final);
    expect(resumed.surfaces).toEqual(original.surfaces);
    expect(resumed.queries.at(-1)!.evaluated.hits[0]!.userMaterialId).toBe(123n);
    expect(checksum(original.world)).toBe(source);
  }
  expect([...image.surfaces.values()][0]!.unusedSlotZero!.surface.userMaterialId).toBe(25n);
});

it('rejects invalid or conflicting slot-zero bindings and invalid coefficient commands without touching the source', () => {
  const bytes = load('mesh-image-edited');
  const image = decodeBoxSnapshot(bytes);
  const entries = [...image.surfaces];
  const [first, active] = entries[0]!;
  const [last, other] = entries[1]!;
  const saved = active.unusedSlotZero!;
  const initial = checksum(image.world);
  const run = (a: BoxSurface, b = other, data = bytes) =>
    replayBoxCommands(data, image.world, {
      ...image,
      surfaces: new Map([
        [first, a],
        [last, b],
      ]),
    });
  for (const patch of [
    { friction: -1 },
    { restitution: NaN },
    { rollingResistance: -0.1 },
    { surface: { ...saved.surface, tangentVelocity: [0, 0] } },
    { surface: { ...saved.surface, userMaterialId: 1n << 64n } },
    { surface: { ...saved.surface, materialIndex: 1 } },
    { surface: { ...saved.surface, unusedSlotZero: saved } },
  ])
    expect(() => run({ ...active, unusedSlotZero: { ...saved, ...patch } })).toThrow();
  expect(() => run(active, active)).toThrow('conflicting material slot zero');
  expect(() => run(active, { ...other, materialIndex: 0 })).toThrow(
    'conflicting material slot zero'
  );
  // Older bindings may have lost the unused entry. A complete setter
  // restores it, but a replacement without that setter needs a value.
  expect(run(other, other).surfaces.get(first)!.userMaterialId).toBe(123n);
  expect(() => run(other, other, commandsAfterFrame(bytes, 2))).toThrow(
    'needs unused material slot zero'
  );
  const bad = commandsAfterFrame(bytes, 1);
  // SetFriction writes one float immediately after the 64-bit shape ID.
  let friction = 48 + inspectBoxRecording(bad).snapshotBytes;
  while (friction < bad.length && bad[friction] !== 0x51)
    friction += 4 + (bad.readUInt32LE(friction) >>> 8);
  expect(bad[friction]).toBe(0x51);
  bad.writeFloatLE(-1, friction + 12);
  expect(() => run(active, other, bad)).toThrow('friction');
  expect(checksum(image.world)).toBe(initial);
});

it('distinguishes an unrecorded indexed material change from the two recorded query results', () => {
  const changed = load('indexed'),
    control = load('control');
  expect(changed.length).toBe(control.length);
  const different = Array.from(changed.entries()).filter(([i, x]) => control[i] !== x);
  expect(different.map(([i, x]) => [control[i], x])).toEqual([
    [75, 123],
    [75, 123],
  ]);
  const r = replayBoxRecording(changed);
  expect(r.queries.map((q) => q.native.hits[0]!.userMaterialId)).toEqual([75n, 123n, 123n]);
  // Supply the known host-side b3Shape_SetMeshMaterial(..., 1) change at
  // the checkpoint. No command in either stream identifies this setter.
  seekFrame(r.world, r.history, 1);
  const surfaces = new Map(r.surfaceHistory.get(1)!);
  for (const [h, s] of surfaces) {
    setColliderMaterial(r.world, h, { friction: 0.25 });
    surfaces.set(h, { ...s, userMaterialId: 123n, tangentVelocity: [0, 0, 1.5] });
  }
  const resumed = replayBoxCommands(commandsAfterFrame(changed, 1), r.world, {
    ...r,
    surfaces,
    advance: wasm,
  });
  expect(resumed.queries.map((q) => q.evaluated.hits[0]!.userMaterialId)).toEqual([123n, 123n]);
});

it('restores indexed Box3D changes to active and unused materials made before recording', () => {
  const bytes = load('indexed-image');
  for (const advance of [step, wasm]) {
    const result = replayBoxRecording(bytes, { advance });
    const h = [...result.shapes.values()][0]!;
    const initial = result.surfaceHistory.get(0)!.get(h)!;
    expect(initial.userMaterialId).toBe(55n);
    expect(initial.tangentVelocity).toEqual([0, 0, 3]);
    expect(initial.unusedSlotZero!.surface.userMaterialId).toBe(44n);
    expect(initial.unusedSlotZero!.surface.tangentVelocity).toEqual([-2, 0, 0]);
    expect(result.queries.map((q) => q.native.hits[0]!.userMaterialId)).toEqual([55n, 55n, 44n]);
    expect(result.queries.map((q) => q.evaluated.hits[0]!.userMaterialId)).toEqual([55n, 55n, 44n]);
    expect(result.surfaces.get(h)!.tangentVelocity).toEqual([-2, 0, 0]);
    expect(result.world.colliders.byHandle.get(h)!.friction).toBe(0.875);
    seekFrame(result.world, result.history, 0);
    expect(result.world.colliders.byHandle.get(h)!.friction).toBe(0.625);
  }
});

const indexed = {
  afterFrame: 1,
  materialIndex: 1,
  friction: 0.25,
  restitution: 0,
  rollingResistance: 0,
  userMaterialId: 123n,
  tangentVelocity: [0, 0, 1.5],
};
it('replays separately supplied native mesh assignments in a single pass and keeps earlier samples intact', () => {
  const bytes = load('indexed'),
    control = replayBoxRecording(bytes);
  const shapeId = [...control.shapes.keys()][0]!;
  for (const advance of [step, wasm]) {
    const r = replayBoxRecording(bytes, { advance, materialEdits: [{ ...indexed, shapeId }] });
    expect(r.queries.map((q) => q.evaluated.hits[0]!.userMaterialId)).toEqual([75n, 123n, 123n]);
    for (const h of r.shapeParts.get(shapeId)!) {
      expect(r.world.colliders.byHandle.get(h)!.friction).toBe(0.25);
      expect(r.surfaces.get(h)!.tangentVelocity).toEqual([0, 0, 1.5]);
      expect(r.surfaceHistory.get(1)!.get(h)!.userMaterialId).toBe(75n);
      expect(r.surfaceHistory.get(2)!.get(h)!.userMaterialId).toBe(123n);
    }
  }
});
it('replays two sequential assignments to an unused slot before geometry replacement', () => {
  const bytes = load('mesh-image');
  const image = decodeBoxSnapshot(bytes);
  const shapeId = [...image.shapeParts.keys()][0]!;
  const edit = { ...indexed, shapeId, materialIndex: 0, afterFrame: 0, afterCommands: 1 };
  const r = replayBoxRecording(bytes, {
    materialEdits: [edit, { ...edit, userMaterialId: high, friction: 0.875 }],
  });
  expect(r.queries.map((q) => q.evaluated.hits[0]!.userMaterialId)).toEqual([75n, 75n, high]);
  expect(r.world.colliders.byHandle.get(r.shapes.get(shapeId)!)!.friction).toBe(0.875);
});
it('rejects invalid host palette assignments without changing the caller or recording', () => {
  const bytes = load('mesh-image'),
    initial = decodeBoxSnapshot(bytes),
    shapeId = [...initial.shapeParts.keys()][0]!;
  const source = checksum(initial.world);
  const before = structuredClone(initial.surfaces);
  for (const bad of [
    { shapeId: 10n },
    { afterFrame: -1 },
    { afterFrame: 10 },
    { afterCommands: 999 },
    { materialIndex: 90 },
    { friction: -1 },
    { rollingResistance: Infinity },
    { tangentVelocity: [1, 0] },
    { userMaterialId: 1n << 64n },
  ]) {
    expect(() =>
      replayBoxCommands(bytes, initial.world, {
        ...initial,
        materialEdits: [
          { ...indexed, shapeId },
          { ...indexed, shapeId, ...bad },
        ],
      })
    ).toThrow();
    expect(checksum(initial.world)).toBe(source);
    expect(initial.surfaces).toEqual(before);
  }
});
