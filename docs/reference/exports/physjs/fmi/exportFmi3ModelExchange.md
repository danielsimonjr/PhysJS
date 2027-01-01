[PhysJS Reference](../../index.md) / [FMI](index.md) / exportFmi3ModelExchange

# exportFmi3ModelExchange

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/fmi/export-exchange.ts:41`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/fmi/export-exchange.ts#L41)

**Usage**

```ts
exportFmi3ModelExchange(scenario, options)
```

`exportFmi3ModelExchange(scenario, options)` compiles smooth, independent rigid bodies and reduced tree mechanisms into a host-owned FMI 3.0 Model Exchange FMU returning `{ description, modelDescriptionXml, instantiate }`.

## Import

```ts
import { exportFmi3ModelExchange } from '@danielsimonjr/physjs';
```

## Details

- Requires a standalone rigid or reduced scenario (subsystems raise `TypeError('FMI export requires a standalone rigid or reduced scenario')`) with no joints, no axis locks, and at most one body carrying colliders (`TypeError('model exchange requires independent bodies without locks, joints or collision pairs')`), plus at least one moving body or reduced link (`TypeError('expected at least one moving body or link')`). Static bodies are skipped; disabled or `kinematic-position` bodies throw `TypeError`, and dynamic bodies require positive principal inertia moments (`RangeError`).
- Reduced mechanisms reject cross-mechanism constraints or shaft networks (`TypeError`), joint stops, backlash mimics, shaft engines/gearboxes/clutches/torque converters, meshing/bearing planetaries, and cone/twist-limited spherical joints (`TypeError`), as well as initially inconsistent loop closures or planetaries (`RangeError`).
- Each moving rigid body contributes 6 continuous states in 2-D (`state<k>.x`, `.y`, `.angle` in rad, `.vx`, `.vy`, `.wz`) or 13 in 3-D (`state<k>.x`, `.y`, `.z`, scalar-first unit quaternion `.qw`, `.qx`, `.qy`, `.qz` with half-angle radians convention, `.vx`, `.vy`, `.vz`, `.wx`, `.wy`, `.wz`), paired with contiguous `rate<k>.*` variables. Reduced mechanisms append `stateTree<i>.link<j>` states (`.angle`/`.omega`, `.distance`/`.speed`, or `.qw .qx .qy .qz` with `.wx .wy .wz` plus `.x .y .z`/`.vx .vy .vz` for floating bases).
- Derivative evaluation is stage-pure (depends only on supplied `(time, x, inputs)`): in 3-D `dq/dt = 0.5 * ([0, w] * q)` retains the host quaternion norm for off-manifold Runge-Kutta stages, includes damping and world gyroscopic torque when `world.integrator !== 'semi-implicit-euler'`, and applies held marker wrenches via `applyForceAtPoint` + `applyTorque`.
- `description` sets `mode: 'ModelExchange'`, `variableStep: true`, `eventIndicators: 0`, `needsCompletedStep: false`, and appends `'-ME'` to `instantiationToken`. `instantiate()` enforces the FMI 3.0 phase machine (`new`, `initializing`, `event`, `continuous`, `ended`) and supports `'ME1:'`-prefixed `getFmuState`/`setFmuState` serialization. Pair with `startFmi3ModelExchange`.

### TypeScript signatures

```ts
function exportFmi3ModelExchange(scenario: Scenario, options: Fmi3ExportOptions): { description: Fmi3ExchangeDescription; modelDescriptionXml: string; instantiate: () => Fmi3ModelExchange; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { exportFmi3ModelExchange, exportFmi3Scenario, startFmi3ModelExchange } from '@danielsimonjr/physjs';
```

### Basic Examples

Export a 2-D dynamic body as Model Exchange, inspect its 6 continuous states, and integrate free fall plus a held 4 N force and 2 N.m torque via `startFmi3ModelExchange`.

**In[1]:=**
```ts
const model = exportFmi3ModelExchange(
  {
    version: 1,
    world: { dims: 2, gravity: [0, -9.8] },
    assets: [{ id: 'load', body: { type: 'dynamic', mass: 2, inertia: [4] } }],
    instances: [{ id: 'wheel', asset: 'load' }],
  },
  { modelIdentifier: 'Spinner', ports: [{ name: 'rim', body: 'wheel', loads: true }] }
);
const session = startFmi3ModelExchange(model.description, model.instantiate(), { maxStep: 0.005 });
session.advance(0.05);
const y1 = session.real('rim.pos.y');
session.advance(0.05, { 'rim.force.x': 4, 'rim.torque.z': 2 });
const vx = session.real('rim.pos_dt.x');
assert.equal(model.description.mode, 'ModelExchange');
assert.equal(model.description.continuousStateCount, 6);
assert.ok(Math.abs(y1 - (-0.01225)) < 1e-6);
assert.ok(Math.abs(vx - 0.1) < 1e-6);
console.log(model.description.continuousStateCount, y1.toFixed(5), vx.toFixed(4));
```
**Out[1]=**
```text
6 -0.01225 0.1000
```

### Scope

In 3-D, a dynamic body contributes 13 states (including scalar-first `qw..qz`) while static bodies are skipped; reduced mechanisms expose their joint coordinates and velocities.

**In[2]:=**
```ts
const rigid3 = exportFmi3ModelExchange(
  {
    version: 1,
    world: { dims: 3, gravity: [0, 0, 0] },
    assets: [
      { id: 'load', body: { type: 'dynamic', mass: 2, inertia: [2, 3, 4] } },
      { id: 'anchor', body: { type: 'static' } },
    ],
    instances: [{ id: 'pin', asset: 'anchor' }, { id: 'wheel', asset: 'load' }],
  },
  { modelIdentifier: 'Spinner3', ports: [{ name: 'rim', body: 'wheel', loads: true }] }
);
const tree = exportFmi3ModelExchange(
  {
    version: 1,
    world: { dims: 3, gravity: [0, -9.81, 0] },
    assets: [],
    instances: [],
    reduced: {
      mechanisms: [{
        id: 'rig',
        model: {
          links: [
            { id: 'cart', type: 'prismatic', axis: [1, 0, 0], mass: 3, inertia: [1, 1, 1] },
            { id: 'bob', type: 'revolute', parent: 'cart', mass: 2, inertia: [0.3, 0.3, 0.3], center: [0, -0.6, 0] },
          ],
        },
      }],
    },
  },
  { modelIdentifier: 'Cart', ports: [{ name: 'rail', mechanism: 'rig', link: 'cart' }] }
);
assert.equal(rigid3.description.continuousStateCount, 13);
assert.equal(tree.description.continuousStateCount, 4);
assert.deepEqual(tree.description.continuousStates, ['stateTree1.link1.distance', 'stateTree1.link2.angle', 'stateTree1.link1.speed', 'stateTree1.link2.omega']);
console.log(rigid3.description.continuousStateCount, tree.description.continuousStateCount);
```
**Out[2]=**
```text
13 4
```

### Properties and Relations

Derivative probes are stage-pure, and serialized `'ME1:'` checkpoints transfer time, phase, and inputs between instances while rejecting co-simulation state bytes.

**In[3]:=**
```ts
const scene = {
  version: 1,
  world: { dims: 2, gravity: [0, -9.8] },
  assets: [{ id: 'load', body: { type: 'dynamic', mass: 2, inertia: [4] } }],
  instances: [{ id: 'wheel', asset: 'load' }],
};
const opts = { modelIdentifier: 'Spinner', ports: [{ name: 'rim', body: 'wheel', loads: true }] };
const me = exportFmi3ModelExchange(scene, opts);
const u1 = me.instantiate();
u1.enterInitializationMode(undefined, 1, undefined);
u1.exitInitializationMode();
const fx = me.description.variables.find((v) => v.name === 'rim.force.x').reference;
u1.setFloat64(Uint32Array.of(fx), Float64Array.of(5));
const u2 = me.instantiate();
u2.setFmuState(u1.getFmuState());
const foreign = exportFmi3Scenario(scene, opts).instantiate().getFmuState();
let badMsg = '';
try { u1.setFmuState(foreign); } catch (e) { badMsg = e.name + ': ' + e.message; }
assert.equal(u2.getFloat64(Uint32Array.of(fx))[0], 5);
assert.equal(u2.getFloat64(Uint32Array.of(0))[0], 1);
assert.equal(badMsg, 'RangeError: incompatible model exchange state');
console.log(u2.getFloat64(Uint32Array.of(fx))[0], badMsg);
```
**Out[3]=**
```text
5 RangeError: incompatible model exchange state
```

### Possible Issues

Axis locks, static-only worlds, reduced joint limits, and wrong phase transitions throw before mutating state.

**In[4]:=**
```ts
const errs = [];
for (const fn of [
  () => exportFmi3ModelExchange({ version: 1, world: { dims: 2, gravity: [0, 0] }, assets: [{ id: 'a', body: { type: 'dynamic', mass: 1, inertia: [1] }, axisLocks: { translation: [false, true] } }], instances: [{ id: 'b', asset: 'a' }] }, { modelIdentifier: 'M', ports: [{ name: 'p', body: 'b' }] }),
  () => exportFmi3ModelExchange({ version: 1, world: { dims: 3, gravity: [0, 0, 0] }, assets: [{ id: 's', body: { type: 'static' } }], instances: [{ id: 'w', asset: 's' }] }, { modelIdentifier: 'M', ports: [{ name: 'p', body: 'w' }] }),
  () => exportFmi3ModelExchange({ version: 1, world: { dims: 3, gravity: [0, 0, 0] }, assets: [], instances: [], reduced: { mechanisms: [{ id: 'r', model: { links: [{ id: 'a', type: 'revolute', mass: 1, inertia: [1, 1, 1], limits: [-1, 1] }] } }] } }, { modelIdentifier: 'M', ports: [{ name: 'p', mechanism: 'r', link: 'a' }] }),
]) {
  try { fn(); } catch (e) { errs.push(e.name + ': ' + e.message); }
}
assert.deepEqual(errs, [
  'TypeError: model exchange requires independent bodies without locks, joints or collision pairs',
  'TypeError: expected at least one moving body or link',
  'TypeError: model exchange cannot advance joint stops, backlash or shaft devices',
]);
console.log(errs.length, errs[1]);
```
**Out[4]=**
```text
3 TypeError: expected at least one moving body or link
```

## See Also

See [`startFmi3ModelExchange`](startFmi3ModelExchange.md) to integrate the exported FMU, [`exportFmi3Scenario`](exportFmi3Scenario.md) for the CoSimulation export sibling, and [`parseFmi3ModelExchangeDescription`](parseFmi3ModelExchangeDescription.md) for parsing Model Exchange XML.

[`startFmi3ModelExchange`](startFmi3ModelExchange.md) · [`exportFmi3Scenario`](exportFmi3Scenario.md) · [`parseFmi3ModelExchangeDescription`](parseFmi3ModelExchangeDescription.md) · [`readChronoFmiMovingFrame`](readChronoFmiMovingFrame.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/export-exchange.ts#L41`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/fmi/export-exchange.ts#L41)

<!-- END GENERATED -->
