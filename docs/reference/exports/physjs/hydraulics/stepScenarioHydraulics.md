[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / stepScenarioHydraulics

# stepScenarioHydraulics

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/hydraulic-step.ts:304`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/hydraulic-step.ts#L304)

**Usage**

```ts
stepScenarioHydraulics(scene, commands, dt, options?)
```

`stepScenarioHydraulics(scene, commands, dt, options?)` advances all named hydraulic cylinders, links, supply rail, and rotary machines of a loaded `LoadedScenario` in one coupled implicit rigid step, persisting updated hydraulic states in place on success.

## Import

```ts
import { stepScenarioHydraulics } from '@danielsimonjr/physjs';
```

## Details

- Resolves `scene.hydraulics`, `scene.scenario.hydraulicLinks`, `scene.scenario.hydraulicMachines`, and `scene.hydraulicRail` into a `stepHydraulicWorld` call. Every cylinder ID in `scene.hydraulics` must appear in `commands` (including `0` for closed valves; missing IDs throw `RangeError('missing hydraulic command <id>')`, unknown keys throw `TypeError`).
- `options` accepts `forceTolerance` (default `1e-7` N), `torqueTolerance` (default `1e-9` N.m), `maxIterations` (default `16`), `advance` (default `step`), `railCommand` (required iff `scene.hydraulicRail` is defined, else `RangeError('rail command must match the presence of a hydraulic rail')`), and `machineSettings` (per-step `[-1, 1]` displacement overrides keyed by machine ID).
- On success, writes `output.next` back to each `scene.hydraulics` binding and `report.rail.next` back to `scene.hydraulicRail.state`, and returns `{ iterations, evaluations, residual, links, results, rail?, machines?, torqueResidual? }` where `results` and `machines` are `Map`s keyed by scenario ID.
- On any validation or convergence failure, `scene.world` and all stored hydraulic/rail states remain untouched.

### TypeScript signatures

```ts
function stepScenarioHydraulics(scene: LoadedScenario, commands: Readonly<Record<string, number>>, dt: number, options?: ScenarioHydraulicSolveOptions): { iterations: number; evaluations: number; residual: number; torqueResidual?: number; links: HydraulicLinkReport[]; rail?: HydraulicRailReport; results: Map<string, { force: number; cushion: number; flows: number[]; reliefFlows: number[]; reliefPower: number; pressureRates: number[]; spoolRate: number; cavitating?: boolean[]; linkInflows: number[]; next: { spool: number; pressures: number[]; }; stroke: number; speed: number; terminalSpeed: number; forceOnB: number[]; }>; machines?: Map<string, { speed: number; displacement: number; pressureDrop: number; flow: number; leakageFlow: number; torque: number; shaftPower: number; hydraulicPower: number; leakagePower: number; dragPower: number; appliedTorque: number; torqueOnB: number[]; terminalSpeed: number; }>; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { loadScenario, stepScenarioHydraulics } from '@danielsimonjr/physjs';
```

### Basic Examples

Step a scenario with one hydraulic ram pressing a 1000 kg sled and verify convergence, the impulse balance, and the persisted state.

**In[1]:=**
```ts
const spec = {
  version: 1,
  world: { dims: 2, gravity: [0, 0] },
  assets: [
    { id: 'wall', body: { type: 'static' } },
    { id: 'sled', body: { type: 'dynamic', mass: 1000, inertia: [100] } },
  ],
  instances: [{ id: 'wall', asset: 'wall' }, { id: 'sled', asset: 'sled', position: [0.5, 0] }],
  hydraulics: [{
    id: 'ram', bodyA: 'wall', bodyB: 'sled', anchorA: [0, 0], anchorB: [0, 0], referenceLength: 0.5,
    options: { supply: 12e6, tank: 1e5 }, state: { spool: 0, pressures: [7e6, 2e6] },
  }],
};
const scene = loadScenario(JSON.stringify(spec), 'json');
const out = stepScenarioHydraulics(scene, { ram: 0 }, 0.001);
const r = out.results.get('ram');
assert.ok(out.residual < 1e-7);
assert.ok(Math.abs(1000 * r.speed - 0.001 * r.forceOnB[0]) < 1e-9);
assert.equal(scene.hydraulics.get('ram').state, r.next);
assert.equal(scene.world.steps, 1);
console.log(r.force.toFixed(0), out.iterations, scene.world.steps);
```
**Out[1]=**
```text
23530 2 1
```

### Scope

Step a scenario with two rotary machines on a shared supply rail (no cylinders), applying `machineSettings` overrides.

**In[2]:=**
```ts
const spec = {
  version: 1,
  world: { dims: 2, gravity: [0, 0] },
  assets: [
    { id: 'case', body: { type: 'static' } },
    { id: 'drive', body: { type: 'dynamic', mass: 1, inertia: [0.03] } },
    { id: 'driven', body: { type: 'dynamic', mass: 1, inertia: [0.05] } },
  ],
  instances: [
    { id: 'frame', asset: 'case' },
    { id: 'input', asset: 'drive', position: [-1, 0], angularVelocity: [100] },
    { id: 'output', asset: 'driven', position: [1, 0] },
  ],
  joints: [
    { id: 'inputPort', type: 'revolute', bodyA: 'frame', bodyB: 'input', anchorA: [-1, 0] },
    { id: 'outputPort', type: 'revolute', bodyA: 'frame', bodyB: 'output', anchorA: [1, 0] },
  ],
  hydraulicRail: { options: { volume: 4e-4, bulk: 2.5e8, tank: 1e5, supply: 12e6 }, state: { spool: 0, pressure: 5.1e6 } },
  hydraulicMachines: [
    { id: 'pump', shaft: 'inputPort', options: { displacement: 4e-6, leakage: 5e-12, damping: 0.02 } },
    { id: 'motor', shaft: 'outputPort', options: { displacement: 6e-6, setting: -1, leakage: 1e-11, damping: 0.03 } },
  ],
};
const scene = loadScenario(JSON.stringify(spec), 'json');
const out = stepScenarioHydraulics(scene, {}, 0.001, { railCommand: 0, machineSettings: { pump: 1, motor: -1 } });
assert.equal(out.results.size, 0);
assert.equal(out.machines.get('pump').displacement, 4e-6);
assert.equal(out.machines.get('motor').displacement, -6e-6);
assert.ok(out.torqueResidual <= 1e-9);
assert.equal(scene.hydraulicRail.state, out.rail.next);
console.log([...out.machines.keys()].join(','), out.rail.next.pressure.toFixed(0));
```
**Out[2]=**
```text
pump,motor 5297043
```

### Properties and Relations

Successive calls automatically resume from the persisted `next` state written into `scene.hydraulics`.

**In[3]:=**
```ts
const spec = {
  version: 1,
  world: { dims: 2, gravity: [0, 0] },
  assets: [{ id: 'wall', body: { type: 'static' } }, { id: 'sled', body: { type: 'dynamic', mass: 1000, inertia: [100] } }],
  instances: [{ id: 'wall', asset: 'wall' }, { id: 'sled', asset: 'sled', position: [0.5, 0] }],
  hydraulics: [{ id: 'ram', bodyA: 'wall', bodyB: 'sled', anchorA: [0, 0], anchorB: [0, 0], referenceLength: 0.5, options: { supply: 12e6, tank: 1e5 }, state: { spool: 0, pressures: [7e6, 2e6] } }],
};
const scene = loadScenario(JSON.stringify(spec), 'json');
const s1 = stepScenarioHydraulics(scene, { ram: 0 }, 0.001).results.get('ram');
const s2 = stepScenarioHydraulics(scene, { ram: 0 }, 0.001).results.get('ram');
assert.equal(scene.world.steps, 2);
assert.ok(s2.stroke > s1.stroke);
assert.ok(s2.next.pressures[0] < s1.next.pressures[0]);
console.log(scene.world.steps, s2.stroke > s1.stroke);
```
**Out[3]=**
```text
2 true
```

### Possible Issues

Missing commands, mismatched `railCommand`, or an exhausted iteration budget throw without mutating `scene`.

**In[4]:=**
```ts
const spec = {
  version: 1,
  world: { dims: 2, gravity: [0, 0] },
  assets: [{ id: 'wall', body: { type: 'static' } }, { id: 'sled', body: { type: 'dynamic', mass: 1000, inertia: [100] } }],
  instances: [{ id: 'wall', asset: 'wall' }, { id: 'sled', asset: 'sled', position: [0.5, 0] }],
  hydraulics: [{ id: 'ram', bodyA: 'wall', bodyB: 'sled', anchorA: [0, 0], anchorB: [0, 0], referenceLength: 0.5, options: { supply: 12e6, tank: 1e5 }, state: { spool: 0, pressures: [7e6, 2e6] } }],
};
const scene = loadScenario(JSON.stringify(spec), 'json');
const errs = [];
for (const [cmd, opts] of [
  [{}, undefined],
  [{ ram: 0 }, { railCommand: 0 }],
  [{ ram: 0.75 }, { maxIterations: 1, forceTolerance: 1e-14 }],
]) {
  try { stepScenarioHydraulics(scene, cmd, 0.001, opts); } catch (e) { errs.push(e.name + ': ' + e.message); }
}
assert.deepEqual(errs, [
  'RangeError: missing hydraulic command ram',
  'RangeError: rail command must match the presence of a hydraulic rail',
  'RangeError: hydraulic iteration limit exceeded',
]);
assert.equal(scene.world.steps, 0);
assert.equal(scene.hydraulics.get('ram').state.pressures[0], 7e6);
console.log(errs.length, scene.world.steps);
```
**Out[4]=**
```text
3 0
```

## See Also

See [`stepHydraulicWorld`](stepHydraulicWorld.md) for the underlying coupled solver, [`loadScenario`](../scenarios/loadScenario.md) for loading a scenario, and [`stepHydraulicNetwork`](stepHydraulicNetwork.md) for prescribed-motion fluid networks.

[`stepHydraulicWorld`](stepHydraulicWorld.md) · [`loadScenario`](../scenarios/loadScenario.md) · [`stepHydraulicNetwork`](stepHydraulicNetwork.md) · [`hydraulicMachineResponse`](hydraulicMachineResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulic-step.ts#L304`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/hydraulic-step.ts#L304)

<!-- END GENERATED -->
