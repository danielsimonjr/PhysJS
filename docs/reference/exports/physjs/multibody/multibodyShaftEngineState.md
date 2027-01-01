[PhysJS Reference](../../index.md) / [Multibody](index.md) / multibodyShaftEngineState

# multibodyShaftEngineState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/model.ts:756`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/multibody/model.ts#L756)

**Usage**

```ts
multibodyShaftEngineState(model, id)
```

`multibodyShaftEngineState(model, id)` reads the live `ShaftEngineState` (`enabled`, `command`, `running`, `opening`, `positions`, `speeds`, `relativeSpeed`, `combustionTorque`, `starterTorque`, `lossTorque`, `impulses`, `torques`) of a named shaft engine inside `model`.

## Import

```ts
import { multibodyShaftEngineState } from '@danielsimonjr/physjs';
```

## Details

- Looks up `id` in `model.shaftEngines` (`RangeError("unknown shaft engine <id>")` otherwise) and samples live port coordinates from `model.position`/`model.velocity`.

### TypeScript signatures

```ts
function multibodyShaftEngineState(m: Multibody, id: string): { enabled: boolean; command: { throttle: number; ignition: boolean; starter: boolean; }; running: boolean; opening: number; positions: number[]; speeds: number[]; relativeSpeed: number; combustionTorque: number; starterTorque: number; lossTorque: number; impulses: number[]; torques: number[]; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createMultibody, multibodyShaftEngineState, stepMultibody } from '@danielsimonjr/physjs';
```

### Basic Examples

Read combustion and net torques after stepping a multibody shaft engine.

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
  shaftEngines: [{
    id: 'eng', ports: ['s1', { fixed: true }],
    torqueCurve: [[0, 60], [100, 60]], lossCurve: [[0, 0], [10, -10], [100, -10]], throttle: 1
  }]
});
stepMultibody(m, 0.1);
const st = multibodyShaftEngineState(m, 'eng');
assert.equal(st.running, true);
assert.ok(Math.abs(st.combustionTorque - 60) < 1e-6);
assert.ok(Math.abs(st.torques[0] - 50) < 1e-6);
console.log(st.running, Number(st.combustionTorque.toFixed(1)), Number(st.torques[0].toFixed(1)));
```
**Out[1]=**
```text
true 60 50
```

### Scope

Reflects live `relativeSpeed` between crank and block before any step is taken.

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
  shaftEngines: [{ id: 'eng', ports: ['s1', 's2'], torqueCurve: [[0, 40], [100, 40]] }]
});
const st = multibodyShaftEngineState(m, 'eng');
assert.equal(st.relativeSpeed, 10);
console.log(st.relativeSpeed);
```
**Out[2]=**
```text
10
```

### Properties and Relations

Crank and block torques are equal and opposite (`torques[0] + torques[1] === 0`).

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
  shaftEngines: [{ id: 'eng', ports: ['s2', 's1'], torqueCurve: [[0, 40], [100, 40]], throttle: 1 }]
});
stepMultibody(m, 0.1);
const st = multibodyShaftEngineState(m, 'eng');
assert.ok(Math.abs(st.torques[0] + st.torques[1]) < 1e-12);
console.log(Number((st.torques[0] + st.torques[1]).toFixed(6)));
```
**Out[3]=**
```text
0
```

### Possible Issues

Querying an unknown engine ID throws `RangeError`.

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
try { multibodyShaftEngineState(arm, 'missing'); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`setMultibodyShaftEngine`](setMultibodyShaftEngine.md) and [`getShaftEngineState`](../joints/getShaftEngineState.md).

[`setMultibodyShaftEngine`](setMultibodyShaftEngine.md) · [`getShaftEngineState`](../joints/getShaftEngineState.md) · [`multibodyShaftNetworkState`](multibodyShaftNetworkState.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/model.ts#L756`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/multibody/model.ts#L756)

<!-- END GENERATED -->
