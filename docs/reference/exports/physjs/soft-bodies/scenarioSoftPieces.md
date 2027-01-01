[PhysJS Reference](../../index.md) / [Soft Bodies](index.md) / scenarioSoftPieces

# scenarioSoftPieces

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/soft-separation.ts:200`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/soft-separation.ts#L200)

**Usage**

```ts
scenarioSoftPieces(scene, id)
```

`scenarioSoftPieces(scene, id)` returns an array of all direct child soft-body IDs separated from `id` in `scene`, in creation order.

## Import

```ts
import { scenarioSoftPieces } from '@danielsimonjr/physjs';
```

## Details

- Throws a `RangeError` (`'unknown soft body'`) if `id` is not present in `scene.softBodies`.
- Flattens `entry.names` across all separation history entries whose `entry.parent === id`, preserving creation order across multiple successive separations.
- Returns an empty array `[]` for any live soft body that has not been separated into child pieces.
- Includes only direct children of `id`; grandchildren separated from a child body appear under `scenarioSoftPieces(scene, child)`.

### TypeScript signatures

```ts
function scenarioSoftPieces(scene: LoadedScenario, id: string): string[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createScenario, scenarioSoftOrigin, scenarioSoftPieces, separateScenarioSoftBody, tearSoftEdges } from '@danielsimonjr/physjs';
```

### Basic Examples

List direct child soft-body names created when a rope is cut and separated.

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
assert.deepEqual(scenarioSoftPieces(scene, 'rope'), []);
tearSoftEdges(scene.softBodies.get('rope'), [1]);
separateScenarioSoftBody(scene, 'rope', ['tail']);
const children = scenarioSoftPieces(scene, 'rope');
assert.deepEqual(children, ['tail']);
console.log(children);
```
**Out[1]=**
```text
["tail"]
```

### Scope

Repeated separations of the same parent append new child IDs in creation order, while grandchildren belong to their immediate parent.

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
tearSoftEdges(scene.softBodies.get('rope'), [3]);
separateScenarioSoftBody(scene, 'rope', ['pieceA']);
tearSoftEdges(scene.softBodies.get('rope'), [1]);
separateScenarioSoftBody(scene, 'rope', ['pieceB']);
tearSoftEdges(scene.softBodies.get('pieceA'), [0]);
separateScenarioSoftBody(scene, 'pieceA', ['subA']);
const ropeKids = scenarioSoftPieces(scene, 'rope');
const pieceAKids = scenarioSoftPieces(scene, 'pieceA');
assert.deepEqual(ropeKids, ['pieceA', 'pieceB']);
assert.deepEqual(pieceAKids, ['subA']);
console.log(ropeKids, pieceAKids);
```
**Out[2]=**
```text
["pieceA","pieceB"] ["subA"]
```

### Properties and Relations

`scenarioSoftPieces` returns a fresh array whose elements each point back to `id` via `scenarioSoftOrigin`, and mutating the returned array does not alter scenario history.

**In[3]:=**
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
tearSoftEdges(scene.softBodies.get('rope'), [1]);
separateScenarioSoftBody(scene, 'rope', ['child1']);
const list = scenarioSoftPieces(scene, 'rope');
list.push('mutated');
const fresh = scenarioSoftPieces(scene, 'rope');
assert.deepEqual(fresh, ['child1']);
assert.equal(scenarioSoftOrigin(scene, fresh[0]), 'rope');
console.log(fresh);
```
**Out[3]=**
```text
["child1"]
```

### Possible Issues

Passing an unknown soft-body ID throws a `RangeError`.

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
  scenarioSoftPieces(scene, 'nonexistent');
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

See [`scenarioSoftOrigin`](scenarioSoftOrigin.md), [`separateScenarioSoftBody`](separateScenarioSoftBody.md), and [`stepScenarioSoftBodies`](stepScenarioSoftBodies.md).

[`scenarioSoftOrigin`](scenarioSoftOrigin.md) · [`separateScenarioSoftBody`](separateScenarioSoftBody.md) · [`stepScenarioSoftBodies`](stepScenarioSoftBodies.md)

## Reference

- [Public API index](../../../API.md)
- [Soft Bodies category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soft-separation.ts#L200`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/soft-separation.ts#L200)

<!-- END GENERATED -->
