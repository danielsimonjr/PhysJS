[PhysJS Reference](../../index.md) / [Multibody](index.md) / setMultibodyShaftNetworkEngine

# setMultibodyShaftNetworkEngine

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/scene-shafts.ts:83`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/scene-shafts.ts#L83)

**Usage**

```ts
setMultibodyShaftNetworkEngine(network, id, command)
```

`setMultibodyShaftNetworkEngine(network, id, command)` updates `throttle`, `ignition`, and/or `starter` controls on a named shaft engine inside a `MultibodyShaftNetwork` between steps.

## Import

```ts
import { setMultibodyShaftNetworkEngine } from '@danielsimonjr/physjs';
```

## Details

- Validates `network` via `shaftBinding` (`TypeError`), looks up `id` in `devices.shaftEngines` (`RangeError("unknown shaft engine <id>")`), and delegates to `adjustShaftEngine`.

### TypeScript signatures

```ts
function setMultibodyShaftNetworkEngine(network: MultibodyShaftNetwork, id: string, command: ShaftEngineCommand): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createMultibody, createMultibodyScene, createMultibodyShaftNetwork, createWorld, multibodyShaftNetworkState, setMultibodyShaftNetworkEngine, stepMultibodyScenes } from '@danielsimonjr/physjs';
```

### Basic Examples

Command throttle on a shaft engine inside a network and verify combustion torque after stepping.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 1, inertia: [1, 1, 1], speed: 10 }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'hinge', axis: [0, 0, 1], origin: [2, 0, 0], center: [-0.5, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map([['a', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sc2 = createMultibodyScene(world, m2, new Map([['b', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const net = createMultibodyShaftNetwork(
  { in: { scene: sc1, link: 'a' }, out: { scene: sc2, link: 'b' } },
  { shaftEngines: [{ id: 'eng', ports: ['out', { fixed: true }], torqueCurve: [[0, 40], [100, 40]] }] }
);
setMultibodyShaftNetworkEngine(net, 'eng', { throttle: 0.5 });
stepMultibodyScenes([sc1, sc2], 0.1, { shaftNetwork: net });
const eng = multibodyShaftNetworkState(net).shaftEngines.get('eng');
assert.ok(Math.abs(eng.combustionTorque - 20) < 1e-6);
console.log(Number(eng.combustionTorque.toFixed(1)), eng.running);
```
**Out[1]=**
```text
20 true
```

### Scope

Disable `ignition` without overwriting `throttle`.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 1, inertia: [1, 1, 1], speed: 10 }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'hinge', axis: [0, 0, 1], origin: [2, 0, 0], center: [-0.5, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map([['a', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sc2 = createMultibodyScene(world, m2, new Map([['b', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const net = createMultibodyShaftNetwork(
  { out: { scene: sc2, link: 'b' } },
  { shaftEngines: [{ id: 'eng', ports: ['out', { fixed: true }], torqueCurve: [[0, 40], [100, 40]], throttle: 0.6 }] }
);
setMultibodyShaftNetworkEngine(net, 'eng', { ignition: false });
const cmd = multibodyShaftNetworkState(net).shaftEngines.get('eng').command;
assert.deepEqual(cmd, { throttle: 0.6, ignition: false, starter: false });
console.log(JSON.stringify(cmd));
```
**Out[2]=**
```text
{"throttle":0.6,"ignition":false,"starter":false}
```

### Properties and Relations

Leaves shaft velocities unchanged until `stepMultibodyScenes` runs.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 1, inertia: [1, 1, 1], speed: 10 }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'hinge', axis: [0, 0, 1], origin: [2, 0, 0], center: [-0.5, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map([['a', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sc2 = createMultibodyScene(world, m2, new Map([['b', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const net = createMultibodyShaftNetwork(
  { out: { scene: sc2, link: 'b' } },
  { shaftEngines: [{ id: 'eng', ports: ['out', { fixed: true }], torqueCurve: [[0, 40], [100, 40]] }] }
);
setMultibodyShaftNetworkEngine(net, 'eng', { throttle: 1 });
assert.equal(m2.velocity[0], 0);
console.log(m2.velocity[0]);
```
**Out[3]=**
```text
0
```

### Possible Issues

Unknown engine ID or invalid network handle throws immediately.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 1, inertia: [1, 1, 1], speed: 10 }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'hinge', axis: [0, 0, 1], origin: [2, 0, 0], center: [-0.5, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map([['a', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sc2 = createMultibodyScene(world, m2, new Map([['b', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const net = createMultibodyShaftNetwork(
  { out: { scene: sc2, link: 'b' } },
  { shaftEngines: [{ id: 'eng', ports: ['out', { fixed: true }], torqueCurve: [[0, 40], [100, 40]] }] }
);
const errs = [];
for (const fn of [
  () => setMultibodyShaftNetworkEngine(net, 'missing', { throttle: 0 }),
  () => setMultibodyShaftNetworkEngine({}, 'eng', { throttle: 0 })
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

See [`createMultibodyShaftNetwork`](createMultibodyShaftNetwork.md), [`multibodyShaftNetworkState`](multibodyShaftNetworkState.md), and [`setMultibodyShaftEngine`](setMultibodyShaftEngine.md).

[`createMultibodyShaftNetwork`](createMultibodyShaftNetwork.md) · [`multibodyShaftNetworkState`](multibodyShaftNetworkState.md) · [`setMultibodyShaftEngine`](setMultibodyShaftEngine.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/scene-shafts.ts#L83`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/scene-shafts.ts#L83)

<!-- END GENERATED -->
