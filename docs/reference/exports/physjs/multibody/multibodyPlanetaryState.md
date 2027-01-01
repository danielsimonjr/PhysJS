[PhysJS Reference](../../index.md) / [Multibody](index.md) / multibodyPlanetaryState

# multibodyPlanetaryState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/loops.ts:322`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/loops.ts#L322)

**Usage**

```ts
multibodyPlanetaryState(model, id)
```

`multibodyPlanetaryState(model, id)` reads the live `PlanetaryState` (ratios, assembly `phase`, phase `error`, residual `speed`, port `positions`/`speeds`/`impulses`/`torques`, and optional `mesh`/`bearings`) of a planetary gearset inside `model`.

## Import

```ts
import { multibodyPlanetaryState } from '@danielsimonjr/physjs';
```

## Details

- Looks up `id` in `model.planetaries` (`RangeError("unknown planetary <id>")` otherwise) and samples live coordinates directly from `model.position` and `model.velocity`.

### TypeScript signatures

```ts
function multibodyPlanetaryState(m: Multibody, id: string): PlanetaryState
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createMultibody, multibodyPlanetaryState, stepMultibody } from '@danielsimonjr/physjs';
```

### Basic Examples

Inspect an internal open differential inside a 3-shaft multibody after one step.

**In[1]:=**
```ts
const m = createMultibody({
  gravity: [0, 0, 0],
  links: [
    { id: 'c', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1], speed: 4 },
    { id: 'l', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1] },
    { id: 'r', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1] }
  ],
  planetaries: [{ id: 'diff', ports: ['c', 'l', 'r'] }]
});
stepMultibody(m, 0.1);
const st = multibodyPlanetaryState(m, 'diff');
assert.deepEqual(st.ratios, [-2, 1, 1]);
assert.ok(Math.abs(st.speed) < 1e-9);
console.log(JSON.stringify(st.ratios), Number(st.speed.toFixed(6)) + 0);
```
**Out[1]=**
```text
[-2,1,1] 0
```

### Scope

Includes `mesh` and `bearings` sub-objects when configured on the planetary descriptor.

**In[2]:=**
```ts
const m = createMultibody({
  gravity: [0, 0, 0],
  links: [
    { id: 'c', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1], speed: 2 },
    { id: 'l', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1] },
    { id: 'r', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1] }
  ],
  planetaries: [{ id: 'diff', ports: ['c', 'l', 'r'], mesh: { stiffness: 300, damping: 3 }, bearingDamping: [0.1, 0.1] }]
});
stepMultibody(m, 0.05);
const st = multibodyPlanetaryState(m, 'diff');
assert.ok(st.mesh !== undefined && st.bearings !== undefined);
console.log(st.mesh !== undefined, st.bearings !== undefined);
```
**Out[2]=**
```text
true true
```

### Properties and Relations

Reaction torques across the three ports sum to zero.

**In[3]:=**
```ts
const m = createMultibody({
  gravity: [0, 0, 0],
  links: [
    { id: 'c', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1], speed: 6 },
    { id: 'l', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1] },
    { id: 'r', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1] }
  ],
  planetaries: [{ id: 'diff', ports: ['c', 'l', 'r'] }]
});
stepMultibody(m, 0.1);
const st = multibodyPlanetaryState(m, 'diff');
const sum = st.torques[0] + st.torques[1] + st.torques[2];
assert.ok(Math.abs(sum) < 1e-9);
console.log(Number(sum.toFixed(6)));
```
**Out[3]=**
```text
0
```

### Possible Issues

Unknown planetary ID throws `RangeError`.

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
try { multibodyPlanetaryState(arm, 'missing'); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`getPlanetaryState`](../joints/getPlanetaryState.md) for rigid-world planetaries and [`multibodyShaftNetworkState`](multibodyShaftNetworkState.md) for cross-tree networks.

[`getPlanetaryState`](../joints/getPlanetaryState.md) · [`multibodyShaftNetworkState`](multibodyShaftNetworkState.md) · [`multibodyClutchState`](multibodyClutchState.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/loops.ts#L322`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/loops.ts#L322)

<!-- END GENERATED -->
