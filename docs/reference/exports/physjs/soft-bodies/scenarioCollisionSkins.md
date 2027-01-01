[PhysJS Reference](../../index.md) / [Soft Bodies](index.md) / scenarioCollisionSkins

# scenarioCollisionSkins

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/soft-skin-scenario.ts:60`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/soft-skin-scenario.ts#L60)

**Usage**

```ts
scenarioCollisionSkins(scene)
```

`scenarioCollisionSkins(scene)` validates the soft-skin bindings of `scene` and returns the array of `SoftSkin` instances marked with `collision: true` in `scene.scenario.softSkins`.

## Import

```ts
import { scenarioCollisionSkins } from '@danielsimonjr/physjs';
```

## Details

- Calls `checkSkinBindings(scene)` first to verify that `scene.softSkins` still matches the registered skin map in size, key order, `SoftSkin` object identity, and owning `SoftBody` reference; throws a `RangeError` (`'checkpoint skin bindings changed'`) if `scene.softSkins` was tampered with.
- Iterates over the registered skins in declaration order and collects every `SoftSkin` whose `collision` flag was set to `true` (default `false`). At most one collision skin may be registered per soft body (duplicate collision skins on one soft body throw a `RangeError` during `createScenario`).
- Used automatically by `stepScenarioSoftBodies` whenever `surfaceContacts` is enabled without an explicit `skins` array.
- Returns an empty array `[]` when the scenario declares no soft skins or none with `collision: true`.

### TypeScript signatures

```ts
function scenarioCollisionSkins(scene: LoadedScenario): SoftSkin[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createScenario, scenarioCollisionSkins } from '@danielsimonjr/physjs';
```

### Basic Examples

Select the collision-enabled skin from a 2-D soft-body scenario that has both a collision skin and a visual-only skin.

**In[1]:=**
```ts
const scene = createScenario({
  version: 1,
  world: { dims: 2, gravity: [0, -9.81] },
  assets: [],
  instances: [],
  softBodies: [{
    id: 'strip',
    mesh: { type: 'rope', start: [0, 0], end: [2, 0], particles: 3 },
    mass: 3,
  }],
  softSkins: [
    { id: 'visual', body: 'strip', binding: { mode: 'direct', particles: [0, 1, 2], indices: [0, 1, 1, 2] } },
    { id: 'contact', body: 'strip', collision: true, binding: { mode: 'direct', particles: [0, 1, 2], indices: [0, 1, 1, 2] } },
  ],
});
const skins = scenarioCollisionSkins(scene);
assert.equal(skins.length, 1);
assert.equal(skins[0], scene.softSkins.get('contact'));
console.log(skins.length, skins[0] === scene.softSkins.get('contact'));
```
**Out[1]=**
```text
1 true
```

### Scope

When a scenario has no collision-flagged skins (or no skins at all), `scenarioCollisionSkins` returns an empty array.

**In[2]:=**
```ts
const scene = createScenario({
  version: 1,
  world: { dims: 2, gravity: [0, 0] },
  assets: [],
  instances: [],
  softBodies: [{
    id: 'cord',
    mesh: { type: 'rope', start: [0, 0], end: [1, 0], particles: 2 },
    mass: 1,
  }],
  softSkins: [
    { id: 'renderOnly', body: 'cord', binding: { mode: 'direct', particles: [0, 1], indices: [0, 1] } },
  ],
});
const skins = scenarioCollisionSkins(scene);
assert.deepEqual(skins, []);
assert.equal(skins.length, 0);
console.log(skins.length);
```
**Out[2]=**
```text
0
```

### Properties and Relations

Collision skins are returned in declaration order and each returned `SoftSkin` references its owning `SoftBody` in `scene.softBodies`.

**In[3]:=**
```ts
const scene = createScenario({
  version: 1,
  world: { dims: 2, gravity: [0, 0] },
  assets: [],
  instances: [],
  softBodies: [
    { id: 'a', mesh: { type: 'rope', start: [0, 0], end: [1, 0], particles: 2 }, mass: 1 },
    { id: 'b', mesh: { type: 'rope', start: [0, 2], end: [1, 2], particles: 2 }, mass: 1 },
  ],
  softSkins: [
    { id: 'sa', body: 'a', collision: true, binding: { mode: 'direct', particles: [0, 1], indices: [0, 1] } },
    { id: 'sb', body: 'b', collision: true, binding: { mode: 'direct', particles: [0, 1], indices: [0, 1] } },
  ],
});
const skins = scenarioCollisionSkins(scene);
assert.equal(skins.length, 2);
assert.equal(skins[0].body, scene.softBodies.get('a'));
assert.equal(skins[1].body, scene.softBodies.get('b'));
console.log(skins.length, skins[0].body === scene.softBodies.get('a'), skins[1].body === scene.softBodies.get('b'));
```
**Out[3]=**
```text
2 true true
```

### Possible Issues

Declaring two collision skins on the same soft body is rejected with a `RangeError` during `createScenario`.

**In[4]:=**
```ts
let dupThrew = false;
try {
  createScenario({
    version: 1,
    world: { dims: 2, gravity: [0, 0] },
    assets: [],
    instances: [],
    softBodies: [{ id: 'a', mesh: { type: 'rope', start: [0, 0], end: [1, 0], particles: 2 }, mass: 1 }],
    softSkins: [
      { id: 's1', body: 'a', collision: true, binding: { mode: 'direct', particles: [0, 1], indices: [0, 1] } },
      { id: 's2', body: 'a', collision: true, binding: { mode: 'direct', particles: [0, 1], indices: [0, 1] } },
    ],
  });
} catch (err) {
  dupThrew = err instanceof RangeError;
}
assert.equal(dupThrew, true);
console.log(dupThrew);
```
**Out[4]=**
```text
true
```

## See Also

See [`stepScenarioSoftBodies`](stepScenarioSoftBodies.md), [`bindSoftSkin`](../continuum/bindSoftSkin.md), and [`createScenario`](../scenarios/createScenario.md).

[`stepScenarioSoftBodies`](stepScenarioSoftBodies.md) · [`bindSoftSkin`](../continuum/bindSoftSkin.md) · [`createScenario`](../scenarios/createScenario.md)

## Reference

- [Public API index](../../../API.md)
- [Soft Bodies category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soft-skin-scenario.ts#L60`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/soft-skin-scenario.ts#L60)

<!-- END GENERATED -->
