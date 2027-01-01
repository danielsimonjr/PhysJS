[PhysJS Reference](../../index.md) / [Multibody](index.md) / stepScenarioReduced

# stepScenarioReduced

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/scenario.ts:150`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/multibody/scenario.ts#L150)

**Usage**

```ts
stepScenarioReduced(scene, dt, options?)
```

`stepScenarioReduced(scene, dt, options?)` advances all reduced-coordinate mechanisms, cross-mechanism joints, optional shaft network, and shared rigid `world` attached to a `LoadedScenario` (`scene.reduced`) by `dt` seconds in one atomic step.

## Import

```ts
import { stepScenarioReduced } from '@danielsimonjr/physjs';
```

## Details

- Requires a scenario loaded with a `reduced` specification (`scene.reduced` present; throws `RangeError("missing reduced scenario")` otherwise).
- `options` accepts `efforts` (map of mechanism name -> generalized effort vector; unknown names throw `RangeError`), `iterations`, `rigidStepper`, `continuous`, and `coupleRigidBodies`. Delegates to `stepMultibodyScenes` and returns `MultibodySceneContact[]`.

### TypeScript signatures

```ts
function stepScenarioReduced(scene: LoadedScenario, dt: number, options?: ScenarioReducedStepOptions): MultibodySceneContact[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createScenario, stepScenarioReduced } from '@danielsimonjr/physjs';
```

### Basic Examples

Load a scenario with a reduced pendulum mechanism and advance it with `stepScenarioReduced`.

**In[1]:=**
```ts
const scene = createScenario({
  version: 1,
  world: { dims: 3, gravity: [0, -10, 0] },
  assets: [],
  instances: [],
  reduced: {
    mechanisms: [{
      id: 'arm',
      model: {
        gravity: [0, -10, 0],
        links: [{ id: 'l1', type: 'hinge', axis: [0, 0, 1], center: [1, 0, 0], mass: 2, inertia: [0.5, 0.5, 1] }]
      }
    }]
  }
});
const contacts = stepScenarioReduced(scene, 0.05);
const mb = scene.reduced.mechanisms.get('arm').multibody;
assert.equal(contacts.length, 0);
assert.equal(mb.time, 0.05);
assert.ok(mb.velocity[0] < 0);
console.log(mb.time, mb.velocity[0] < 0);
```
**Out[1]=**
```text
0.05 true
```

### Scope

Supply per-mechanism generalized `efforts` keyed by mechanism ID (`{ arm: [20] }` balances gravity).

**In[2]:=**
```ts
const scene = createScenario({
  version: 1,
  world: { dims: 3, gravity: [0, -10, 0] },
  assets: [],
  instances: [],
  reduced: {
    mechanisms: [{
      id: 'arm',
      model: {
        gravity: [0, -10, 0],
        links: [{ id: 'l1', type: 'hinge', axis: [0, 0, 1], center: [1, 0, 0], mass: 2, inertia: [0.5, 0.5, 1] }]
      }
    }]
  }
});
stepScenarioReduced(scene, 0.05, { efforts: { arm: [20] } });
const mb = scene.reduced.mechanisms.get('arm').multibody;
assert.ok(Math.abs(mb.velocity[0]) < 1e-12);
console.log(Number(mb.velocity[0].toFixed(4)));
```
**Out[2]=**
```text
0
```

### Properties and Relations

Keeps `scene.world.time` and every reduced mechanism's `time` synchronized.

**In[3]:=**
```ts
const scene = createScenario({
  version: 1,
  world: { dims: 3, gravity: [0, 0, 0] },
  assets: [],
  instances: [],
  reduced: {
    mechanisms: [{
      id: 'arm',
      model: { gravity: [0, 0, 0], links: [{ id: 'l1', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1] }] }
    }]
  }
});
stepScenarioReduced(scene, 0.02);
assert.equal(scene.world.time, 0.02);
assert.equal(scene.world.time, scene.reduced.mechanisms.get('arm').multibody.time);
console.log(scene.world.time);
```
**Out[3]=**
```text
0.02
```

### Possible Issues

Calling `stepScenarioReduced` on a scenario without `reduced` or with an unknown mechanism name in `efforts` throws `RangeError`.

**In[4]:=**
```ts
const plain = createScenario({ version: 1, world: { dims: 3, gravity: [0, 0, 0] }, assets: [], instances: [] });
const red = createScenario({
  version: 1, world: { dims: 3, gravity: [0, 0, 0] }, assets: [], instances: [],
  reduced: { mechanisms: [{ id: 'arm', model: { gravity: [0, 0, 0], links: [{ id: 'l1', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1] }] } }] }
});
const errs = [];
for (const fn of [
  () => stepScenarioReduced(plain, 0.02),
  () => stepScenarioReduced(red, 0.02, { efforts: { missing: [0] } })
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

See [`stepMultibodyScenes`](stepMultibodyScenes.md) and [`createMultibodyScene`](createMultibodyScene.md).

[`stepMultibodyScenes`](stepMultibodyScenes.md) · [`createMultibodyScene`](createMultibodyScene.md) · [`createScenario`](../scenarios/createScenario.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/scenario.ts#L150`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/multibody/scenario.ts#L150)

<!-- END GENERATED -->
