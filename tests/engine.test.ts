import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import * as p from '@danielsimonjr/physjs';

describe('built PhysJS package', () => {
  it('contains no direct or transitive dependency on a reference engine', () => {
    const lock = readFileSync(new URL('../bun.lock', import.meta.url), 'utf8');
    const packages = [...lock.matchAll(/^\s*"([^"]+)":\s*\["([^"]+)"/gm)].map((m) => m[2]!);
    expect(packages.some((pkg) => pkg.startsWith('@danielsimonjr/mathts-functions@'))).toBe(true);
    expect(
      packages.filter((pkg) =>
        /(?:^|[/@-])(?:rapier(?:[23]d)?|box[23]d|projectchrono|chrono)(?:[-.@/]|$)/i.test(pkg)
      )
    ).toEqual([]);
  });
  it('runs every continuum scenario through the public entry point', () => {
    const load = (name: string) =>
      p.loadContinuum(
        readFileSync(new URL('../examples/' + name, import.meta.url), 'utf8'),
        name.endsWith('.yaml') ? 'yaml' : 'json'
      );
    const truss = load('truss.yaml'),
      fluid = load('fluid.json'),
      grains = load('grains.yaml');
    if (truss.type !== 'structure' || fluid.type !== 'fluid' || grains.type !== 'granular')
      throw new Error('expected examples');
    p.solveStatic(truss);
    expect(truss.displacement[3]).toBeCloseTo(0.0001, 10);
    p.stepFluid(fluid, 1e-5);
    p.stepGranular(grains, 1e-5);
    expect([...fluid.position, ...grains.position].every(Number.isFinite)).toBe(true);
  });
  it('casts against a mesh and replays a continuous step with both backends', () => {
    const w = p.createWorld({ dims: 3, gravity: [0, 0, 0] });
    const floor = p.addBody(w, { type: 'static' });
    p.addColliders(
      w,
      floor,
      p.heightfield(
        [
          [0, 0],
          [0, 0],
        ],
        { spacing: [10, 10] }
      )
    );
    const index = p.createQueryIndex(w);
    expect(index.raycast([2, 3, 4], [0, -1, 0])?.distance).toBeCloseTo(3);
    const b = p.addBody(w, { type: 'dynamic', position: [2, 3, 4], linearVelocity: [0, -500, 0] });
    p.addCollider(w, b, { shape: { type: 'sphere', radius: 0.2 }, density: 1000 });
    const history = p.createRecording(w);
    p.stepContinuous(w, 0.01);
    const reference = p.checksum(w);
    expect(p.getPosition(w, b)[1]).toBeCloseTo(0.2, 5);
    p.seekFrame(w, history, 0);
    p.stepContinuous(w, 0.01, { advance: p.createWasmStepper() });
    expect(p.checksum(w)).toBe(reference);
  });
});

it('exercises layered and sparse example files using the built MathTS kernels', () => {
  const load = (file: string) =>
    p.loadContinuum(readFileSync(new URL('../examples/' + file, import.meta.url), 'utf8'), 'yaml');
  const strip = load('laminate.yaml');
  const bar = load('sparse.yaml');
  if (strip.type !== 'shell' || bar.type !== 'sparse-structure')
    throw Error('expected a shell and sparse structure');
  p.solveShell(strip);
  expect(strip.displacement[8]).toBeCloseTo(0.006, 9);
  expect(p.solveSparseStatic(bar).converged).toBe(true);
  expect(bar.displacement[6]).toBeCloseTo(0.0001, 10);
});

it('replays named vehicle state through the built entry point', () => {
  const scene = p.loadScenario(
    readFileSync(new URL('../examples/mixed-vehicles.yaml', import.meta.url), 'utf8'),
    'yaml'
  );
  for (const controller of scene.controllers.values()) {
    const cmd = { throttle: 0.5, steering: 0 };
    if (controller.type === 'wheeled')
      p.applyVehicle(scene.world, controller.vehicle, { ...cmd, brake: 0, gear: 1 }, 1 / 120);
    else p.applyTrackedVehicle(scene.world, controller.vehicle, cmd, 1 / 120, controller.soil);
  }
  p.createWasmStepper()(scene.world, 1 / 120);
  const restored = p.restoreScenario(p.snapshotScenario(scene));
  expect(p.checksum(restored.world)).toBe(p.checksum(scene.world));
  expect(restored.controllers).toEqual(scene.controllers);
});

it('loads sparse finite strain and spatial torsion examples through the installed entry point', () => {
  const load = (name: string) =>
    p.loadContinuum(
      readFileSync(new URL('../examples/' + name + '.yaml', import.meta.url), 'utf8'),
      'yaml'
    );
  const shaft = load('sparse-spatial-beam');
  const solid = load('finite-plastic');
  if (shaft.type !== 'sparse-spatial-beam' || solid.type !== 'sparse-finite-plastic')
    throw Error('expected the sparse beam and plastic solid examples');
  p.solveSparseSpatialBeam(shaft);
  expect(p.spatialBeamRotation(shaft, 2)[0]).toBeCloseTo(1.5, 9);
  p.solveSparseFinitePlastic(solid, { steps: 8 });
  const material = p.sparseFinitePlasticResponse(solid).elements[0]!;
  expect(material.kirchhoff[0]![0]).toBeCloseTo(50, 6);
  expect(material.equivalentPlasticStrain).toBeGreaterThan(0);
});

it('replays fast sensor crossings and retains visitors using the packaged WASM stepper', () => {
  const advance = p.createWasmStepper();
  for (const dims of [2, 3]) {
    const bytes = readFileSync(
      new URL('../functions/tests/fixtures/sensor-sweep.b' + dims + 'rec', import.meta.url)
    );
    const result = p.replayBoxRecording(bytes, {
      advance,
      continuousResponse: 'deferred',
      useContactDefaults: true,
      sensorTiming: 'frame-end',
    });
    expect(result.pairEvents).toHaveLength(10);
    expect([...result.sensorHistory.values()].map((pairs) => pairs.size)).toEqual([0, 3, 2, 1, 0]);
  }
});
