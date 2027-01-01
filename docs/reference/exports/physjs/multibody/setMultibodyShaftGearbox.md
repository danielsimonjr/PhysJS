[PhysJS Reference](../../index.md) / [Multibody](index.md) / setMultibodyShaftGearbox

# setMultibodyShaftGearbox

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/model.ts:767`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/model.ts#L767)

**Usage**

```ts
setMultibodyShaftGearbox(model, id, selector)
```

`setMultibodyShaftGearbox(model, id, selector)` queues the next gear selection (`"auto"`, `-1`, `0`, or `1..gears.length`) on a named shaft gearbox inside `model`.

## Import

```ts
import { setMultibodyShaftGearbox } from '@danielsimonjr/physjs';
```

## Details

- Looks up `id` in `model.shaftGearboxes` (`RangeError("unknown shaft gearbox <id>")` otherwise) and calls `adjustGearbox`, validating `selector` against configured `gears`, `reverseRatio`, and `shiftBands`.

### TypeScript signatures

```ts
function setMultibodyShaftGearbox(m: Multibody, id: string, selector: ShaftGearSelector): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createMultibody, multibodyShaftGearboxState, setMultibodyShaftGearbox, stepMultibody } from '@danielsimonjr/physjs';
```

### Basic Examples

Shift a multibody shaft gearbox into neutral (`0`) and then into second gear (`2`).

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
  shaftGearboxes: [{ id: 'gb', ports: ['s1', 's2', { fixed: true }], gears: [3, 1.5], torqueLimit: 80, synchronizerTorque: 30 }]
});
setMultibodyShaftGearbox(m, 'gb', 0);
stepMultibody(m, 0.05);
const neutral = multibodyShaftGearboxState(m, 'gb').phase;
setMultibodyShaftGearbox(m, 'gb', 2);
assert.equal(neutral, 'neutral');
assert.equal(multibodyShaftGearboxState(m, 'gb').selector, 2);
console.log(neutral, multibodyShaftGearboxState(m, 'gb').selector);
```
**Out[1]=**
```text
neutral 2
```

### Scope

Supports `"auto"` when `shiftBands` are defined and `-1` when `reverseRatio` is defined.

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
  shaftGearboxes: [{
    id: 'gb', ports: ['s1', 's2', { fixed: true }],
    gears: [3, 1.5], reverseRatio: 3.2, shiftBands: [[10, 30], [12, 45]],
    torqueLimit: 80, synchronizerTorque: 30
  }]
});
setMultibodyShaftGearbox(m, 'gb', -1);
const rev = multibodyShaftGearboxState(m, 'gb').selector;
setMultibodyShaftGearbox(m, 'gb', 'auto');
assert.equal(rev, -1);
assert.equal(multibodyShaftGearboxState(m, 'gb').selector, 'auto');
console.log(rev, multibodyShaftGearboxState(m, 'gb').selector);
```
**Out[2]=**
```text
-1 auto
```

### Properties and Relations

Changing selector does not mutate shaft speeds until the next `stepMultibody`.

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
  shaftGearboxes: [{ id: 'gb', ports: ['s1', 's2', { fixed: true }], gears: [3, 1.5], torqueLimit: 80, synchronizerTorque: 30 }]
});
setMultibodyShaftGearbox(m, 'gb', 2);
assert.equal(m.velocity[0], 10);
assert.equal(m.velocity[1], 0);
console.log(m.velocity[0], m.velocity[1]);
```
**Out[3]=**
```text
10 0
```

### Possible Issues

Out-of-range gear or unknown gearbox ID throws `RangeError`.

**In[4]:=**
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
  shaftGearboxes: [{ id: 'gb', ports: ['s1', 's2', { fixed: true }], gears: [3, 1.5], torqueLimit: 80, synchronizerTorque: 30 }]
});
const errs = [];
for (const fn of [
  () => setMultibodyShaftGearbox(m, 'gb', 5),
  () => setMultibodyShaftGearbox(m, 'missing', 1)
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError"]
```

## See Also

See [`multibodyShaftGearboxState`](multibodyShaftGearboxState.md) and [`setMultibodyShaftNetworkGearbox`](setMultibodyShaftNetworkGearbox.md).

[`multibodyShaftGearboxState`](multibodyShaftGearboxState.md) · [`setMultibodyShaftNetworkGearbox`](setMultibodyShaftNetworkGearbox.md) · [`setShaftGearbox`](../joints/setShaftGearbox.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/model.ts#L767`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/model.ts#L767)

<!-- END GENERATED -->
