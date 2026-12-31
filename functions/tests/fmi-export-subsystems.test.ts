import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  applySoil,
  applyTrackedVehicle,
  applyVehicle,
  createScenario,
  createWasmStepper,
  createWorld,
  exportFmi3ModelExchange,
  exportFmi3Scenario,
  getPosition,
  loadScenario,
  parseFmi3Description,
  startFmi3,
  step,
  stepCoupledFluid,
  stepFmiWorld,
  stepScenarioHydraulics,
  stepScenarioSoftBodies,
  type FmiXmlNode,
  type Scenario,
} from '../src/index';

/** Minimal XML parser sufficient for generated FMI 3.0 modelDescription markup. */
function parseSimpleXml(source: string): FmiXmlNode {
  const tokens = source.replace(/<\?[\s\S]*?\?>/g, '').match(/<[^>]+>/g)!;
  const stack: {
    nodeName: string;
    nodeType: number;
    childNodes: FmiXmlNode[];
    attrs: Map<string, string>;
    getAttribute(k: string): string | null;
  }[] = [];
  let root: FmiXmlNode | undefined;
  for (const tok of tokens) {
    if (tok.startsWith('</')) {
      stack.pop();
      continue;
    }
    const selfClosing = tok.endsWith('/>');
    const body = tok.slice(1, selfClosing ? -2 : -1).trim();
    const space = body.search(/\s/);
    const nodeName = space < 0 ? body : body.slice(0, space);
    const attrs = new Map<string, string>();
    if (space >= 0) {
      const rest = body.slice(space);
      for (const m of rest.matchAll(/([a-zA-Z_][\w:-]*)="([^"]*)"/g)) attrs.set(m[1]!, m[2]!);
    }
    const node = {
      nodeName,
      nodeType: 1,
      childNodes: [] as FmiXmlNode[],
      attrs,
      getAttribute: (k: string) => attrs.get(k) ?? null,
    };
    if (stack.length) stack[stack.length - 1]!.childNodes.push(node);
    else root = node;
    if (!selfClosing) stack.push(node);
  }
  return root!;
}

const wasm = createWasmStepper();

