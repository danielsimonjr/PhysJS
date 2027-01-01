[PhysJS Reference](../../index.md) / [Multibody](index.md) / setMultibodyClutch

# setMultibodyClutch

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/model.ts:726`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/model.ts#L726)

**Usage**

```ts
setMultibodyClutch(model, id, settings)
```

`setMultibodyClutch(model, id, settings)` updates `torqueLimit` and/or `modulation` on a named clutch inside `model` for subsequent steps without altering shaft angles or speeds.

## Import

```ts
import { setMultibodyClutch } from '@danielsimonjr/physjs';
```

## Details

- Looks up `id` in `model.clutches` (`RangeError("unknown clutch <id>")` otherwise) and delegates to `adjustClutch`, rejecting unknown keys and wrong types with `TypeError` and invalid torque bounds (a negative magnitude, or a `[min, max]` that excludes zero) with `RangeError`.
- A finite `modulation` outside `[0, 1]` is clamped, not rejected. A change to the settings zeroes the recorded clutch impulses and torques.

### TypeScript signatures

```ts
function setMultibodyClutch(m: Multibody, id: string, settings: ClutchSettings): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createMultibody, multibodyClutchState, setMultibodyClutch, stepMultibody } from '@danielsimonjr/physjs';
```

### Basic Examples

Engage a previously released multibody clutch and step to synchronize both shafts.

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
const m = makeShafts({ clutches: [{ id: 'c', ports: ['s1', 's2'], torqueLimit: 40, modulation: 0 }] });
setMultibodyClutch(m, 'c', { modulation: 1 });
stepMultibody(m, 0.2);
const st = multibodyClutchState(m, 'c');
assert.equal(st.status, 'locked');
assert.ok(Math.abs(st.speeds[0] - 5) < 1e-6);
console.log(st.status, Number(st.speeds[0].toFixed(2)));
```
**Out[1]=**
```text
locked 5
```

### Scope

Update both `torqueLimit` (symmetric or asymmetric `[min, max]`) and `modulation`.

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
const m = makeShafts({ clutches: [{ id: 'c', ports: ['s1', 's2'], torqueLimit: 20 }] });
setMultibodyClutch(m, 'c', { torqueLimit: [0, 50], modulation: 0.5 });
const st = multibodyClutchState(m, 'c');
assert.deepEqual(st.limits, [0, 50]);
assert.equal(st.modulation, 0.5);
console.log(JSON.stringify(st.limits), st.modulation);
```
**Out[2]=**
```text
[0,50] 0.5
```

### Properties and Relations

Leaves shaft velocities untouched until `stepMultibody` runs.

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
const m = makeShafts({ clutches: [{ id: 'c', ports: ['s1', 's2'], torqueLimit: 20, modulation: 0 }] });
setMultibodyClutch(m, 'c', { modulation: 1 });
assert.equal(m.velocity[0], 10);
assert.equal(m.velocity[1], 0);
console.log(m.velocity[0], m.velocity[1]);
```
**Out[3]=**
```text
10 0
```

### Possible Issues

Unknown clutch ID throws `RangeError`, and unknown settings keys throw `TypeError`.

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
const m = makeShafts({ clutches: [{ id: 'c', ports: ['s1', 's2'], torqueLimit: 20 }] });
const errs = [];
for (const fn of [
  () => setMultibodyClutch(m, 'missing', { modulation: 0 }),
  () => setMultibodyClutch(m, 'c', { bad: 1 })
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'TypeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","TypeError"]
```

## See Also

See [`multibodyClutchState`](multibodyClutchState.md) and [`setMultibodyShaftClutch`](setMultibodyShaftClutch.md) for cross-tree shaft networks.

[`multibodyClutchState`](multibodyClutchState.md) · [`setMultibodyShaftClutch`](setMultibodyShaftClutch.md) · [`setClutch`](../joints/setClutch.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/model.ts#L726`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/model.ts#L726)

<!-- END GENERATED -->
