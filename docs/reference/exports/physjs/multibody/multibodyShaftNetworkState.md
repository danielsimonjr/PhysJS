[PhysJS Reference](../../index.md) / [Multibody](index.md) / multibodyShaftNetworkState

# multibodyShaftNetworkState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/scene-shafts.ts:103`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/multibody/scene-shafts.ts#L103)

**Usage**

```ts
multibodyShaftNetworkState(network)
```

`multibodyShaftNetworkState(network)` returns per-device state maps (`planetaries`, `clutches`, `torqueConverters`, `shaftEngines`, `shaftGearboxes`), summed port reaction maps (`torques`, `impulses`), planetary mesh `elasticEnergy`, and instantaneous losses (`meshDampingPower`, `bearingPower`) for a `MultibodyShaftNetwork`.

## Import

```ts
import { multibodyShaftNetworkState } from '@danielsimonjr/physjs';
```

## Details

- Validates `network` via `shaftBinding` (`TypeError` for non-network objects).
- Samples live rotary coordinates and velocities from all bound `MultibodyScene` models and aggregates signed reaction torques and impulses onto each named port.

### TypeScript signatures

```ts
function multibodyShaftNetworkState(network: MultibodyShaftNetwork): { torques: Map<string, number>; impulses: Map<string, number>; planetaries: Map<string, PlanetaryState>; clutches: Map<string, ClutchState>; torqueConverters: Map<string, TorqueConverterState>; shaftEngines: Map<string, { enabled: boolean; command: { throttle: number; ignition: boolean; starter: boolean; }; running: boolean; opening: number; positions: number[]; speeds: number[]; relativeSpeed: number; combustionTorque: number; starterTorque: number; lossTorque: number; impulses: number[]; torques: number[]; }>; shaftGearboxes: Map<string, { enabled: boolean; selector: number | "auto"; gear: number; ratio: number; target: number; phase: "engaged" | "engaging" | "neutral" | "releasing" | "selecting" | "synchronizing"; phaseTime: number; capacity: number; nominalCapacity?: number; packs?: { temperature: number; wear: number; capacityFactor: number; availableLimits: [number, number]; generatedHeat: number; rejectedHeat: number; storedEnergy: number; gear: number; availableSynchronizerTorque: number; }[]; shiftCount: number; slipWork: number; slipSpeed: number; positions: number[]; speeds: number[]; impulses: number[]; torques: number[]; }>; elasticEnergy: number; bearingPower: number; meshDampingPower: number; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createMultibody, createMultibodyScene, createMultibodyShaftNetwork, createWorld, multibodyShaftNetworkState, stepMultibodyScenes } from '@danielsimonjr/physjs';
```

### Basic Examples

Read clutch state and summed per-port torques from a cross-tree shaft network.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 1, inertia: [1, 1, 1], speed: 10 }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'hinge', axis: [0, 0, 1], origin: [2, 0, 0], center: [-0.5, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map([['a', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sc2 = createMultibodyScene(world, m2, new Map([['b', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const net = createMultibodyShaftNetwork(
  { in: { scene: sc1, link: 'a' }, out: { scene: sc2, link: 'b' } },
  { clutches: [{ id: 'c', ports: ['in', 'out'], torqueLimit: 10 }] }
);
stepMultibodyScenes([sc1, sc2], 0.1, { shaftNetwork: net });
const st = multibodyShaftNetworkState(net);
assert.ok(Math.abs(st.torques.get('in') - (-10)) < 1e-6);
assert.ok(Math.abs(st.torques.get('out') - 10) < 1e-6);
console.log(Number(st.torques.get('in').toFixed(1)), Number(st.torques.get('out').toFixed(1)));
```
**Out[1]=**
```text
-10 10
```

### Scope

Exposes all five device maps (`planetaries`, `clutches`, `torqueConverters`, `shaftEngines`, `shaftGearboxes`).

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 1, inertia: [1, 1, 1], speed: 10 }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'hinge', axis: [0, 0, 1], origin: [2, 0, 0], center: [-0.5, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map([['a', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sc2 = createMultibodyScene(world, m2, new Map([['b', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const net = createMultibodyShaftNetwork(
  { in: { scene: sc1, link: 'a' } },
  { clutches: [{ id: 'brk', ports: ['in', { fixed: true }], torqueLimit: 20 }] }
);
const st = multibodyShaftNetworkState(net);
assert.equal(st.clutches.size, 1);
assert.equal(st.planetaries.size, 0);
assert.equal(st.shaftEngines.size, 0);
assert.equal(st.shaftGearboxes.size, 0);
assert.equal(st.torqueConverters.size, 0);
console.log(st.clutches.size, st.planetaries.size);
```
**Out[2]=**
```text
1 0
```

### Properties and Relations

Aggregated port `torques` equal the sum of all device reactions connected to each named port.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 1, inertia: [1, 1, 1], speed: 10 }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'hinge', axis: [0, 0, 1], origin: [2, 0, 0], center: [-0.5, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map([['a', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sc2 = createMultibodyScene(world, m2, new Map([['b', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const net = createMultibodyShaftNetwork(
  { in: { scene: sc1, link: 'a' }, out: { scene: sc2, link: 'b' } },
  {
    clutches: [
      { id: 'c1', ports: ['in', 'out'], torqueLimit: 10 },
      { id: 'c2', ports: ['in', { fixed: true }], torqueLimit: 5 }
    ]
  }
);
stepMultibodyScenes([sc1, sc2], 0.1, { shaftNetwork: net });
const st = multibodyShaftNetworkState(net);
assert.ok(Math.abs(st.torques.get('in') - (-15)) < 1e-6);
console.log(Number(st.torques.get('in').toFixed(1)));
```
**Out[3]=**
```text
-15
```

### Possible Issues

Passing a non-network object throws `TypeError`.

**In[4]:=**
```ts
let errName = '';
try { multibodyShaftNetworkState({}); } catch (e) { errName = e.name; }
assert.equal(errName, 'TypeError');
console.log(errName);
```
**Out[4]=**
```text
TypeError
```

## See Also

See [`createMultibodyShaftNetwork`](createMultibodyShaftNetwork.md) and [`stepMultibodyScenes`](stepMultibodyScenes.md).

[`createMultibodyShaftNetwork`](createMultibodyShaftNetwork.md) · [`stepMultibodyScenes`](stepMultibodyScenes.md) · [`setMultibodyShaftClutch`](setMultibodyShaftClutch.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/scene-shafts.ts#L103`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/multibody/scene-shafts.ts#L103)

<!-- END GENERATED -->
