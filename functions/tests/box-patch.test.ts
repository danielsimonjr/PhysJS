import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  step,
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  replayBoxCommands,
  replayBoxRecording,
  getLinearVelocity,
  getAngularVelocity,
  type BoxMixCallback,
} from '../src/index';
import { mixContactPatches } from '../src/dynamics/solver';
import { rollingLength } from '../src/dynamics/rolling';
import measured from './fixtures/mesh-patch.json';

const load = (name: string) =>
  readFileSync(new URL('./fixtures/mesh-' + name + '.b3rec', import.meta.url));
const low = 0x8000000000000025n;
const frictionCallback: BoxMixCallback = (_a, i, _b, j) => (i === low || j === low ? 0.65 : 0.35);
const restitutionCallback: BoxMixCallback = (_a, i, _b, j) => (i === low || j === low ? 0.8 : 0.2);
const steppers = [step, createWasmStepper({ simd: 'off' }), createWasmStepper()];

// Box3D 0.1.0, one 10 ms step with locked rotation. Each row holds lane,
// velocity XYZ, native retained counts by material slot, mixed friction,
// restitution, rolling resistance length and mesh-relative tangent speed X.
for (const kind of ['patch', 'custom', 'grid', 'rotated'] as const) {
  it('matches Box3D multi-material contact properties and motion on ' + kind, () => {
    const bytes = load(kind === 'custom' ? 'patch' : kind);
    for (const advance of steppers) {
      const sampled = new Set<number>();
      const out = replayBoxRecording(bytes, {
        useContactDefaults: true,
        ...(kind === 'custom' && { frictionCallback, restitutionCallback }),
        advance(world, dt, hooks) {
          const mix = hooks![mixContactPatches]!;
          return advance(world, dt, {
            ...hooks,
            [mixContactPatches](w, contacts, overrides) {
              mix(w, contacts, overrides);
              for (const contact of contacts) {
                const a = w.colliders.byHandle.get(contact.colliderA)!;
                const b = w.colliders.byHandle.get(contact.colliderB)!;
                const lane = Math.round(contact.points[0]!.position[0]! / 8);
                sampled.add(lane);
                const row = measured[kind][lane]!;
                const material = overrides.get(contact)!;
                const friction = material.friction ?? Math.sqrt(a.friction * b.friction);
                const rebound = material.restitution ?? Math.max(a.restitution, b.restitution);
                const length = rollingLength(a.shape, b.shape, material.rollingResistance!);
                const speed =
                  material.relativeSurfaceVelocity![0]! * (a.shape.type === 'triangle' ? 1 : -1);
                for (const [i, value] of [friction, rebound, length, speed].entries())
                  expect(Math.abs(value - row[6 + i]!)).toBeLessThan(1e-7);
              }
            },
          });
        },
      });
      expect(sampled.size).toBe(10);
      const bodies = [...out.bodies.values()];
      for (const [lane, row] of measured[kind].entries()) {
        expect(row[0]).toBe(lane);
        expect(row[4]! + row[5]!).toBe(4);
        // Creation order alternates between floor first and solid first.
        const handle = bodies[2 * lane + (lane % 2 ? 0 : 1)]!;
        for (const [i, value] of getLinearVelocity(out.world, handle).entries())
          expect(Math.abs(value - row[i + 1]!)).toBeLessThan(4e-7);
      }
    }
  });
}

it('retains compound mesh rotations across restart and rejects malformed child bindings', () => {
  const bytes = load('rotated');
  const initial = decodeBoxSnapshot(bytes);
  const [h, s] = [...initial.surfaces].find(([, surface]) => surface.compoundChild)!;
  const replay = replayBoxCommands(bytes, initial.world, { ...initial, useContactDefaults: true });
  const child = replay.surfaceHistory.get(0)!.get(h)!.compoundChild!;
  expect(child).toEqual({ ordinal: 0, rotation: [0, 0, 1, 0] });
  expect(Object.isFrozen(child.rotation)).toBe(true);
  const slider = [...replay.bodies.values()][10]!;
  expect(getLinearVelocity(replay.world, slider)[0]).toBeCloseTo(-0.4, 6);
  for (const compoundChild of [
    { ...child, ordinal: -1 },
    { ...child, rotation: [1, 0, 0, 1] },
    { ...child, rotation: new Array<number>(4) },
  ]) {
    const surfaces = new Map(initial.surfaces).set(h, { ...s, compoundChild });
    expect(() => replayBoxCommands(bytes, initial.world, { ...initial, surfaces })).toThrow(
      /compound child/
    );
  }
});

