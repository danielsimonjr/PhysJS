[PhysJS Reference](../../index.md) / [Continuum](index.md) / ancfBeamModes

# ancfBeamModes

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-beam.ts:356`](https://github.com/danielsimonjr/PhysJS/blob/99d2878bdd79b109d1ef72bbd013c482b2dea6ff/functions/src/continuum/ancf-beam.ts#L356)

**Usage**

```ts
ancfBeamModes(s)
```

Undamped normal modes about the current configuration.

## Import

```ts
import { ancfBeamModes } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ancfBeamModes(s: AncfBeam): StructuralMode[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { ancfBeamModes, createAncfBeam } from '@danielsimonjr/physjs';
```

### Basic Examples

Find the undamped mode of a beam with only the tip X translation free.

**In[1]:=**
```ts
const nodes = [0, 1].map((x) => ({
  position: [x, 0, 0], slope: [1, 0, 0],
  directorY: [0, 1, 0], directorZ: [0, 0, 1],
}));
const element = { nodes: [0, 1], width: 0.25, height: 0.25, density: 512, young: 1024, poisson: 0 };

const axialNodes = nodes.map((node, i) => ({
  ...node, fixed: Array.from({ length: 12 }, (_, j) => i === 0 || j !== 0),
}));
const beam = createAncfBeam({ nodes: axialNodes, elements: [element] });

const modes = ancfBeamModes(beam);
assert.equal(modes.length, 1);
const hz = modes[0]!.frequency;
// The tip Hermite shape has squared derivative integral 6/5
// and squared shape integral 13/35 over this unit-length element.
const expected = Math.sqrt((1024 / 512) * ((6 / 5) / (13 / 35))) / (2 * Math.PI);
assert.ok(Math.abs(hz - expected) < 1e-9);
console.log(hz.toFixed(6));
```
**Out[1]=**
```text
0.404565
```

### Scope

Fix every degree of freedom. The model has no modes.

**In[2]:=**
```ts
const nodes = [0, 1].map((x) => ({
  position: [x, 0, 0], slope: [1, 0, 0],
  directorY: [0, 1, 0], directorZ: [0, 0, 1],
}));
const element = { nodes: [0, 1], width: 0.25, height: 0.25, density: 512, young: 1024, poisson: 0 };

const fixed = nodes.map((node) => ({ ...node, fixed: Array<boolean>(12).fill(true) }));
const beam = createAncfBeam({ nodes: fixed, elements: [element] });
const modes = ancfBeamModes(beam);
assert.equal(modes.length, 0);
console.log(modes.length);
```
**Out[2]=**
```text
0
```

### Properties and Relations

Multiply the density by four with the same constraints and stiffness. The frequency falls by a factor of two.

**In[3]:=**
```ts
const nodes = [0, 1].map((x) => ({
  position: [x, 0, 0], slope: [1, 0, 0],
  directorY: [0, 1, 0], directorZ: [0, 0, 1],
}));
const element = { nodes: [0, 1], width: 0.25, height: 0.25, density: 512, young: 1024, poisson: 0 };

const axialNodes = nodes.map((node, i) => ({
  ...node, fixed: Array.from({ length: 12 }, (_, j) => i === 0 || j !== 0),
}));
const beam = createAncfBeam({ nodes: axialNodes, elements: [element] });

const heavier = createAncfBeam({
  nodes: axialNodes, elements: [{ ...element, density: 4 * element.density }],
});
const ratio = ancfBeamModes(beam)[0]!.frequency / ancfBeamModes(heavier)[0]!.frequency;
assert.ok(Math.abs(ratio - 2) < 1e-10);
console.log(ratio.toFixed(6));
```
**Out[3]=**
```text
2.000000
```

## See Also

[`AncfBeam`](AncfBeam.md) · [`AncfBeamInput`](AncfBeamInput.md) · [`ancfBeamLayerPoint`](ancfBeamLayerPoint.md) · [`ancfBeamMoment`](ancfBeamMoment.md) · [`AncfBeamNode`](AncfBeamNode.md) · [`AncfBeamOptions`](AncfBeamOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-beam.ts#L356`](https://github.com/danielsimonjr/PhysJS/blob/99d2878bdd79b109d1ef72bbd013c482b2dea6ff/functions/src/continuum/ancf-beam.ts#L356)

<!-- END GENERATED -->
