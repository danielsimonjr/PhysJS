[PhysJS Reference](../../index.md) / [Soft Bodies](index.md) / scenarioSoftOrigin

# scenarioSoftOrigin

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/soft-separation.ts:194`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/soft-separation.ts#L194)

**Usage**

```ts
scenarioSoftOrigin(scene, id)
```

`scenarioSoftOrigin(scene, id)` returns the immediate parent soft-body name from which `id` was separated in `scene`, or `null` if `id` is an original soft body declared in `scene.scenario.softBodies`.

## Import

```ts
import { scenarioSoftOrigin } from '@danielsimonjr/physjs';
```

## Details

- Throws a `RangeError` (`'unknown soft body'`) if `id` is not currently present in `scene.softBodies`.
- Searches the scenario's separation history for the entry whose `names` array contains `id` and returns that entry's `parent` string; returns `null` when no entry created `id`.
- Returns only the direct parent: if `a` splits into `b`, and `b` later splits into `c`, then `scenarioSoftOrigin(scene, 'c')` returns `'b'` while `scenarioSoftOrigin(scene, 'b')` returns `'a'`.
- Lineage is preserved across `snapshotScenario` and `restoreScenario` because the separation log is replayed on restore.

### TypeScript signatures

```ts
function scenarioSoftOrigin(scene: LoadedScenario, id: string): string | null
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createScenario, scenarioSoftOrigin, separateScenarioSoftBody, tearSoftEdges } from '@danielsimonjr/physjs';
```

### Basic Examples

Query the origin of an original soft body (`null`) and a piece split from it.

**In[1]:=**
```ts
const scene = createScenario({
  version: 1,
  world: { dims: 2, gravity: [0, 0] },
  assets: [],
  instances: [],
  softBodies: [{
    id: 'rope',
    mesh: { type: 'rope', start: [0, 0], end: [3, 0], particles: 4 },
    mass: 4,
  }],
});
assert.equal(scenarioSoftOrigin(scene, 'rope'), null);
tearSoftEdges(scene.softBodies.get('rope'), [1]);
separateScenarioSoftBody(scene, 'rope', ['rope#1']);
const origParent = scenarioSoftOrigin(scene, 'rope');
const childParent = scenarioSoftOrigin(scene, 'rope#1');
assert.equal(origParent, null);
assert.equal(childParent, 'rope');
console.log(origParent, childParent);
```
**Out[1]=**
```text
null rope
```

### Scope

When a child piece is itself torn and separated, `scenarioSoftOrigin` reports the immediate parent rather than the root body.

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
  }],
});
tearSoftEdges(scene.softBodies.get('rope'), [2]);
separateScenarioSoftBody(scene, 'rope', ['half']);
tearSoftEdges(scene.softBodies.get('half'), [0]);
separateScenarioSoftBody(scene, 'half', ['tip']);
assert.equal(scenarioSoftOrigin(scene, 'half'), 'rope');
assert.equal(scenarioSoftOrigin(scene, 'tip'), 'half');
console.log(scenarioSoftOrigin(scene, 'half'), scenarioSoftOrigin(scene, 'tip'));
```
**Out[2]=**
```text
rope half
```

### Properties and Relations

Every child returned by `scenarioSoftPieces(scene, parent)` has `scenarioSoftOrigin(scene, child) === parent`.

**In[3]:=**
```ts
import { scenarioSoftPieces } from '@danielsimonjr/physjs';
const scene = createScenario({
  version: 1,
  world: { dims: 2, gravity: [0, 0] },
  assets: [],
  instances: [],
  softBodies: [{
    id: 'wire',
    mesh: { type: 'rope', start: [0, 0], end: [5, 0], particles: 6 },
    mass: 6,
  }],
});
tearSoftEdges(scene.softBodies.get('wire'), [1, 3]);
separateScenarioSoftBody(scene, 'wire', ['p1', 'p2']);
const kids = scenarioSoftPieces(scene, 'wire');
assert.equal(kids.length, 2);
for (const k of kids) assert.equal(scenarioSoftOrigin(scene, k), 'wire');
console.log(kids, kids.every((k) => scenarioSoftOrigin(scene, k) === 'wire'));
```
**Out[3]=**
```text
["p1","p2"] true
```

### Possible Issues

Querying an unregistered soft-body ID throws a `RangeError`.

**In[4]:=**
```ts
const scene = createScenario({
  version: 1,
  world: { dims: 2, gravity: [0, 0] },
  assets: [],
  instances: [],
});
let threw = false;
try {
  scenarioSoftOrigin(scene, 'missing');
} catch (err) {
  threw = err instanceof RangeError;
}
assert.equal(threw, true);
console.log(threw);
```
**Out[4]=**
```text
true
```

## See Also

See [`scenarioSoftPieces`](scenarioSoftPieces.md), [`separateScenarioSoftBody`](separateScenarioSoftBody.md), and [`stepScenarioSoftBodies`](stepScenarioSoftBodies.md).

[`scenarioSoftPieces`](scenarioSoftPieces.md) · [`separateScenarioSoftBody`](separateScenarioSoftBody.md) · [`stepScenarioSoftBodies`](stepScenarioSoftBodies.md)

## Reference

- [Public API index](../../../API.md)
- [Soft Bodies category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soft-separation.ts#L194`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/soft-separation.ts#L194)

<!-- END GENERATED -->
