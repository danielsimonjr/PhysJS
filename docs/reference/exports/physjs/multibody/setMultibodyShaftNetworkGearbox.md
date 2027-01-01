[PhysJS Reference](../../index.md) / [Multibody](index.md) / setMultibodyShaftNetworkGearbox

# setMultibodyShaftNetworkGearbox

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/scene-shafts.ts:92`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/scene-shafts.ts#L92)

**Usage**

```ts
setMultibodyShaftNetworkGearbox(network, id, selector)
```

`setMultibodyShaftNetworkGearbox(network, id, selector)` queues the next gear selection (`"auto"`, `-1`, `0`, or `1..gears.length`) on a named shaft gearbox inside a `MultibodyShaftNetwork`.

## Import

```ts
import { setMultibodyShaftNetworkGearbox } from '@danielsimonjr/physjs';
```

## Details

- Validates `network` via `shaftBinding` (`TypeError`), looks up `id` in `devices.shaftGearboxes` (`RangeError("unknown shaft gearbox <id>")`), and delegates to `adjustGearbox`.

### TypeScript signatures

```ts
function setMultibodyShaftNetworkGearbox(network: MultibodyShaftNetwork, id: string, selector: ShaftGearSelector): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createMultibody, createMultibodyScene, createMultibodyShaftNetwork, createWorld, multibodyShaftNetworkState, setMultibodyShaftNetworkGearbox, stepMultibodyScenes } from '@danielsimonjr/physjs';
```

### Basic Examples

Shift a cross-tree shaft gearbox to neutral (`0`) and verify its phase after stepping.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 1, inertia: [1, 1, 1], speed: 10 }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'hinge', axis: [0, 0, 1], origin: [2, 0, 0], center: [-0.5, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map([['a', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sc2 = createMultibodyScene(world, m2, new Map([['b', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const net = createMultibodyShaftNetwork(
  { in: { scene: sc1, link: 'a' }, out: { scene: sc2, link: 'b' } },
  { shaftGearboxes: [{ id: 'gb', ports: ['in', 'out', { fixed: true }], gears: [2, 1], torqueLimit: 80, synchronizerTorque: 30 }] }
);
setMultibodyShaftNetworkGearbox(net, 'gb', 0);
stepMultibodyScenes([sc1, sc2], 0.05, { shaftNetwork: net });
const gb = multibodyShaftNetworkState(net).shaftGearboxes.get('gb');
assert.equal(gb.phase, 'neutral');
assert.equal(gb.gear, 0);
console.log(gb.phase, gb.gear);
```
**Out[1]=**
```text
neutral 0
```

### Scope

Select second gear (`2`) on a 2-speed network gearbox.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 1, inertia: [1, 1, 1], speed: 10 }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'hinge', axis: [0, 0, 1], origin: [2, 0, 0], center: [-0.5, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map([['a', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sc2 = createMultibodyScene(world, m2, new Map([['b', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const net = createMultibodyShaftNetwork(
  { in: { scene: sc1, link: 'a' }, out: { scene: sc2, link: 'b' } },
  { shaftGearboxes: [{ id: 'gb', ports: ['in', 'out', { fixed: true }], gears: [2, 1], torqueLimit: 80, synchronizerTorque: 30 }] }
);
setMultibodyShaftNetworkGearbox(net, 'gb', 2);
assert.equal(multibodyShaftNetworkState(net).shaftGearboxes.get('gb').selector, 2);
console.log(multibodyShaftNetworkState(net).shaftGearboxes.get('gb').selector);
```
**Out[2]=**
```text
2
```

### Properties and Relations

Selecting the current gear is an idempotent no-op.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 1, inertia: [1, 1, 1], speed: 10 }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'hinge', axis: [0, 0, 1], origin: [2, 0, 0], center: [-0.5, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map([['a', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sc2 = createMultibodyScene(world, m2, new Map([['b', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const net = createMultibodyShaftNetwork(
  { in: { scene: sc1, link: 'a' }, out: { scene: sc2, link: 'b' } },
  { shaftGearboxes: [{ id: 'gb', ports: ['in', 'out', { fixed: true }], gears: [2, 1], torqueLimit: 80, synchronizerTorque: 30 }] }
);
setMultibodyShaftNetworkGearbox(net, 'gb', 1);
assert.equal(multibodyShaftNetworkState(net).shaftGearboxes.get('gb').gear, 1);
console.log(multibodyShaftNetworkState(net).shaftGearboxes.get('gb').gear);
```
**Out[3]=**
```text
1
```

### Possible Issues

Unavailable gear or unknown gearbox ID throws `RangeError`; invalid network handle throws `TypeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 1, inertia: [1, 1, 1], speed: 10 }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'hinge', axis: [0, 0, 1], origin: [2, 0, 0], center: [-0.5, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map([['a', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sc2 = createMultibodyScene(world, m2, new Map([['b', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const net = createMultibodyShaftNetwork(
  { in: { scene: sc1, link: 'a' }, out: { scene: sc2, link: 'b' } },
  { shaftGearboxes: [{ id: 'gb', ports: ['in', 'out', { fixed: true }], gears: [2, 1], torqueLimit: 80, synchronizerTorque: 30 }] }
);
const errs = [];
for (const fn of [
  () => setMultibodyShaftNetworkGearbox(net, 'gb', 4),
  () => setMultibodyShaftNetworkGearbox(net, 'missing', 1),
  () => setMultibodyShaftNetworkGearbox({}, 'gb', 1)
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

See [`createMultibodyShaftNetwork`](createMultibodyShaftNetwork.md), [`multibodyShaftNetworkState`](multibodyShaftNetworkState.md), and [`setMultibodyShaftGearbox`](setMultibodyShaftGearbox.md).

[`createMultibodyShaftNetwork`](createMultibodyShaftNetwork.md) · [`multibodyShaftNetworkState`](multibodyShaftNetworkState.md) · [`setMultibodyShaftGearbox`](setMultibodyShaftGearbox.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/scene-shafts.ts#L92`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/scene-shafts.ts#L92)

<!-- END GENERATED -->
