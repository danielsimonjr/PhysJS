[PhysJS Reference](../../index.md) / [Continuum](index.md) / ancfBeamSection

# ancfBeamSection

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-beam.ts:247`](https://github.com/danielsimonjr/PhysJS/blob/99d2878bdd79b109d1ef72bbd013c482b2dea6ff/functions/src/continuum/ancf-beam.ts#L247)

**Usage**

```ts
ancfBeamSection(s, element, t)
```

World section force and moment on a positive-X cut about the current centerline. Integrates full point stresses in each layer.

## Import

```ts
import { ancfBeamSection } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ancfBeamSection(s: Model, element: number, t: number): { force: number[]; moment: number[]; layers: { layer: number; force: number[]; moment: number[]; }[]; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { ancfBeamSection, createAncfBeam, ancfBeamPoint } from '@danielsimonjr/physjs';
```

### Basic Examples

Read the world force and the moment about the centerline at the midspan cut of a beam at rest.

**In[1]:=**
```ts
const nodes = [0, 1].map((x) => ({
  position: [x, 0, 0], slope: [1, 0, 0],
  directorY: [0, 1, 0], directorZ: [0, 0, 1],
}));
const element = { nodes: [0, 1], width: 0.25, height: 0.25, density: 512, young: 1024, poisson: 0 };

const beam = createAncfBeam({ nodes, elements: [element] });

const { force, moment } = ancfBeamSection(beam, 0, 0.5);
assert.ok(Math.hypot(...force) < 1e-10);
assert.ok(Math.hypot(...moment) < 1e-10);
console.log(JSON.stringify({
  force: force.map((x) => Number(x.toFixed(10))),
  moment: moment.map((x) => Number(x.toFixed(10))),
}));
```
**Out[1]=**
```text
{"force":[0,0,0],"moment":[0,0,0]}
```

### Scope

Query the two ends of a uniformly extended beam. The positive-X cut force has the same axial component at both ends.

**In[2]:=**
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

const axial = [0, 1].map((t) => ancfBeamSection(beam, 0, t).force[0]!);
const expected = stretch * 1024 * strain * 0.25 * 0.25;
assert.ok(axial.every((force) => Math.abs(force - expected) < 1e-10));
console.log(JSON.stringify(axial.map((force) => Number(force.toFixed(6)))));
```
**Out[2]=**
```text
[9.5625,9.5625]
```

### Properties and Relations

For this uniform axial stretch, multiply the world Cauchy stress by the cross-sectional area to obtain the axial section force.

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

const stress = ancfBeamPoint(beam, 0, 0.5).cauchy[0]![0]!;
const { force } = ancfBeamSection(beam, 0, 0.5);
assert.ok(Math.abs(force[0]! - stress * 0.25 * 0.25) < 1e-10);
assert.ok(Math.abs(force[0]! - 9.5625) < 1e-10);
console.log(force[0]!.toFixed(6));
```
**Out[3]=**
```text
9.562500
```

## See Also

[`AncfBeam`](AncfBeam.md) · [`AncfBeamInput`](AncfBeamInput.md) · [`ancfBeamLayerPoint`](ancfBeamLayerPoint.md) · [`ancfBeamModes`](ancfBeamModes.md) · [`ancfBeamMoment`](ancfBeamMoment.md) · [`AncfBeamNode`](AncfBeamNode.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-beam.ts#L247`](https://github.com/danielsimonjr/PhysJS/blob/99d2878bdd79b109d1ef72bbd013c482b2dea6ff/functions/src/continuum/ancf-beam.ts#L247)

<!-- END GENERATED -->
