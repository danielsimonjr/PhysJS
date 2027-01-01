[PhysJS Reference](../../index.md) / [Continuum](index.md) / ancfBeamMoment

# ancfBeamMoment

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-beam.ts:318`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-beam.ts#L318)

**Usage**

```ts
ancfBeamMoment(s, node, load?)
```

Moment about the current node position from the generalized gradient loads. Pass model.reaction to read a support moment.

## Import

```ts
import { ancfBeamMoment } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ancfBeamMoment(s: Model, node: number, load?: Float64Array<ArrayBufferLike>): number[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { ancfBeamMoment, createAncfBeam, ancfBeamPointLoad } from '@danielsimonjr/physjs';
```

### Basic Examples

Apply a Z force of 8 at the positive Y face, 0.125 from the centerline. Read the moment about the tip node.

**In[1]:=**
```ts
const nodes = [0, 1].map((x) => ({
  position: [x, 0, 0], slope: [1, 0, 0],
  directorY: [0, 1, 0], directorZ: [0, 0, 1],
}));
const element = { nodes: [0, 1], width: 0.25, height: 0.25, density: 512, young: 1024, poisson: 0 };

const beam = createAncfBeam({ nodes, elements: [element] });

beam.load.set(ancfBeamPointLoad(beam, 0, 1, 1, 0, [0, 0, 8]));
const moment = ancfBeamMoment(beam, 1);
assert.deepEqual(moment, [1, 0, 0]);
console.log(JSON.stringify(moment));
```
**Out[1]=**
```text
[1,0,0]
```

### Scope

Pass an explicit load vector. A force applied at the centerline of the tip has no moment about the tip node.

**In[2]:=**
```ts
const nodes = [0, 1].map((x) => ({
  position: [x, 0, 0], slope: [1, 0, 0],
  directorY: [0, 1, 0], directorZ: [0, 0, 1],
}));
const element = { nodes: [0, 1], width: 0.25, height: 0.25, density: 512, young: 1024, poisson: 0 };

const beam = createAncfBeam({ nodes, elements: [element] });

const load = ancfBeamPointLoad(beam, 0, 1, 0, 0, [0, 0, 8]);
assert.equal(load[14], 8);
const moment = ancfBeamMoment(beam, 1, load);
assert.deepEqual(moment, [0, 0, 0]);
console.log(JSON.stringify(moment));
```
**Out[2]=**
```text
[0,0,0]
```

### Properties and Relations

Two equal and opposite forces on the tip faces give zero tip force and a moment of 2 about X.

**In[3]:=**
```ts
const nodes = [0, 1].map((x) => ({
  position: [x, 0, 0], slope: [1, 0, 0],
  directorY: [0, 1, 0], directorZ: [0, 0, 1],
}));
const element = { nodes: [0, 1], width: 0.25, height: 0.25, density: 512, young: 1024, poisson: 0 };

const beam = createAncfBeam({ nodes, elements: [element] });

const positive = ancfBeamPointLoad(beam, 0, 1, 1, 0, [0, 0, 8]);
const negative = ancfBeamPointLoad(beam, 0, 1, -1, 0, [0, 0, -8]);
const load = positive.map((value, i) => value + negative[i]!);
assert.equal(load[14], 0);
const moment = ancfBeamMoment(beam, 1, load);
assert.deepEqual(moment, [2, 0, 0]);
console.log(JSON.stringify(moment));
```
**Out[3]=**
```text
[2,0,0]
```

## See Also

[`AncfBeam`](AncfBeam.md) · [`AncfBeamInput`](AncfBeamInput.md) · [`ancfBeamLayerPoint`](ancfBeamLayerPoint.md) · [`ancfBeamModes`](ancfBeamModes.md) · [`AncfBeamNode`](AncfBeamNode.md) · [`AncfBeamOptions`](AncfBeamOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-beam.ts#L318`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-beam.ts#L318)

<!-- END GENERATED -->
