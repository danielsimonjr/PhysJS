[PhysJS Reference](../../index.md) / [Soft Bodies](index.md) / stepScenarioSoftBodies

# stepScenarioSoftBodies

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/soft-scenario-step.ts:36`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/soft-scenario-step.ts#L36)

**Usage**

```ts
stepScenarioSoftBodies(scene, dt, options?)
```

`stepScenarioSoftBodies(scene, dt, options?)` advances all named soft bodies and live soft-cluster joints in `scene` by `dt` seconds, automatically wires collision skins for `surfaceContacts`, and promotes any fracture- or rope-split-disconnected regions into independent named soft bodies before returning a `ScenarioSoftStepReport`.

## Import

```ts
import { stepScenarioSoftBodies } from '@danielsimonjr/physjs';
```

## Details

- Validates `options.splitClusters` (default `false`; must be `boolean` or `'joint-frames'`, otherwise `TypeError('expected splitClusters flag')`) and `options.splitSkins` (default `false`; must be `boolean`, otherwise `TypeError('expected splitSkins flag')`).
- When `options.surfaceContacts` is `true` or an object without an explicit `skins` list and `scene.softSkins.size > 0`, automatically resolves collision skins via `scenarioCollisionSkins(scene)` and injects them into `surfaceContacts.skins`.
- Filters `scene.softClusterJoints` by `isSoftClusterJointLive` and calls `options.advance ?? stepSoftBodies` with all `[...scene.softBodies.values()]`. Any `ropeSplits` or `fractures` reported during the step are passed to `divideAfterStep`: disconnected regions receive generated names `<parent>#1`, `<parent>#2`, ... in `scene.softBodies` and appear in `report.divisions`.
- If a fractured body has bound skins while `splitSkins` is `false`, or bound clusters while `splitClusters` is `false` (or a joint frame transfer requires `'joint-frames'`), its particles stay under the parent owner and the parent ID is listed in `report.retained`. When `splitSkins` is `true`, transferred skin pieces are reported in `report.skinPieces`; transferred clusters appear in `report.clusterPieces`.

### TypeScript signatures

```ts
function stepScenarioSoftBodies(scene: LoadedScenario, dt: number, options?: ScenarioSoftStepOptions): ScenarioSoftStepReport
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createScenario, getPosition, scenarioSoftOrigin, stepScenarioSoftBodies } from '@danielsimonjr/physjs';
```

### Basic Examples

Step a 2-D soft rope under gravity in a scenario and inspect the returned `bodyNames`, `divisions`, and particle displacement.

**In[1]:=**
```ts
const scene = createScenario({
  version: 1,
  world: { dims: 2, gravity: [0, -10] },
  assets: [],
  instances: [],
  softBodies: [{
    id: 'rope',
    mesh: { type: 'rope', start: [0, 5], end: [2, 5], particles: 3 },
    mass: 3,
  }],
});
const report = stepScenarioSoftBodies(scene, 0.05);
const y0 = getPosition(scene.world, scene.softBodies.get('rope').particles[0])[1];
assert.deepEqual(report.bodyNames, ['rope']);
assert.equal(report.divisions.length, 0);
assert.equal(report.retained.length, 0);
assert.ok(y0 < 5);
console.log(report.bodyNames, report.divisions.length, y0 < 5);
```
**Out[1]=**
```text
["rope"] 0 true
```

### Scope

A pending strand tear triggers a rope split during `stepScenarioSoftBodies` and automatically promotes the detached segment to `rope#1`.

**In[2]:=**
```ts
const scene = createScenario({
  version: 1,
  world: { dims: 2, gravity: [0, 0] },
  assets: [],
  instances: [],
  softBodies: [{
    id: 'rope',
    mesh: { type: 'rope', start: [0, 0], end: [5, 0], particles: 6 },
    mass: 6,
    pendingTears: { edges: [2], minPiece: 2 },
  }],
});
const report = stepScenarioSoftBodies(scene, 1 / 60);
assert.equal(report.divisions.length, 1);
assert.equal(report.divisions[0].parent, 'rope');
assert.equal(report.divisions[0].pieces.length, 2);
assert.equal(scene.softBodies.has('rope#1'), true);
assert.equal(scenarioSoftOrigin(scene, 'rope#1'), 'rope');
assert.equal(scene.softBodies.size, 2);
console.log(report.divisions[0].pieces.map((p) => p.id), scene.softBodies.size);
```
**Out[2]=**
```text
["rope","rope#1"] 2
```

### Properties and Relations

When a fractured soft body owns a named skin and `splitSkins` is `false` (the default), the parent is listed in `report.retained`; passing `splitSkins: true` transfers the skin and populates `report.skinPieces`.

**In[3]:=**
```ts
const makeScene = () => createScenario({
  version: 1,
  world: { dims: 2, gravity: [0, 0] },
  assets: [],
  instances: [],
  softBodies: [{
    id: 'rope',
    mesh: { type: 'rope', start: [0, 0], end: [5, 0], particles: 6 },
    mass: 6,
    pendingTears: { edges: [2], minPiece: 2 },
  }],
  softSkins: [{
    id: 'cover',
    body: 'rope',
    binding: { mode: 'direct', particles: [0, 1, 2, 3, 4, 5], indices: [0, 1, 1, 2, 2, 3, 3, 4, 4, 5] },
  }],
});
const s1 = makeScene();
const r1 = stepScenarioSoftBodies(s1, 1 / 60);
assert.deepEqual(r1.retained, ['rope']);
assert.equal(r1.divisions.length, 0);
assert.equal(r1.skinPieces, undefined);
const s2 = makeScene();
const r2 = stepScenarioSoftBodies(s2, 1 / 60, { splitSkins: true });
assert.equal(r2.retained.length, 0);
assert.equal(r2.divisions.length, 1);
assert.equal(r2.skinPieces.length, 2);
console.log(r1.retained, r2.divisions.length, r2.skinPieces.length);
```
**Out[3]=**
```text
["rope"] 1 2
```

### Possible Issues

Passing an invalid `splitClusters` or `splitSkins` option throws a `TypeError`.

**In[4]:=**
```ts
const scene = createScenario({
  version: 1,
  world: { dims: 2, gravity: [0, 0] },
  assets: [],
  instances: [],
});
let badClusters = false;
let badSkins = false;
try {
  stepScenarioSoftBodies(scene, 1 / 60, { splitClusters: 'invalid' });
} catch (err) {
  badClusters = err instanceof TypeError;
}
try {
  stepScenarioSoftBodies(scene, 1 / 60, { splitSkins: 1 });
} catch (err) {
  badSkins = err instanceof TypeError;
}
assert.equal(badClusters, true);
assert.equal(badSkins, true);
console.log(badClusters, badSkins);
```
**Out[4]=**
```text
true true
```

## See Also

See [`stepSoftBodies`](../continuum/stepSoftBodies.md) for the low-level soft-body stepper, [`separateScenarioSoftBody`](separateScenarioSoftBody.md), [`scenarioCollisionSkins`](scenarioCollisionSkins.md), and [`scenarioSoftOrigin`](scenarioSoftOrigin.md).

[`stepSoftBodies`](../continuum/stepSoftBodies.md) · [`separateScenarioSoftBody`](separateScenarioSoftBody.md) · [`scenarioCollisionSkins`](scenarioCollisionSkins.md) · [`scenarioSoftOrigin`](scenarioSoftOrigin.md)

## Reference

- [Public API index](../../../API.md)
- [Soft Bodies category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soft-scenario-step.ts#L36`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/soft-scenario-step.ts#L36)

<!-- END GENERATED -->
