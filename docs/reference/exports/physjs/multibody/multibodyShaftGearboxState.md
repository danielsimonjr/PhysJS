[PhysJS Reference](../../index.md) / [Multibody](index.md) / multibodyShaftGearboxState

# multibodyShaftGearboxState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/model.ts:770`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/model.ts#L770)

**Usage**

```ts
multibodyShaftGearboxState(model, id)
```

`multibodyShaftGearboxState(model, id)` reads the live `ShaftGearboxState` (`enabled`, `selector`, `gear`, `ratio`, `target`, `phase`, `phaseTime`, `capacity`, `shiftCount`, `slipWork`, `slipSpeed`, `positions`, `speeds`, `impulses`, `torques`, plus `nominalCapacity` and `packs` when the gearbox has a thermal model) of a gearbox inside `model`.

## Import

```ts
import { multibodyShaftGearboxState } from '@danielsimonjr/physjs';
```

## Details

- Looks up `id` in `model.shaftGearboxes` (`RangeError("unknown shaft gearbox <id>")` otherwise) and samples live port coordinates from `model.position`/`model.velocity`.

### TypeScript signatures

```ts
function multibodyShaftGearboxState(m: Multibody, id: string): { enabled: boolean; selector: number | "auto"; gear: number; ratio: number; target: number; phase: "engaged" | "engaging" | "neutral" | "releasing" | "selecting" | "synchronizing"; phaseTime: number; capacity: number; nominalCapacity?: number; packs?: { temperature: number; wear: number; capacityFactor: number; availableLimits: [number, number]; generatedHeat: number; rejectedHeat: number; storedEnergy: number; gear: number; availableSynchronizerTorque: number; }[]; shiftCount: number; slipWork: number; slipSpeed: number; positions: number[]; speeds: number[]; impulses: number[]; torques: number[]; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createMultibody, multibodyShaftGearboxState, stepMultibody } from '@danielsimonjr/physjs';
```

### Basic Examples

Step an engaged 2:1 multibody shaft gearbox and verify locked speed ratio.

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
  shaftGearboxes: [{ id: 'gb', ports: ['s1', 's2', { fixed: true }], gears: [2, 1], torqueLimit: 80, synchronizerTorque: 30 }]
});
stepMultibody(m, 0.2);
const st = multibodyShaftGearboxState(m, 'gb');
assert.equal(st.phase, 'engaged');
assert.ok(Math.abs(st.speeds[0] - 2 * st.speeds[1]) < 1e-6);
console.log(st.phase, Number(st.speeds[0].toFixed(2)), Number(st.speeds[1].toFixed(2)));
```
**Out[1]=**
```text
engaged 8 4
```

### Scope

Before stepping, `slipSpeed` reflects live speed mismatch while `slipWork` is `0`.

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
  shaftGearboxes: [{ id: 'gb', ports: ['s1', 's2', { fixed: true }], gears: [2, 1], torqueLimit: 80, synchronizerTorque: 30 }]
});
const st = multibodyShaftGearboxState(m, 'gb');
assert.equal(st.slipSpeed, 10);
assert.equal(st.slipWork, 0);
console.log(st.slipSpeed, st.slipWork);
```
**Out[2]=**
```text
10 0
```

### Properties and Relations

Torques on `[input, output, case]` sum to zero.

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
  shaftGearboxes: [{ id: 'gb', ports: ['s1', 's2', { fixed: true }], gears: [2, 1], torqueLimit: 80, synchronizerTorque: 30 }]
});
stepMultibody(m, 0.1);
const st = multibodyShaftGearboxState(m, 'gb');
const sum = st.torques[0] + st.torques[1] + st.torques[2];
assert.ok(Math.abs(sum) < 1e-6);
console.log(Number(sum.toFixed(6)));
```
**Out[3]=**
```text
0
```

### Possible Issues

Querying an unknown gearbox ID throws `RangeError`.

**In[4]:=**
```ts
const m = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1] }] });
let errName = '';
try { multibodyShaftGearboxState(m, 'missing'); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`setMultibodyShaftGearbox`](setMultibodyShaftGearbox.md) and [`getShaftGearboxState`](../joints/getShaftGearboxState.md).

[`setMultibodyShaftGearbox`](setMultibodyShaftGearbox.md) · [`getShaftGearboxState`](../joints/getShaftGearboxState.md) · [`multibodyShaftNetworkState`](multibodyShaftNetworkState.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/model.ts#L770`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/model.ts#L770)

<!-- END GENERATED -->
