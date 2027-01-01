[PhysJS Reference](../../index.md) / [Multibody](index.md) / createMultibodyShaftNetwork

# createMultibodyShaftNetwork

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/scene-shafts.ts:25`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/multibody/scene-shafts.ts#L25)

**Usage**

```ts
createMultibodyShaftNetwork(ports, devices)
```

`createMultibodyShaftNetwork(ports, devices)` binds named 1-DOF rotary links across one or more `MultibodyScene` mechanisms in a common `world` to massless shaft devices (`planetaries`, `clutches`, `torqueConverters`, `shaftEngines`, `shaftGearboxes`), returning a frozen `MultibodyShaftNetwork` for `stepMultibodyScenes`.

## Import

```ts
import { createMultibodyShaftNetwork } from '@danielsimonjr/physjs';
```

## Details

- `ports` maps non-empty port names to `{ scene, link }` where each `link` must be a unique 1-DOF rotary (`hinge`/`revolute`) link in a shared `world`.
- `devices` accepts `planetaries`, `clutches`, `torqueConverters`, `shaftEngines`, and `shaftGearboxes` referencing those port names or `{ fixed: true }`. Assembly locks planetary tooth phases from current coordinates.
- Throws `RangeError` for non-rotary links, duplicate bindings, cross-world scenes, unknown port names, or an empty device set, and `TypeError` for an empty port name or an invalid `scene`.

### TypeScript signatures

```ts
function createMultibodyShaftNetwork(ports: Readonly<Record<string, { readonly scene: MultibodyScene; readonly link: string; }>>, devices: MultibodyShaftDevices): MultibodyShaftNetwork
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createMultibody, createMultibodyScene, createMultibodyShaftNetwork, createWorld, multibodyShaftNetworkState, stepMultibodyScenes } from '@danielsimonjr/physjs';
```

### Basic Examples

Couple two separate multibody scenes across a shared dry-friction clutch and synchronize their speeds.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 1, inertia: [1, 1, 1], speed: 10 }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'hinge', axis: [0, 0, 1], origin: [2, 0, 0], center: [-0.5, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map([['a', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sc2 = createMultibodyScene(world, m2, new Map([['b', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const net = createMultibodyShaftNetwork(
  { in: { scene: sc1, link: 'a' }, out: { scene: sc2, link: 'b' } },
  { clutches: [{ id: 'c', ports: ['in', 'out'], torqueLimit: 40 }] }
);
stepMultibodyScenes([sc1, sc2], 0.2, { shaftNetwork: net });
const st = multibodyShaftNetworkState(net);
assert.equal(st.clutches.get('c').status, 'locked');
assert.ok(Math.abs(m1.velocity[0] - m2.velocity[0]) < 1e-6);
console.log(st.clutches.get('c').status, Number(m1.velocity[0].toFixed(2)));
```
**Out[1]=**
```text
locked 5
```

### Scope

Combine a shaft engine and a shaft gearbox in one network.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 1, inertia: [1, 1, 1], speed: 10 }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'hinge', axis: [0, 0, 1], origin: [2, 0, 0], center: [-0.5, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map([['a', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sc2 = createMultibodyScene(world, m2, new Map([['b', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const net = createMultibodyShaftNetwork(
  { in: { scene: sc1, link: 'a' }, out: { scene: sc2, link: 'b' } },
  {
    shaftEngines: [{ id: 'eng', ports: ['in', { fixed: true }], torqueCurve: [[0, 30], [100, 30]], throttle: 0.5 }],
    shaftGearboxes: [{ id: 'gb', ports: ['in', 'out', { fixed: true }], gears: [2, 1], torqueLimit: 60, synchronizerTorque: 20 }]
  }
);
const st = multibodyShaftNetworkState(net);
assert.equal(st.shaftEngines.size, 1);
assert.equal(st.shaftGearboxes.size, 1);
console.log(st.shaftEngines.size, st.shaftGearboxes.size);
```
**Out[2]=**
```text
1 1
```

### Properties and Relations

The returned `MultibodyShaftNetwork` handle is frozen.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 1, inertia: [1, 1, 1], speed: 10 }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'hinge', axis: [0, 0, 1], origin: [2, 0, 0], center: [-0.5, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map([['a', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sc2 = createMultibodyScene(world, m2, new Map([['b', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const net = createMultibodyShaftNetwork(
  { in: { scene: sc1, link: 'a' } },
  { clutches: [{ id: 'brk', ports: ['in', { fixed: true }], torqueLimit: 10 }] }
);
assert.equal(Object.isFrozen(net), true);
console.log(Object.isFrozen(net));
```
**Out[3]=**
```text
true
```

### Possible Issues

Empty device set, duplicate link binding, or non-rotary link throws `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 1, inertia: [1, 1, 1], speed: 10 }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'hinge', axis: [0, 0, 1], origin: [2, 0, 0], center: [-0.5, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map([['a', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sc2 = createMultibodyScene(world, m2, new Map([['b', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const mPris = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'p', type: 'prismatic', axis: [1, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const scPris = createMultibodyScene(world, mPris, new Map());
const errs = [];
for (const fn of [
  () => createMultibodyShaftNetwork({ in: { scene: sc1, link: 'a' } }, {}),
  () => createMultibodyShaftNetwork({ p1: { scene: sc1, link: 'a' }, p2: { scene: sc1, link: 'a' } }, { clutches: [{ id: 'c', ports: ['p1', 'p2'], torqueLimit: 10 }] }),
  () => createMultibodyShaftNetwork({ p: { scene: scPris, link: 'p' } }, { clutches: [{ id: 'c', ports: ['p', { fixed: true }], torqueLimit: 10 }] })
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError","RangeError"]
```

## See Also

See [`multibodyShaftNetworkState`](multibodyShaftNetworkState.md), [`setMultibodyShaftClutch`](setMultibodyShaftClutch.md), [`setMultibodyShaftNetworkEngine`](setMultibodyShaftNetworkEngine.md), and [`setMultibodyShaftNetworkGearbox`](setMultibodyShaftNetworkGearbox.md).

[`multibodyShaftNetworkState`](multibodyShaftNetworkState.md) · [`setMultibodyShaftClutch`](setMultibodyShaftClutch.md) · [`setMultibodyShaftNetworkEngine`](setMultibodyShaftNetworkEngine.md) · [`setMultibodyShaftNetworkGearbox`](setMultibodyShaftNetworkGearbox.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/scene-shafts.ts#L25`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/multibody/scene-shafts.ts#L25)

<!-- END GENERATED -->