describe('FMI 3.0 co-simulation export for vehicles, hydraulics, soil, fluid and soft bodies', () => {
  it('exports wheeled and tracked vehicles with soil, parses emitted XML, matches direct stepping and rolls back bit-identically', () => {
    const src = readFileSync(
      new URL('../../examples/mixed-vehicles.yaml', import.meta.url),
      'utf8'
    );
    const { scenario } = loadScenario(src, 'yaml');

    const model = exportFmi3Scenario(scenario, {
      modelIdentifier: 'MixedFleet',
      ports: [
        { name: 'carBody', body: 'road-car' },
        { name: 'tractorBody', body: 'field-tractor' },
        { name: 'car', controller: 'road' },
        { name: 'tractor', controller: 'field' },
      ],
    });

    // Emitted XML round-trips through PhysJS's own FMI 3.0 parser cleanly
    const parsed = parseFmi3Description(parseSimpleXml(model.modelDescriptionXml));
    expect(parsed.modelIdentifier).toBe('MixedFleet');
    expect(parsed.instantiationToken).toBe(model.description.instantiationToken);
    expect(parsed.variables.length).toBe(model.description.variables.length);
    expect(parsed.variables.find((v) => v.name === 'car.gear')?.type).toBe('Int32');
    expect(parsed.variables.find((v) => v.name === 'car.autoGear')?.type).toBe('Boolean');

    // Direct baseline for comparison
    const direct = createScenario(scenario);
    const directRoad = direct.controllers.get('road')!;
    const directField = direct.controllers.get('field')!;
    if (directRoad.type !== 'wheeled' || directField.type !== 'tracked')
      throw new Error('unexpected controller types');

    const unit = model.instantiate(step);
    const session = startFmi3(parsed, unit);
    const dt = 0.01;
    for (let i = 0; i < 6; i++) {
      session.advance(dt, {
        'car.throttle': 0.55,
        'car.steering': 0.15,
        'car.gear': 1,
        'car.autoGear': false,
        'tractor.throttle': 0.4,
        'tractor.steering': -0.2,
      });
      applyVehicle(
        direct.world,
        directRoad.vehicle,
        { throttle: 0.55, brake: 0, steering: 0.15, gear: 1 },
        dt
      );
      applyTrackedVehicle(
        direct.world,
        directField.vehicle,
        { throttle: 0.4, steering: -0.2, brake: 0, leftBrake: 0, rightBrake: 0 },
        dt,
        directField.soil
      );
      step(direct.world, dt);
    }

    const carPos = getPosition(direct.world, direct.bodies.get('road-car')!);
    const trPos = getPosition(direct.world, direct.bodies.get('field-tractor')!);
    expect(session.real('carBody.pos.z')).toBeCloseTo(carPos[2]!, 11);
    expect(session.real('tractorBody.pos.z')).toBeCloseTo(trPos[2]!, 11);
    expect(session.real('car.rpm')).toBeGreaterThan(700);
    expect(session.real('car.wheel0.normalLoad')).toBeGreaterThan(0);
    expect(session.real('tractor.left.normalLoad')).toBeGreaterThan(0);
    expect(session.real('tractor.right.distance')).not.toBe(0);

    // Rollback preserves both physics state and cached step telemetry bit-identically
    const snap = session.snapshot();
    const rpmBefore = session.real('car.rpm');
    session.advance(dt, { 'car.throttle': 0.9, 'tractor.throttle': 0.8 });
    const afterBytes = unit.getFmuState!();
    session.restore(snap);
    expect(session.real('car.rpm')).toBe(rpmBefore);
    session.advance(dt, { 'car.throttle': 0.9, 'tractor.throttle': 0.8 });
    expect(unit.getFmuState!()).toEqual(afterBytes);

    // Cross-backend WASM execution works identically
    const wasmSession = startFmi3(parsed, model.instantiate(wasm));
    wasmSession.advance(dt, { 'car.throttle': 0.55, 'tractor.throttle': 0.4 });
    expect(wasmSession.real('car.rpm')).toBeGreaterThan(0);
  });

  it('exports hydraulic actuators with shared rail, matches stepScenarioHydraulics and couples via stepFmiWorld', () => {
    const scenario: Scenario = {
      version: 1,
      world: { dims: 3, gravity: [0, 0, 0] },
      assets: [
        { id: 'base', body: { type: 'static' } },
        { id: 'piston', body: { type: 'dynamic', mass: 10, inertia: [1, 1, 1] } },
      ],
      instances: [
        { id: 'frame', asset: 'base', position: [0, 0, 0] },
        { id: 'ram', asset: 'piston', position: [1, 0, 0] },
      ],
      joints: [
        {
          id: 'guide',
          type: 'prismatic',
          bodyA: 'frame',
          bodyB: 'ram',
          anchorA: [0, 0, 0],
          anchorB: [-1, 0, 0],
          axis: [1, 0, 0],
        },
      ],
      hydraulics: [
        {
          id: 'cyl',
          bodyA: 'frame',
          bodyB: 'ram',
          anchorA: [0, 0, 0],
          anchorB: [0, 0, 0],
          referenceLength: 1,
          options: {
            supply: 12e6,
            tank: 1e5,
          },
          state: { spool: 0, pressures: [8e6, 2e6] },
        },
      ],
      hydraulicRail: {
        options: {
          volume: 0.01,
        },
        state: { pressure: 1e7, spool: 0 },
      },
    };

    const model = exportFmi3Scenario(scenario, {
      modelIdentifier: 'HydraulicActuator',
      ports: [
        { name: 'ram', body: 'ram', loads: true },
        { name: 'cyl', hydraulic: 'cyl' },
        { name: 'rail', rail: true },
      ],
    });
    const parsed = parseFmi3Description(parseSimpleXml(model.modelDescriptionXml));
    expect(model.modelDescriptionXml).toContain('<Unit name="Pa">');

    const unit = model.instantiate();
    const session = startFmi3(parsed, unit);
    const direct = createScenario(scenario);
    const dt = 0.005;

    // Initial state reads live pressures and stroke before stepping
    expect(session.real('cyl.stroke')).toBeCloseTo(0, 10);
    expect(session.real('cyl.pressure.piston')).toBeCloseTo(8e6, 5);
    expect(session.real('rail.pressure')).toBeCloseTo(1e7, 5);

    let lastDirectForce = 0;
    for (let i = 0; i < 8; i++) {
      session.advance(dt, { 'cyl.command': 0.8, 'rail.command': 0.5 });
      const rep = stepScenarioHydraulics(direct, { cyl: 0.8 }, dt, { railCommand: 0.5 });
      lastDirectForce = rep.results.get('cyl')!.force;
    }

    const directRamX = getPosition(direct.world, direct.bodies.get('ram')!)[0]!;
    expect(directRamX).toBeGreaterThan(1);
    expect(session.real('ram.pos.x')).toBeCloseTo(directRamX, 11);
    expect(session.real('cyl.stroke')).toBeCloseTo(directRamX - 1, 11);
    expect(session.real('cyl.force')).toBeCloseTo(lastDirectForce, 10);
    expect(session.real('rail.pressure')).toBeGreaterThan(1e5);

    // Cached force survives snapshot rollback bit-identically
    const snap = session.snapshot();
    const forceAtSnap = session.real('cyl.force');
    session.advance(dt, { 'cyl.command': -0.5, 'rail.command': 0 });
    session.restore(snap);
    expect(session.real('cyl.force')).toBe(forceAtSnap);

    // Works inside coupled stepFmiWorld and matches direct stepScenarioHydraulics
    const host = createWorld({ dims: 3 });
    host.time = session.time;
    stepFmiWorld(host, dt, [
      { session, inputs: { 'cyl.command': 0.6, 'rail.command': 0.3 }, bodies: [] },
    ]);
    stepScenarioHydraulics(direct, { cyl: 0.6 }, dt, { railCommand: 0.3 });
    expect(session.real('cyl.stroke')).toBeCloseTo(
      getPosition(direct.world, direct.bodies.get('ram')!)[0]! - 1,
      11
    );
  });

  it('exports ray vehicle, SCM soil with probes, SPH fluid coupling and soft bodies', () => {
    // 1. Standalone Soil with footprint and probes
    const soilScenario: Scenario = {
      version: 1,
      world: { dims: 3, gravity: [0, -9.81, 0] },
      assets: [
        {
          id: 'plate',
          body: { type: 'dynamic', mass: 80, inertia: [10, 10, 10] },
        },
      ],
      instances: [{ id: 'pad', asset: 'plate', position: [0, 0.02, 0] }],
      soils: [
        {
          id: 'bed',
          options: {
            origin: [-1, 0, -1],
            columns: 8,
            rows: 8,
            cellSize: 0.25,
            bekkerKc: 0,
            bekkerKphi: 120000,
            exponent: 1,
            elasticStiffness: 200000,
            cohesion: 1000,
            frictionAngle: 0.5,
            shearLength: 0.01,
          },
          loads: [{ body: 'pad', center: [0, -0.05, 0], width: 0.6, length: 0.6 }],
        },
      ],
    };
    const soilModel = exportFmi3Scenario(soilScenario, {
      modelIdentifier: 'SoilPlate',
      ports: [
        { name: 'pad', body: 'pad' },
        { name: 'bed', soil: 'bed', probes: [{ name: 'center', x: 0, z: 0 }] },
      ],
    });
    const soilParsed = parseFmi3Description(parseSimpleXml(soilModel.modelDescriptionXml));
    const soilSess = startFmi3(soilParsed, soilModel.instantiate());
    const directSoil = createScenario(soilScenario);
    const soilBinding = directSoil.soils.get('bed')!;
    for (let i = 0; i < 4; i++) {
      soilSess.advance(0.01);
      applySoil(directSoil.world, soilBinding.soil, soilBinding.loads, 0.01);
      step(directSoil.world, 0.01);
    }
    expect(soilSess.real('bed.totalNormalForce')).toBeGreaterThan(0);
    expect(soilSess.real('bed.maxSinkage')).toBeGreaterThan(0);
    expect(soilSess.real('bed.probe.center.sinkage')).toBeGreaterThan(0);
    expect(soilSess.read('bed.activeCells')).toBeGreaterThan(0);
    expect(soilSess.real('pad.pos.y')).toBeCloseTo(
      getPosition(directSoil.world, directSoil.bodies.get('pad')!)[1]!,
      11
    );

    // 2. Ray vehicle
    const rayScenario: Scenario = {
      version: 1,
      world: { dims: 3, gravity: [0, -9.81, 0] },
      assets: [
        {
          id: 'ground',
          body: { type: 'static' },
          colliders: [{ shape: { type: 'box', halfExtents: [20, 0.5, 20] }, density: 1 }],
        },
        {
          id: 'buggy',
          body: { type: 'dynamic', mass: 500, inertia: [200, 300, 200] },
        },
      ],
      instances: [
        { id: 'floor', asset: 'ground', position: [0, -0.5, 0] },
        { id: 'chassis', asset: 'buggy', position: [0, 0.6, 0] },
      ],
      controllers: [
        {
          id: 'ray',
          type: 'rayVehicle',
          chassis: 'chassis',
          options: {
            wheels: [
              {
                anchor: [-0.7, 0, 1],
                direction: [0, -1, 0],
                axle: [1, 0, 0],
                restLength: 0.4,
                radius: 0.3,
              },
              {
                anchor: [0.7, 0, 1],
                direction: [0, -1, 0],
                axle: [1, 0, 0],
                restLength: 0.4,
                radius: 0.3,
              },
              {
                anchor: [-0.7, 0, -1],
                direction: [0, -1, 0],
                axle: [1, 0, 0],
                restLength: 0.4,
                radius: 0.3,
              },
              {
                anchor: [0.7, 0, -1],
                direction: [0, -1, 0],
                axle: [1, 0, 0],
                restLength: 0.4,
                radius: 0.3,
              },
            ],
          },
        },
      ],
    };
    const rayModel = exportFmi3Scenario(rayScenario, {
      modelIdentifier: 'RayBuggy',
      ports: [
        { name: 'chassis', body: 'chassis' },
        { name: 'ray', controller: 'ray' },
      ],
    });
    const raySess = startFmi3(
      parseFmi3Description(parseSimpleXml(rayModel.modelDescriptionXml)),
      rayModel.instantiate()
    );
    raySess.advance(0.01, {
      'ray.wheel0.engineForce': 800,
      'ray.wheel1.engineForce': 800,
      'ray.wheel0.steering': 0.1,
    });
    expect(raySess.read('ray.wheel0.grounded')).toBe(true);
    expect(raySess.real('ray.wheel0.suspensionForce')).toBeGreaterThan(0);

    // 3. Soft body
    const softScenario: Scenario = {
      version: 1,
      world: { dims: 3, gravity: [0, -9.81, 0] },
      assets: [],
      instances: [],
      softBodies: [
        {
          id: 'ball',
          mesh: { type: 'sphere', center: [0, 1.5, 0], radius: 0.3, subdivisions: 0 },
          mass: 2,
        },
      ],
    };
    const softModel = exportFmi3Scenario(softScenario, {
      modelIdentifier: 'SoftBall',
      ports: [{ name: 'ball', softBody: 'ball' }],
    });
    const softUnit = softModel.instantiate();
    const softSess = startFmi3(
      parseFmi3Description(parseSimpleXml(softModel.modelDescriptionXml)),
      softUnit
    );
    const directSoft = createScenario(softScenario);
    const snapSoft = softSess.snapshot();
    softSess.advance(0.01);
    stepScenarioSoftBodies(directSoft, 0.01, { splitSkins: false, splitClusters: false });
    expect(softSess.real('ball.com.y')).toBeLessThan(1.5);
    expect(softSess.real('ball.kineticEnergy')).toBeGreaterThan(0);
    const softBytesAfter = softUnit.getFmuState!();
    softSess.restore(snapSoft);
    expect(softSess.real('ball.com.y')).toBeCloseTo(1.5, 10);
    softSess.advance(0.01);
    expect(softUnit.getFmuState!()).toEqual(softBytesAfter);

    // 4. SPH fluid coupling
    const fluidScenario: Scenario = {
      version: 1,
      world: { dims: 3, gravity: [0, -9.81, 0] },
      assets: [{ id: 'float', body: { type: 'dynamic', mass: 1, inertia: [0.2, 0.2, 0.2] } }],
      instances: [{ id: 'block', asset: 'float', position: [0, 0.25, 0] }],
      fluid: {
        options: {
          positions: [
            [-0.05, 0.05, 0],
            [0.05, 0.05, 0],
            [0, 0.05, 0.05],
          ],
          restDensity: 1000,
          particleMass: 0.1,
          radius: 0.2,
          stiffness: 20,
          viscosity: 0.01,
          gravity: [0, -9.81, 0],
          bounds: { min: [-0.5, 0, -0.5], max: [0.5, 1, 0.5] },
        },
        boundaries: [
          {
            body: 'block',
            markers: { type: 'points', points: [[0, -0.1, 0]] },
          },
        ],
      },
    };
    const fluidModel = exportFmi3Scenario(fluidScenario, {
      modelIdentifier: 'SphFloat',
      ports: [
        { name: 'block', body: 'block' },
        { name: 'sph', fluid: true },
      ],
    });
    const fluidSess = startFmi3(
      parseFmi3Description(parseSimpleXml(fluidModel.modelDescriptionXml)),
      fluidModel.instantiate()
    );
    const directFluid = createScenario(fluidScenario);
    fluidSess.advance(0.002);
    stepCoupledFluid(directFluid.fluid!, 0.002);
    expect(fluidSess.real('sph.time')).toBeCloseTo(0.002, 12);
    expect(fluidSess.real('block.pos.y')).toBeCloseTo(
      getPosition(directFluid.world, directFluid.bodies.get('block')!)[1]!,
      11
    );
  });

  it('enforces type checks, non-negative clocks, incompatibility guards and preserves Model Exchange restriction', () => {
    const src = readFileSync(
      new URL('../../examples/mixed-vehicles.yaml', import.meta.url),
      'utf8'
    );
    const { scenario } = loadScenario(src, 'yaml');

    // Model Exchange still rejects subsystem scenarios cleanly
    expect(() =>
      exportFmi3ModelExchange(scenario, {
        modelIdentifier: 'BadME',
        ports: [{ name: 'car', body: 'road-car' }],
      })
    ).toThrow(/standalone/);

    const model = exportFmi3Scenario(scenario, {
      modelIdentifier: 'TypeCheck',
      ports: [{ name: 'car', controller: 'road' }],
    });
    const unit = model.instantiate();
    // Tracked vehicle in scenario requires startTime >= 0
    expect(() => unit.enterInitializationMode(undefined, -1, 1)).toThrow(/initialization/);
    unit.enterInitializationMode(undefined, 0, 1);
    unit.exitInitializationMode();

    const gearRef = model.description.variables.find((v) => v.name === 'car.gear')!.reference;
    const autoRef = model.description.variables.find((v) => v.name === 'car.autoGear')!.reference;
    const throttleRef = model.description.variables.find(
      (v) => v.name === 'car.throttle'
    )!.reference;

    // Cross-type read/write rejections
    expect(() => unit.getFloat64(Uint32Array.of(gearRef))).toThrow(/read/);
    expect(() => unit.getInt32!(Uint32Array.of(throttleRef))).toThrow(/read/);
    expect(() => unit.getBoolean!(Uint32Array.of(gearRef))).toThrow(/read/);
    expect(() => unit.setFloat64(Uint32Array.of(gearRef), Float64Array.of(1))).toThrow(
      /assignment/
    );
    expect(() => unit.setInt32!(Uint32Array.of(autoRef), Int32Array.of(1))).toThrow(/assignment/);
    expect(() => unit.setBoolean!(Uint32Array.of(throttleRef), [true])).toThrow(/assignment/);

    // Missing/duplicate subsystem ports rejected
    expect(() =>
      exportFmi3Scenario(scenario, {
        modelIdentifier: 'Missing',
        ports: [{ name: 'c', controller: 'nope' }],
      })
    ).toThrow(/missing/);
    expect(() =>
      exportFmi3Scenario(scenario, {
        modelIdentifier: 'Dup',
        ports: [
          { name: 'c1', controller: 'road' },
          { name: 'c2', controller: 'road' },
        ],
      })
    ).toThrow(/duplicate/);
  });
});