it('checks one orientation per native compound child on restart without requiring legacy metadata', () => {
  const bytes = load('rotated');
  const { shapeParts, shapeFilters, ...image } = decodeBoxSnapshot(bytes);
  const source = checksum(image.world);
  const pair = [...shapeParts.values()].find((parts) => parts.length === 2)!;
  const first = pair[0]!,
    second = pair[1]!;
  const part = image.surfaces.get(second)!;
  const child = part.compoundChild!;
  const rotation = (q: number[]) =>
    new Map(image.surfaces).set(second, {
      ...part,
      compoundChild: { ...child, rotation: q },
    });
  const inconsistent = rotation([1, 0, 0, 0]);
  for (const ids of [{ shapeParts }, { shapeFilters }, { shapeParts, shapeFilters }])
    expect(() =>
      replayBoxCommands(bytes, image.world, { ...image, ...ids, surfaces: inconsistent })
    ).toThrow(/conflicting compound child rotations/);
  expect(checksum(image.world)).toBe(source);
  const run = (surfaces: typeof image.surfaces) =>
    replayBoxCommands(bytes, image.world, {
      ...image,
      shapeParts,
      shapeFilters,
      surfaces,
      useContactDefaults: true,
    });
  for (const q of [
    [0, 0, -1, 0],
    [1e-8, 0, -1, 0],
  ]) {
    const replay = run(rotation(q));
    expect(replay.surfaces.get(second)!.compoundChild!.rotation).toEqual(q);
  }
  // Another native shape may reuse the same ordinal with its own transform.
  const firstPart = image.surfaces.get(first)!;
  inconsistent.set(first, { ...firstPart, compoundChild: { ...child, rotation: [1, 0, 0, 0] } });
  expect(() => run(inconsistent)).not.toThrow();
  // Older checkpoints identified the native shape but did not store local rotations.
  const legacy = new Map(image.surfaces);
  for (const [h, { compoundChild: _, ...surface }] of legacy) legacy.set(h, surface);
  expect(() => run(legacy)).not.toThrow();
});

it('excludes filtered triangles from the effective patch and validates host mixers before averaging', () => {
  const bytes = load('rotated');
  const image = decodeBoxSnapshot(bytes);
  const replay = replayBoxCommands(bytes, image.world, {
    ...image,
    useContactDefaults: true,
    advance(w, dt, hooks) {
      return step(w, dt, {
        ...hooks,
        filter(c) {
          return (
            (hooks?.filter?.(c) ?? true) &&
            [c.colliderA, c.colliderB].some((h) => image.surfaces.get(h)?.userMaterialId === low)
          );
        },
      });
    },
  });
  const body = [...replay.bodies.values()][5]!;
  expect(getLinearVelocity(replay.world, body)[0]).toBeCloseTo(3.6, 6);
  expect(() =>
    replayBoxRecording(bytes, {
      restitutionCallback: (_a, i, _b, j) => (i === low || j === low ? 1.1 : 0),
    })
  ).toThrow(/coefficient/);
});

// Two adjacent meshes share geometry in one compound, with different
// material maps and child rotations. The native contacts use independent
// speed targets of +0.6 and +0.2 m/s. The other lanes isolate a rotated
// compound hull and a sphere with no rolling resistance on the third mesh.
it('keeps Box3D children separate after a compound material edit', () => {
  const bytes = load('children');
  for (const advance of steppers) {
    const targets: number[] = [];
    const out = replayBoxRecording(bytes, {
      useContactDefaults: true,
      advance(world, dt, hooks) {
        const mix = hooks![mixContactPatches]!;
        return advance(world, dt, {
          ...hooks,
          [mixContactPatches](w, contacts, overrides) {
            mix(w, contacts, overrides);
            for (const c of contacts) {
              const material = overrides.get(c)!;
              const x = c.points[0]!.position[0]!;
              if (x < 4) targets.push(material.relativeSurfaceVelocity![0]!);
              if (x > 12) expect(material.rollingResistance).toBe(0);
            }
          },
        });
      },
    });
    expect(targets).toHaveLength(2);
    targets.sort((a, b) => a - b);
    expect(targets[0]).toBeCloseTo(0.2, 6);
    expect(targets[1]).toBeCloseTo(0.6, 6);
    const velocities = [...out.bodies.values()]
      .slice(1)
      .map((h) => getLinearVelocity(out.world, h));
    // Independent simultaneous constraints under a common box. The iterative
    // solvers differ slightly in the distribution of the normal impulses.
    expect(Math.abs(velocities[0]![0]! - 0.599996984)).toBeLessThan(4e-6);
    expect(Math.abs(velocities[0]![1]! - 1.39998472)).toBeLessThan(0.008);
    expect(velocities[1]![0]).toBeCloseTo(-1, 6);
    expect(velocities[2]![0]).toBeCloseTo(0.600000024, 6);
    expect(velocities[1]![1]).toBeCloseTo(1.39999998, 6);
    expect(velocities[2]![1]).toBeCloseTo(1.39999998, 6);
  }
});

it('uses the solid rolling resistance and relaxed load for Box3D mesh contacts', () => {
  // b3Body_GetAngularVelocity after one 10 ms step of spheres with zero
  // sliding friction. The 2 m/s impact clips the 10 rad/s spin by
  // min(10, 2 * rollingResistance / (0.4 * radius)), before restitution.
  const bytes = load('roller');
  for (const advance of steppers) {
    const { world, bodies } = replayBoxRecording(bytes, { useContactDefaults: true, advance });
    const handles = [...bodies.values()];
    for (const [i, spin] of [6.25, 10, 9.75, 0].entries()) {
      const w = getAngularVelocity(world, handles[2 * i + 1]!);
      expect(Math.abs(w[0]! - spin)).toBeLessThan(5e-7);
      expect(w[1]).toBe(0);
      expect(w[2]).toBe(0);
    }
  }
});
