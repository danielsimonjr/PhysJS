[PhysJS Reference](../../index.md) / [Continuum](index.md) / ancfBeamPointLoad

# ancfBeamPointLoad

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-beam.ts:301`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-beam.ts#L301)

**Usage**

```ts
ancfBeamPointLoad(s, element, t, eta, zeta, force)
```

Generalized load from a concentrated world force on the reference material point, including its lever arm about the centerline.

## Import

```ts
import { ancfBeamPointLoad } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ancfBeamPointLoad(s: Model, element: number, t: number, eta: number, zeta: number, force: readonly number[]): Float64Array<ArrayBufferLike>
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { ancfBeamPointLoad, createAncfBeam, ancfBeamPoint } from '@danielsimonjr/physjs';
```

### Basic Examples

Apply a point force at the tip centerline. The tip translation receives all three components.

**In[1]:=**
```ts
const nodes = [0, 1].map((x) => ({
  position: [x, 0, 0], slope: [1, 0, 0],
  directorY: [0, 1, 0], directorZ: [0, 0, 1],
}));
const element = { nodes: [0, 1], width: 0.25, height: 0.25, density: 512, young: 1024, poisson: 0 };

const beam = createAncfBeam({ nodes, elements: [element] });

const load = ancfBeamPointLoad(beam, 0, 1, 0, 0, [2, 4, 8]);
const tipForce = Array.from(load.slice(12, 15));
assert.deepEqual(tipForce, [2, 4, 8]);
assert.equal(load.filter((value) => value !== 0).length, 3);
console.log(JSON.stringify(tipForce));
```
**Out[1]=**
```text
[2,4,8]
```

### Scope

Apply a Z force of 8 at the positive Y face. Read the Z components of the tip translation and Y-director loads.

**In[2]:=**
```ts
const nodes = [0, 1].map((x) => ({
  position: [x, 0, 0], slope: [1, 0, 0],
  directorY: [0, 1, 0], directorZ: [0, 0, 1],
}));
const element = { nodes: [0, 1], width: 0.25, height: 0.25, density: 512, young: 1024, poisson: 0 };

const beam = createAncfBeam({ nodes, elements: [element] });

const load = ancfBeamPointLoad(beam, 0, 1, 1, 0, [0, 0, 8]);
const result = [load[14], load[20]];
assert.deepEqual(result, [8, 1]);
console.log(JSON.stringify(result));
```
**Out[2]=**
```text
[8,1]
```

### Properties and Relations

Compare point power with generalized power for a force of 8 in Z. The tip Y-director has a Z rate of 2.

**In[3]:=**
```ts
const nodes = [0, 1].map((x) => ({
  position: [x, 0, 0], slope: [1, 0, 0],
  directorY: [0, 1, 0], directorZ: [0, 0, 1],
}));
const element = { nodes: [0, 1], width: 0.25, height: 0.25, density: 512, young: 1024, poisson: 0 };

const beam = createAncfBeam({ nodes, elements: [element] });

beam.velocity[20] = 2;
const force = [0, 0, 8];
const point = ancfBeamPoint(beam, 0, 0.5, 1, 0);
const load = ancfBeamPointLoad(beam, 0, 0.5, 1, 0, force);
const pointPower = force[2]! * point.velocity[2]!;
const generalizedPower = load.reduce((sum, entry, i) => sum + entry * beam.velocity[i]!, 0);
assert.deepEqual([pointPower, generalizedPower], [1, 1]);
console.log(JSON.stringify([pointPower, generalizedPower]));
```
**Out[3]=**
```text
[1,1]
```

## See Also

[`AncfBeam`](AncfBeam.md) · [`AncfBeamInput`](AncfBeamInput.md) · [`ancfBeamLayerPoint`](ancfBeamLayerPoint.md) · [`ancfBeamModes`](ancfBeamModes.md) · [`ancfBeamMoment`](ancfBeamMoment.md) · [`AncfBeamNode`](AncfBeamNode.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-beam.ts#L301`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-beam.ts#L301)

<!-- END GENERATED -->
