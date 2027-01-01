[PhysJS Reference](../../index.md) / [Soft Bodies](index.md) / separateScenarioSoftBody

# separateScenarioSoftBody

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/soft-separation.ts:119`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/soft-separation.ts#L119)

**Usage**

```ts
separateScenarioSoftBody(scene, parent, names)
```

`separateScenarioSoftBody(scene, parent, names)` promotes disconnected structural components of the named soft body `parent` in `scene` into independent named `SoftBody` owners, assigning `names` in descending mass order while keeping `parent` on the heaviest piece, and records the separation history for scenario checkpoints.

## Import

```ts
import { separateScenarioSoftBody } from '@danielsimonjr/physjs';
```

## Details

- Computes disconnected components via `softPieces(body)`. `names` must contain exactly `groups.length - 1` distinct non-empty strings not already present in `scene.softBodies`; otherwise throws a `RangeError` (`'invalid soft piece name'` or `'soft piece count mismatch'`).
- Returns an array of `SoftPiece` objects (`{ body, particleIndices, edgeIndices, cellIndices }`) where index `0` stays registered under `parent` (the heaviest component, breaking ties by lowest original particle index) and indices `1..names.length` are registered in `scene.softBodies` under `names[0..names.length-1]`. No world body handles are created or retired.
- Records the separation entry in an internal history log so `scenarioSoftOrigin`, `scenarioSoftPieces`, `snapshotScenario`, and `restoreScenario` track and replay the split deterministically.
- Throws a `RangeError` (`'unknown soft parent'`) if `parent` is not a live soft body in `scene`, or `RangeError('cannot separate named skins or clusters')` if `parent` has any bound `softSkins` or `softClusters` (for fracture-driven skin/cluster transfer during stepping, use `stepScenarioSoftBodies` with `splitSkins`/`splitClusters`).

### TypeScript signatures

```ts
function separateScenarioSoftBody(scene: LoadedScenario, parent: string, names: readonly string[]): SoftPiece[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createScenario, scenarioSoftOrigin, scenarioSoftPieces, separateScenarioSoftBody, tearSoftEdges } from '@danielsimonjr/physjs';
```

### Basic Examples

Cut a 4-particle 2-D soft rope in the middle with `tearSoftEdges` and promote the detached piece to a new named soft body.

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
const rope = scene.softBodies.get('rope');
tearSoftEdges(rope, [1]);
const pieces = separateScenarioSoftBody(scene, 'rope', ['ropeTail']);
assert.equal(pieces.length, 2);
assert.equal(scene.softBodies.size, 2);
assert.equal(scene.softBodies.get('ropeTail'), pieces[1].body);
assert.equal(pieces[0].particleIndices.length, 2);
assert.equal(pieces[1].particleIndices.length, 2);
console.log(pieces.length, scene.softBodies.size, pieces[0].particleIndices.length, pieces[1].particleIndices.length);
```
**Out[1]=**
```text
2 2 2 2
```

### Scope

Splitting a rope into three disconnected pieces requires two child names, and both lineage helpers (`scenarioSoftOrigin` and `scenarioSoftPieces`) reflect the split.

**In[2]:=**
```ts
const scene = createScenario({
  version: 1,
  world: { dims: 2, gravity: [0, 0] },
  assets: [],
  instances: [],
  softBodies: [{
    id: 'cable',
    mesh: { type: 'rope', start: [0, 0], end: [5, 0], particles: 6 },
    mass: 6,
  }],
});
tearSoftEdges(scene.softBodies.get('cable'), [2, 4]);
const pieces = separateScenarioSoftBody(scene, 'cable', ['mid', 'tip']);
assert.equal(pieces.length, 3);
assert.deepEqual(scenarioSoftPieces(scene, 'cable'), ['mid', 'tip']);
assert.equal(scenarioSoftOrigin(scene, 'mid'), 'cable');
assert.equal(scenarioSoftOrigin(scene, 'tip'), 'cable');
assert.deepEqual(pieces.map((p) => p.particleIndices.length), [3, 2, 1]);
console.log(pieces.map((p) => p.particleIndices.length), scenarioSoftPieces(scene, 'cable'));
```
**Out[2]=**
```text
[3,2,1] ["mid","tip"]
```

### Properties and Relations

Separations recorded by `separateScenarioSoftBody` round-trip cleanly through `snapshotScenario` and `restoreScenario`.

**In[3]:=**
```ts
import { restoreScenario, snapshotScenario } from '@danielsimonjr/physjs';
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
separateScenarioSoftBody(scene, 'rope', ['partB']);
const restored = restoreScenario(snapshotScenario(scene));
assert.equal(restored.softBodies.has('partB'), true);
assert.equal(scenarioSoftOrigin(restored, 'partB'), 'rope');
assert.deepEqual(scenarioSoftPieces(restored, 'rope'), ['partB']);
assert.equal(restored.softBodies.size, 2);
console.log(restored.softBodies.size, scenarioSoftOrigin(restored, 'partB'));
```
**Out[3]=**
```text
2 rope
```

### Possible Issues

Passing the wrong number of child names throws a `RangeError`.

**In[4]:=**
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
let countMismatch = false;
try {
  separateScenarioSoftBody(scene, 'rope', ['a', 'b']);
} catch (err) {
  countMismatch = err instanceof RangeError;
}
assert.equal(countMismatch, true);
console.log(countMismatch);
```
**Out[4]=**
```text
true
```

## See Also

See [`scenarioSoftOrigin`](scenarioSoftOrigin.md), [`scenarioSoftPieces`](scenarioSoftPieces.md), [`stepScenarioSoftBodies`](stepScenarioSoftBodies.md), and [`separateSoftPieces`](../continuum/separateSoftPieces.md).

[`scenarioSoftOrigin`](scenarioSoftOrigin.md) · [`scenarioSoftPieces`](scenarioSoftPieces.md) · [`stepScenarioSoftBodies`](stepScenarioSoftBodies.md) · [`separateSoftPieces`](../continuum/separateSoftPieces.md)

## Reference

- [Public API index](../../../API.md)
- [Soft Bodies category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soft-separation.ts#L119`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/soft-separation.ts#L119)

<!-- END GENERATED -->
