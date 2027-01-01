[PhysJS Reference](../../index.md) / [FMI](index.md) / exportFmi3Scenario

# exportFmi3Scenario

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/fmi/export.ts:239`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/fmi/export.ts#L239)

**Usage**

```ts
exportFmi3Scenario(scenario, options)
```

`exportFmi3Scenario(scenario, options)` compiles a rigid, reduced-multibody, or subsystem (vehicle, controller, hydraulic, hydraulic-rail, soil, fluid, soft-body) `Scenario` into a reusable FMI 3.0 CoSimulation model with a frozen description, `modelDescriptionXml`, and an `instantiate` factory.

## Import

```ts
import { exportFmi3Scenario } from '@danielsimonjr/physjs';
```

## Details

- `options.modelIdentifier` must match `/^[a-zA-Z_]\w*$/` and `options.ports` must be non-empty (`TypeError('expected a valid FMI model identifier and at least one port')`). Frame ports bind either an enabled body (`body`) or a reduced mechanism link (`mechanism` + `link`), never both (`TypeError('ambiguous FMI marker')`); `loads: true` on a body port requires a `'dynamic'` body (`TypeError('FMI loads require a dynamic body')`). Subsystem ports bind scenario controllers, hydraulics, hydraulic rails, soils, fluids, or soft bodies (`prepareFmi3Export` is called with `allowSubsystems = true`).
- The frozen `description` starts with independent `time` (reference `0`, unit `'s'`). Each body/link frame port adds 14 continuous `Float64` outputs (`<name>.pos.x|y|z` in `m`, `<name>.rot.e0..e3` dimensionless scalar-first `[w, x, y, z]` unit quaternion, `[cos(theta/2), sin(theta/2) * axis]` with `theta` in radians, `<name>.pos_dt.x|y|z` in `m/s`, `<name>.rot_dt.e0..e3` in `1/s`), plus optional `loads` inputs (`force.x|y` + `torque.z` in 2-D, or all 6 in 3-D). Subsystem ports append their declared `Float64`, `Int32`, and `Boolean` variables.
- `instantiate(advance?)` creates an independent `Fmi3Instance` (with optional custom rigid stepper `advance`, default `step`). Every `doStep(time, dt)` advances from the instance's current time by one step on a trial copy and commits atomically; on body ports, non-zero held loads apply forces at marker points (`applyForceAtPoint`) and torques (`applyTorque`) while zero loads do not wake sleeping bodies; mechanism-link ports apply their loads as mechanism efforts.
- `getFmuState()` and `setFmuState(bytes)` serialize the phase, held inputs, and world/scenario snapshot under a header bound to `modelIdentifier`, world checksum, and port/subsystem signature (`PhysJS-FMI3-1:` for rigid/reduced, `PhysJS-FMI3-2:` for subsystem scenarios). Incompatible state bytes throw `RangeError('incompatible exported FMI state')` without mutating the instance.

### TypeScript signatures

```ts
function exportFmi3Scenario(scenario: Scenario, options: Fmi3ExportOptions): { description: Fmi3Description; modelDescriptionXml: string; instantiate: (advance?: typeof step) => Fmi3Instance; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { exportFmi3Scenario, readChronoFmiMovingFrame, startFmi3, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Compile a 2-D rigid scenario with one loadable port, step it through `startFmi3`, and verify velocity and time.

**In[1]:=**
```ts
const model = exportFmi3Scenario(
  {
    version: 1,
    world: { dims: 2, gravity: [0, 0] },
    assets: [{ id: 'load', body: { type: 'dynamic', mass: 2, inertia: [3] } }],
    instances: [{ id: 'wheel', asset: 'load' }],
  },
  { modelIdentifier: 'Spinner', ports: [{ name: 'hub', body: 'wheel', loads: true }] }
);
const session = startFmi3(model.description, model.instantiate(step));
session.advance(0.1, { 'hub.force.y': 6, 'hub.torque.z': 9 });
const frame = readChronoFmiMovingFrame(session, 'hub');
assert.equal(model.description.variables.length, 18);
assert.ok(Math.abs(frame.linearVelocity[1] - 0.3) < 1e-12);
assert.ok(Math.abs(frame.angularVelocity[2] - 0.3) < 1e-12);
console.log(model.description.variables.length, frame.linearVelocity[1].toFixed(2), frame.angularVelocity[2].toFixed(2));
```
**Out[1]=**
```text
18 0.30 0.30
```

### Scope

Multiple instances from one compiled model run independently, and reduced mechanism link ports expose the same 14 moving-frame outputs.

**In[2]:=**
```ts
const model = exportFmi3Scenario(
  {
    version: 1,
    world: { dims: 3, gravity: [0, 0, 0] },
    assets: [],
    instances: [],
    reduced: {
      mechanisms: [{ id: 'axle', model: { gravity: [0, 0, 0], links: [{ id: 'rotor', type: 'revolute', mass: 2, inertia: [3, 3, 3] }] } }],
    },
  },
  { modelIdentifier: 'Rig', ports: [{ name: 'drive', mechanism: 'axle', link: 'rotor' }] }
);
const a = startFmi3(model.description, model.instantiate(step), { startTime: 2 });
const b = startFmi3(model.description, model.instantiate(step), { startTime: 5 });
a.advance(0.1);
assert.equal(model.description.variables.length, 15);
assert.equal(a.time, 2.1);
assert.equal(b.time, 5);
console.log(model.description.variables.length, a.time, b.time);
```
**Out[2]=**
```text
15 2.1 5
```

### Properties and Relations

`modelDescriptionXml` emits `<CoSimulation>` with 14 `<Output>` rows per frame port and no `<ContinuousStateDerivative>` rows; serialized state transfers between instances.

**In[3]:=**
```ts
const model = exportFmi3Scenario(
  {
    version: 1,
    world: { dims: 2, gravity: [0, 0] },
    assets: [{ id: 'load', body: { type: 'dynamic', mass: 2, inertia: [3] } }],
    instances: [{ id: 'wheel', asset: 'load' }],
  },
  { modelIdentifier: 'Spinner', ports: [{ name: 'hub', body: 'wheel', loads: true }] }
);
const xml = model.modelDescriptionXml;
const outputs = (xml.match(/<Output /g) ?? []).length;
const derivs = (xml.match(/<ContinuousStateDerivative /g) ?? []).length;
const u1 = model.instantiate();
const u2 = model.instantiate();
u1.enterInitializationMode(undefined, 1, undefined);
const fx = model.description.variables.find((v) => v.name === 'hub.force.x').reference;
u1.setFloat64(Uint32Array.of(fx), Float64Array.of(5));
u2.setFmuState(u1.getFmuState());
const restoredFx = u2.getFloat64(Uint32Array.of(fx))[0];
assert.equal(outputs, 14);
assert.equal(derivs, 0);
assert.equal(restoredFx, 5);
console.log(outputs, derivs, restoredFx);
```
**Out[3]=**
```text
14 0 5
```

### Possible Issues

Invalid identifiers, missing bodies, loads on static bodies, and cross-layout `setFmuState` bytes throw without corrupting the instance.

**In[4]:=**
```ts
const scene = {
  version: 1,
  world: { dims: 2, gravity: [0, 0] },
  assets: [{ id: 'load', body: { type: 'dynamic', mass: 2, inertia: [3] } }],
  instances: [{ id: 'wheel', asset: 'load' }],
};
const errs = [];
for (const fn of [
  () => exportFmi3Scenario(scene, { modelIdentifier: 'x/y', ports: [{ name: 'hub', body: 'wheel' }] }),
  () => exportFmi3Scenario(scene, { modelIdentifier: 'S', ports: [{ name: 'hub', body: 'ghost' }] }),
  () => exportFmi3Scenario({ ...scene, assets: [{ id: 'load', body: { type: 'static' } }] }, { modelIdentifier: 'S', ports: [{ name: 'hub', body: 'wheel', loads: true }] }),
]) {
  try { fn(); } catch (e) { errs.push(e.name + ': ' + e.message); }
}
const m1 = exportFmi3Scenario(scene, { modelIdentifier: 'S', ports: [{ name: 'hub', body: 'wheel' }] });
const m2 = exportFmi3Scenario(scene, { modelIdentifier: 'S', ports: [{ name: 'tip', body: 'wheel' }] });
try { m1.instantiate().setFmuState(m2.instantiate().getFmuState()); } catch (e) { errs.push(e.name + ': ' + e.message); }
assert.deepEqual(errs, [
  'TypeError: expected a valid FMI model identifier and at least one port',
  'RangeError: missing or disabled FMI body ghost',
  'TypeError: FMI loads require a dynamic body',
  'RangeError: incompatible exported FMI state',
]);
console.log(errs.length, errs[3]);
```
**Out[4]=**
```text
4 RangeError: incompatible exported FMI state
```

## See Also

See [`startFmi3`](startFmi3.md) to drive an exported co-simulation instance, [`exportFmi3ModelExchange`](exportFmi3ModelExchange.md) for Model Exchange export, and [`readChronoFmiMovingFrame`](readChronoFmiMovingFrame.md) to decode exported moving-frame ports.

[`startFmi3`](startFmi3.md) · [`exportFmi3ModelExchange`](exportFmi3ModelExchange.md) · [`readChronoFmiMovingFrame`](readChronoFmiMovingFrame.md) · [`fmiBodyFrame`](fmiBodyFrame.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/export.ts#L239`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/fmi/export.ts#L239)

<!-- END GENERATED -->
