[PhysJS Reference](../../index.md) / [Multibody](index.md) / multibodyTorqueConverterState

# multibodyTorqueConverterState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/model.ts:629`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/multibody/model.ts#L629)

**Usage**

```ts
multibodyTorqueConverterState(model, id)
```

`multibodyTorqueConverterState(model, id)` reads the live hydrodynamic map evaluation (`speedRatio`, `slippage`, `reverseFlow`, `wrongImpellerDirection`, `capacityFactor`, `torqueRatio`, `flowTorques`, `powerLoss`), `enabled`, port `positions`/`speeds`, last-step `impulses`/`torques`, and optional oil `thermal` telemetry of a torque converter inside `model`.

## Import

```ts
import { multibodyTorqueConverterState } from '@danielsimonjr/physjs';
```

## Details

- Looks up `id` in `model.torqueConverters` (`RangeError("unknown torque converter <id>")` otherwise) and calls `converterState` using live link coordinates.

### TypeScript signatures

```ts
function multibodyTorqueConverterState(m: Multibody, id: string): TorqueConverterState
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createMultibody, multibodyTorqueConverterState, stepMultibody } from '@danielsimonjr/physjs';
```

### Basic Examples

Read torque converter transfer from a spinning pump link to a stationary turbine link.

**In[1]:=**
```ts
const makeShafts = (extra = {}) => createMultibody({
  gravity: [0, 0, 0],
  links: [
    { id: 's1', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1], speed: 10 },
    { id: 's2', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1], speed: 0 }
  ],
  ...extra
});
const m = makeShafts({
  torqueConverters: [{
    id: 'tc', ports: ['s1', 's2', { fixed: true }],
    capacityFactor: [[0, 0.1], [1, 0.05]],
    torqueRatio: [[0, 2.0], [1, 1.0]]
  }]
});
stepMultibody(m, 0.1);
const st = multibodyTorqueConverterState(m, 'tc');
assert.ok(st.speeds[1] > 0 && st.torques[1] > 0);
console.log(st.speeds[1] > 0, st.torques[1] > 0);
```
**Out[1]=**
```text
true true
```

### Scope

Before stepping, `flowTorques` already evaluates the hydrodynamic map while applied `torques` are zero.

**In[2]:=**
```ts
const makeShafts = (extra = {}) => createMultibody({
  gravity: [0, 0, 0],
  links: [
    { id: 's1', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1], speed: 10 },
    { id: 's2', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1], speed: 0 }
  ],
  ...extra
});
const m = makeShafts({
  torqueConverters: [{
    id: 'tc', ports: ['s1', 's2', { fixed: true }],
    capacityFactor: [[0, 0.1], [1, 0.05]],
    torqueRatio: [[0, 2.0], [1, 1.0]]
  }]
});
const st = multibodyTorqueConverterState(m, 'tc');
assert.ok(st.flowTorques[1] > 0 && st.torques[1] === 0);
console.log(st.flowTorques[1] > 0, st.torques[1]);
```
**Out[2]=**
```text
true 0
```

### Properties and Relations

Applied converter torques on `[pump, turbine, stator]` sum to zero.

**In[3]:=**
```ts
const makeShafts = (extra = {}) => createMultibody({
  gravity: [0, 0, 0],
  links: [
    { id: 's1', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1], speed: 10 },
    { id: 's2', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1], speed: 0 }
  ],
  ...extra
});
const m = makeShafts({
  torqueConverters: [{
    id: 'tc', ports: ['s1', 's2', { fixed: true }],
    capacityFactor: [[0, 0.1], [1, 0.05]],
    torqueRatio: [[0, 2.0], [1, 1.0]]
  }]
});
stepMultibody(m, 0.1);
const st = multibodyTorqueConverterState(m, 'tc');
const sum = st.torques[0] + st.torques[1] + st.torques[2];
assert.ok(Math.abs(sum) < 1e-9);
console.log(Number(sum.toFixed(6)));
```
**Out[3]=**
```text
0
```

### Possible Issues

Unknown converter ID throws `RangeError`.

**In[4]:=**
```ts
const arm = createMultibody({
  gravity: [0, -10, 0],
  links: [{
    id: 'link1', type: 'hinge', axis: [0, 0, 1],
    origin: [0, 0, 0], center: [1, 0, 0],
    mass: 2, inertia: [0.5, 0.5, 1]
  }]
});
let errName = '';
try { multibodyTorqueConverterState(arm, 'missing'); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`getTorqueConverterState`](../joints/getTorqueConverterState.md) and [`evaluateTorqueConverter`](../joints/evaluateTorqueConverter.md).

[`getTorqueConverterState`](../joints/getTorqueConverterState.md) · [`evaluateTorqueConverter`](../joints/evaluateTorqueConverter.md) · [`multibodyShaftNetworkState`](multibodyShaftNetworkState.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/model.ts#L629`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/multibody/model.ts#L629)

<!-- END GENERATED -->
