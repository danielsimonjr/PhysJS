[PhysJS Reference](../../index.md) / [Continuum](index.md) / ancfBeamLayerPoint

# ancfBeamLayerPoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-beam.ts:261`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-beam.ts#L261)

**Usage**

```ts
ancfBeamLayerPoint(s, element, layer, t, eta?, zeta?)
```

Query a layer by zero-based index from the negative Z face. The local zeta ranges from -1 at its lower face to 1 at its upper face.

## Import

```ts
import { ancfBeamLayerPoint } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ancfBeamLayerPoint(s: Model, element: number, layer: number, t: number, eta?: number, zeta?: number): { layer: number; z: number; weights: V; basis: V[]; deformation: number[][]; jacobian: number; cauchy: number[][]; strain: number[][]; strainRate: number[][]; stress: number[][]; vonMises: number; position: number[]; velocity: number[]; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { ancfBeamLayerPoint, ancfBeamPoint, createAncfBeam } from '@danielsimonjr/physjs';
```

### Basic Examples

Read the lower material layer at beam midspan and at the midpoint of the layer thickness.

**In[1]:=**
```ts
const beam = createAncfBeam({
  nodes: [0, 1].map((x) => ({
    position: [x, 0, 0], slope: [1, 0, 0],
    directorY: [0, 1, 0], directorZ: [0, 0, 1],
  })),
  elements: [{
    nodes: [0, 1],
    width: 0.25,
    layers: [
      { thickness: 0.125, density: 500, young: 1e6, poisson: 0 },
      { thickness: 0.125, density: 1000, young: 2e6, poisson: 0 },
    ],
  }],
});

const point = ancfBeamLayerPoint(beam, 0, 0, 0.5);
assert.deepEqual(point.position, [0.5, 0, -0.0625]);
console.log(JSON.stringify(point.position));
```
**Out[1]=**
```text
[0.5,0,-0.0625]
```

### Scope

The upper face of layer 0 shares a position with the lower face of layer 1.

**In[2]:=**
```ts
const beam = createAncfBeam({
  nodes: [0, 1].map((x) => ({
    position: [x, 0, 0], slope: [1, 0, 0],
    directorY: [0, 1, 0], directorZ: [0, 0, 1],
  })),
  elements: [{
    nodes: [0, 1],
    width: 0.25,
    layers: [
      { thickness: 0.125, density: 500, young: 1e6, poisson: 0 },
      { thickness: 0.125, density: 1000, young: 2e6, poisson: 0 },
    ],
  }],
});

const topOfLower = ancfBeamLayerPoint(beam, 0, 0, 0.5, 0, 1);
const bottomOfUpper = ancfBeamLayerPoint(beam, 0, 1, 0.5, 0, -1);
const positions = [topOfLower.position, bottomOfUpper.position];
assert.deepEqual(positions, [[0.5, 0, 0], [0.5, 0, 0]]);
console.log(JSON.stringify(positions));
```
**Out[2]=**
```text
[[0.5,0,0],[0.5,0,0]]
```

### Properties and Relations

In this beam, the two layers have the same thickness. The midpoint of layer 1 lies at zeta 0.5 in the full section.

**In[3]:=**
```ts
const beam = createAncfBeam({
  nodes: [0, 1].map((x) => ({
    position: [x, 0, 0], slope: [1, 0, 0],
    directorY: [0, 1, 0], directorZ: [0, 0, 1],
  })),
  elements: [{
    nodes: [0, 1],
    width: 0.25,
    layers: [
      { thickness: 0.125, density: 500, young: 1e6, poisson: 0 },
      { thickness: 0.125, density: 1000, young: 2e6, poisson: 0 },
    ],
  }],
});

const local = ancfBeamLayerPoint(beam, 0, 1, 0.5);
const full = ancfBeamPoint(beam, 0, 0.5, 0, 0.5);
assert.deepEqual(local.position, full.position);
assert.deepEqual(full.position, [0.5, 0, 0.0625]);
console.log(JSON.stringify(full.position));
```
**Out[3]=**
```text
[0.5,0,0.0625]
```

## See Also

[`AncfBeam`](AncfBeam.md) · [`AncfBeamInput`](AncfBeamInput.md) · [`ancfBeamModes`](ancfBeamModes.md) · [`ancfBeamMoment`](ancfBeamMoment.md) · [`AncfBeamNode`](AncfBeamNode.md) · [`AncfBeamOptions`](AncfBeamOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-beam.ts#L261`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-beam.ts#L261)

<!-- END GENERATED -->
