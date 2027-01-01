[PhysJS Reference](../../index.md) / [Continuum](index.md) / ancfBeamPoint

# ancfBeamPoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-beam.ts:255`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-beam.ts#L255)

**Usage**

```ts
ancfBeamPoint(s, element, t, eta?, zeta?)
```

Position and material tensors at fraction t in [0,1] and normalized transverse coordinates eta and zeta in [-1,1]. Stress is second Piola in material axes. Cauchy stress uses current world axes.

## Import

```ts
import { ancfBeamPoint } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ancfBeamPoint(s: Model, element: number, t: number, eta?: number, zeta?: number): { layer: number; z: number; weights: V; basis: V[]; deformation: number[][]; jacobian: number; cauchy: number[][]; strain: number[][]; strainRate: number[][]; stress: number[][]; vonMises: number; position: number[]; velocity: number[]; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { ancfBeamPoint, createAncfBeam } from '@danielsimonjr/physjs';
```

### Basic Examples

Read the centerline position one quarter of the way along the undeformed beam.

**In[1]:=**
```ts
const nodes = [0, 1].map((x) => ({
  position: [x, 0, 0], slope: [1, 0, 0],
  directorY: [0, 1, 0], directorZ: [0, 0, 1],
}));
const element = { nodes: [0, 1], width: 0.25, height: 0.25, density: 512, young: 1024, poisson: 0 };

const beam = createAncfBeam({ nodes, elements: [element] });

const point = ancfBeamPoint(beam, 0, 0.25);
assert.deepEqual(point.position, [0.25, 0, 0]);
console.log(JSON.stringify(point.position));
```
**Out[1]=**
```text
[0.25,0,0]
```

### Scope

Read the corner of the midspan section at the negative Y and positive Z faces.

**In[2]:=**
```ts
const nodes = [0, 1].map((x) => ({
  position: [x, 0, 0], slope: [1, 0, 0],
  directorY: [0, 1, 0], directorZ: [0, 0, 1],
}));
const element = { nodes: [0, 1], width: 0.25, height: 0.25, density: 512, young: 1024, poisson: 0 };

const beam = createAncfBeam({ nodes, elements: [element] });

const point = ancfBeamPoint(beam, 0, 0.5, -1, 1);
assert.deepEqual(point.position, [0.5, -0.125, 0.125]);
console.log(JSON.stringify(point.position));
```
**Out[2]=**
```text
[0.5,-0.125,0.125]
```

### Properties and Relations

Extend the beam uniformly. At midspan, the axial Green strain equals half the difference between the squared stretch and one.

**In[3]:=**
```ts
const nodes = [0, 1].map((x) => ({
  position: [x, 0, 0], slope: [1, 0, 0],
  directorY: [0, 1, 0], directorZ: [0, 0, 1],
}));
const element = { nodes: [0, 1], width: 0.25, height: 0.25, density: 512, young: 1024, poisson: 0 };

const beam = createAncfBeam({ nodes, elements: [element] });

const stretch = 1.125;
beam.displacement[3] = beam.displacement[12] = beam.displacement[15] = stretch - 1;
const strain = (stretch ** 2 - 1) / 2;

const point = ancfBeamPoint(beam, 0, 0.5);
assert.deepEqual(point.position, [0.5625, 0, 0]);
assert.ok(Math.abs(point.strain[0]![0]! - strain) < 1e-12);
console.log(point.strain[0]![0]!.toFixed(8));
```
**Out[3]=**
```text
0.13281250
```

## See Also

[`AncfBeam`](AncfBeam.md) · [`AncfBeamInput`](AncfBeamInput.md) · [`ancfBeamLayerPoint`](ancfBeamLayerPoint.md) · [`ancfBeamModes`](ancfBeamModes.md) · [`ancfBeamMoment`](ancfBeamMoment.md) · [`AncfBeamNode`](AncfBeamNode.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-beam.ts#L255`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-beam.ts#L255)

<!-- END GENERATED -->
