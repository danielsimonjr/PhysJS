[PhysJS Reference](../../index.md) / [Multibody](index.md) / setMultibodyShaftEngine

# setMultibodyShaftEngine

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/model.ts:753`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/model.ts#L753)

**Usage**

```ts
setMultibodyShaftEngine(model, id, command)
```

`setMultibodyShaftEngine(model, id, command)` updates `throttle`, `ignition`, and/or `starter` controls on a named shaft engine inside `model` for subsequent steps without resetting its manifold opening or firing latch.

## Import

```ts
import { setMultibodyShaftEngine } from '@danielsimonjr/physjs';
```

## Details

- Looks up `id` in `model.shaftEngines` (`RangeError("unknown shaft engine <id>")` otherwise) and calls `adjustShaftEngine`, rejecting invalid `throttle` (`[0, 1]`), non-boolean flags, unknown keys, or `starter: true` without a governor.

### TypeScript signatures

```ts
function setMultibodyShaftEngine(m: Multibody, id: string, command: ShaftEngineCommand): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createMultibody, multibodyShaftEngineState, setMultibodyShaftEngine, stepMultibody } from '@danielsimonjr/physjs';
```

### Basic Examples

Open throttle on a multibody shaft engine and step to verify combustion torque.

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
  shaftEngines: [{ id: 'eng', ports: ['s2', { fixed: true }], torqueCurve: [[0, 40], [100, 40]] }]
});
setMultibodyShaftEngine(m, 'eng', { throttle: 0.5 });
stepMultibody(m, 0.1);
const st = multibodyShaftEngineState(m, 'eng');
assert.ok(Math.abs(st.combustionTorque - 20) < 1e-6);
console.log(Number(st.combustionTorque.toFixed(1)), Number(st.relativeSpeed.toFixed(1)));
```
**Out[1]=**
```text
20 2
```

### Scope

Cutting `ignition: false` stops combustion torque while retaining `throttle`.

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
  shaftEngines: [{ id: 'eng', ports: ['s2', { fixed: true }], torqueCurve: [[0, 40], [100, 40]], throttle: 0.8 }]
});
setMultibodyShaftEngine(m, 'eng', { ignition: false });
stepMultibody(m, 0.1);
const st = multibodyShaftEngineState(m, 'eng');
assert.equal(st.combustionTorque, 0);
assert.equal(st.command.throttle, 0.8);
console.log(st.combustionTorque, st.command.throttle);
```
**Out[2]=**
```text
0 0.8
```

### Properties and Relations

Leaves shaft velocities unchanged until the next `stepMultibody`.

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
  shaftEngines: [{ id: 'eng', ports: ['s2', { fixed: true }], torqueCurve: [[0, 40], [100, 40]] }]
});
setMultibodyShaftEngine(m, 'eng', { throttle: 1 });
assert.equal(m.velocity[1], 0);
console.log(m.velocity[1]);
```
**Out[3]=**
```text
0
```

### Possible Issues

Unknown engine ID or `throttle > 1` throws `RangeError`; unknown keys throw `TypeError`.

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
  shaftEngines: [{ id: 'eng', ports: ['s2', { fixed: true }], torqueCurve: [[0, 40], [100, 40]] }]
});
const errs = [];
for (const fn of [
  () => setMultibodyShaftEngine(m, 'missing', { throttle: 0.5 }),
  () => setMultibodyShaftEngine(m, 'eng', { throttle: 2 }),
  () => setMultibodyShaftEngine(m, 'eng', { boost: 1 })
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError', 'TypeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError","TypeError"]
```

## See Also

See [`multibodyShaftEngineState`](multibodyShaftEngineState.md) and [`setMultibodyShaftNetworkEngine`](setMultibodyShaftNetworkEngine.md).

[`multibodyShaftEngineState`](multibodyShaftEngineState.md) · [`setMultibodyShaftNetworkEngine`](setMultibodyShaftNetworkEngine.md) · [`setShaftEngine`](../joints/setShaftEngine.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/model.ts#L753`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/model.ts#L753)

<!-- END GENERATED -->
