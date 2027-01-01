[PhysJS Reference](../../index.md) / [Multibody](index.md) / multibodyClutchState

# multibodyClutchState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/model.ts:621`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/multibody/model.ts#L621)

**Usage**

```ts
multibodyClutchState(model, id)
```

`multibodyClutchState(model, id)` reads the live `ClutchState` (`status`, `limits`, `modulation`, `slipAngle`, `slipSpeed`, `positions`, `speeds`, `impulses`, `torques`, and optional `thermal`) of a named clutch inside `model`.

## Import

```ts
import { multibodyClutchState } from '@danielsimonjr/physjs';
```

## Details

- Looks up `id` in `model.clutches` (`RangeError("unknown clutch <id>")` otherwise) and samples live port coordinates from `model.position`/`model.velocity`.

### TypeScript signatures

```ts
function multibodyClutchState(m: Multibody, id: string): ClutchState
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createMultibody, multibodyClutchState, stepMultibody } from '@danielsimonjr/physjs';
```

### Basic Examples

Read slipping torque and status on a multibody clutch after one step.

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
const m = makeShafts({ clutches: [{ id: 'c', ports: ['s1', 's2'], torqueLimit: 10 }] });
stepMultibody(m, 0.1);
const st = multibodyClutchState(m, 'c');
assert.equal(st.status, 'slipping');
assert.ok(Math.abs(st.torques[0] - (-10)) < 1e-6);
console.log(st.status, Number(st.torques[0].toFixed(2)), Number(st.torques[1].toFixed(2)));
```
**Out[1]=**
```text
slipping -10 10
```

### Scope

Supports grounded brake clutches (`{ fixed: true }`) reporting `[shaft, 0]` speeds.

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
const m = makeShafts({ clutches: [{ id: 'brk', ports: ['s1', { fixed: true }], torqueLimit: 20 }] });
stepMultibody(m, 0.1);
const st = multibodyClutchState(m, 'brk');
assert.equal(st.speeds[1], 0);
assert.ok(Math.abs(st.speeds[0] - 8) < 1e-6);
console.log(Number(st.speeds[0].toFixed(2)), st.speeds[1]);
```
**Out[2]=**
```text
8 0
```

### Properties and Relations

Port reaction torques sum to zero (`torques[0] + torques[1] === 0`).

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
const m = makeShafts({ clutches: [{ id: 'c', ports: ['s1', 's2'], torqueLimit: 15 }] });
stepMultibody(m, 0.1);
const st = multibodyClutchState(m, 'c');
assert.ok(Math.abs(st.torques[0] + st.torques[1]) < 1e-12);
console.log(Number((st.torques[0] + st.torques[1]).toFixed(6)));
```
**Out[3]=**
```text
0
```

### Possible Issues

Querying an unknown clutch ID throws `RangeError`.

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
try { multibodyClutchState(arm, 'missing'); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`setMultibodyClutch`](setMultibodyClutch.md) and [`getClutchState`](../joints/getClutchState.md) for rigid-world clutches.

[`setMultibodyClutch`](setMultibodyClutch.md) · [`getClutchState`](../joints/getClutchState.md) · [`multibodyShaftNetworkState`](multibodyShaftNetworkState.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/model.ts#L621`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/multibody/model.ts#L621)

<!-- END GENERATED -->
