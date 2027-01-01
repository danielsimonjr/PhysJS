[PhysJS Reference](../../index.md) / [Multibody](index.md) / setMultibodyShaftClutch

# setMultibodyShaftClutch

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/scene-shafts.ts:73`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/scene-shafts.ts#L73)

**Usage**

```ts
setMultibodyShaftClutch(network, id, settings)
```

`setMultibodyShaftClutch(network, id, settings)` updates `torqueLimit` and/or `modulation` on a named clutch inside a `MultibodyShaftNetwork` between accepted steps.

## Import

```ts
import { setMultibodyShaftClutch } from '@danielsimonjr/physjs';
```

## Details

- Validates `network` via `shaftBinding` (`TypeError` for non-network objects), looks up `id` (`RangeError("unknown shaft clutch <id>")`), and delegates to `adjustClutch`.

### TypeScript signatures

```ts
function setMultibodyShaftClutch(network: MultibodyShaftNetwork, id: string, settings: ClutchSettings): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createMultibody, createMultibodyScene, createMultibodyShaftNetwork, createWorld, multibodyShaftNetworkState, setMultibodyShaftClutch } from '@danielsimonjr/physjs';
```

### Basic Examples

Update modulation and torque limit of a cross-tree clutch in a shaft network.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 1, inertia: [1, 1, 1], speed: 10 }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'hinge', axis: [0, 0, 1], origin: [2, 0, 0], center: [-0.5, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map([['a', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sc2 = createMultibodyScene(world, m2, new Map([['b', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const net = createMultibodyShaftNetwork(
  { in: { scene: sc1, link: 'a' }, out: { scene: sc2, link: 'b' } },
  { clutches: [{ id: 'c', ports: ['in', 'out'], torqueLimit: 30, modulation: 0 }] }
);
setMultibodyShaftClutch(net, 'c', { modulation: 0.8, torqueLimit: 60 });
const c = multibodyShaftNetworkState(net).clutches.get('c');
assert.equal(c.modulation, 0.8);
assert.deepEqual(c.limits, [-60, 60]);
console.log(c.modulation, JSON.stringify(c.limits));
```
**Out[1]=**
```text
0.8 [-60,60]
```

### Scope

Setting `modulation: 0` releases the clutch cleanly.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 1, inertia: [1, 1, 1], speed: 10 }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'hinge', axis: [0, 0, 1], origin: [2, 0, 0], center: [-0.5, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map([['a', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sc2 = createMultibodyScene(world, m2, new Map([['b', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const net = createMultibodyShaftNetwork(
  { in: { scene: sc1, link: 'a' }, out: { scene: sc2, link: 'b' } },
  { clutches: [{ id: 'c', ports: ['in', 'out'], torqueLimit: 30 }] }
);
setMultibodyShaftClutch(net, 'c', { modulation: 0 });
assert.equal(multibodyShaftNetworkState(net).clutches.get('c').status, 'released');
console.log(multibodyShaftNetworkState(net).clutches.get('c').status);
```
**Out[2]=**
```text
released
```

### Properties and Relations

Supports asymmetric one-way limits `[min, max]` containing zero.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 1, inertia: [1, 1, 1], speed: 10 }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'hinge', axis: [0, 0, 1], origin: [2, 0, 0], center: [-0.5, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map([['a', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sc2 = createMultibodyScene(world, m2, new Map([['b', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const net = createMultibodyShaftNetwork(
  { in: { scene: sc1, link: 'a' }, out: { scene: sc2, link: 'b' } },
  { clutches: [{ id: 'c', ports: ['in', 'out'], torqueLimit: 30 }] }
);
setMultibodyShaftClutch(net, 'c', { torqueLimit: [0, 45] });
assert.deepEqual(multibodyShaftNetworkState(net).clutches.get('c').limits, [0, 45]);
console.log(JSON.stringify(multibodyShaftNetworkState(net).clutches.get('c').limits));
```
**Out[3]=**
```text
[0,45]
```

### Possible Issues

Unknown clutch ID throws `RangeError`, and invalid network handle throws `TypeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 1, inertia: [1, 1, 1], speed: 10 }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'hinge', axis: [0, 0, 1], origin: [2, 0, 0], center: [-0.5, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map([['a', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sc2 = createMultibodyScene(world, m2, new Map([['b', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const net = createMultibodyShaftNetwork(
  { in: { scene: sc1, link: 'a' }, out: { scene: sc2, link: 'b' } },
  { clutches: [{ id: 'c', ports: ['in', 'out'], torqueLimit: 30 }] }
);
const errs = [];
for (const fn of [
  () => setMultibodyShaftClutch(net, 'missing', { modulation: 0 }),
  () => setMultibodyShaftClutch({}, 'c', { modulation: 0 })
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

See [`createMultibodyShaftNetwork`](createMultibodyShaftNetwork.md) and [`multibodyShaftNetworkState`](multibodyShaftNetworkState.md).

[`createMultibodyShaftNetwork`](createMultibodyShaftNetwork.md) · [`multibodyShaftNetworkState`](multibodyShaftNetworkState.md) · [`setMultibodyClutch`](setMultibodyClutch.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/scene-shafts.ts#L73`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/scene-shafts.ts#L73)

<!-- END GENERATED -->
