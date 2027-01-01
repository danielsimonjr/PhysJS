[PhysJS Reference](../../index.md) / [Continuum](index.md) / ancfBeamResponse

# ancfBeamResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-beam.ts:207`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-beam.ts#L207)

**Usage**

```ts
ancfBeamResponse(s, u?, velocity?)
```

Compute energies, internal force and independent position and rate derivatives.

## Import

```ts
import { ancfBeamResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ancfBeamResponse(s: AncfBeam, u?: Float64Array<ArrayBufferLike>, velocity?: Float64Array<ArrayBufferLike>): { internal: Float64Array<ArrayBufferLike>; strainEnergy: number; materialPower: number; kinetic: number; tangent: number[][]; dampingMatrix: number[][]; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { ancfBeamResponse, createAncfBeam } from '@danielsimonjr/physjs';
```

### Basic Examples

Evaluate a beam in its rest configuration with zero velocity. Both energies are zero.

**In[1]:=**
```ts
const nodes = [0, 1].map((x) => ({
  position: [x, 0, 0], slope: [1, 0, 0],
  directorY: [0, 1, 0], directorZ: [0, 0, 1],
}));
const element = { nodes: [0, 1], width: 0.25, height: 0.25, density: 512, young: 1024, poisson: 0 };

const beam = createAncfBeam({ nodes, elements: [element] });

const result = ancfBeamResponse(beam);
assert.ok(Math.abs(result.strainEnergy) < 1e-12);
assert.equal(result.kinetic, 0);
console.log(JSON.stringify([Number(result.strainEnergy.toFixed(12)), result.kinetic]));
```
**Out[1]=**
```text
[0,0]
```

### Scope

Supply a trial velocity for rigid X translation. The model velocity stays zero.

**In[2]:=**
```ts
const nodes = [0, 1].map((x) => ({
  position: [x, 0, 0], slope: [1, 0, 0],
  directorY: [0, 1, 0], directorZ: [0, 0, 1],
}));
const element = { nodes: [0, 1], width: 0.25, height: 0.25, density: 512, young: 1024, poisson: 0 };

const beam = createAncfBeam({ nodes, elements: [element] });

const trial = new Float64Array(beam.velocity.length);
trial[0] = trial[12] = 2;
const result = ancfBeamResponse(beam, beam.displacement, trial);
assert.ok(Math.abs(result.kinetic - 64) < 1e-10);
assert.ok(beam.velocity.every((value) => value === 0));
console.log(result.kinetic.toFixed(6));
```
**Out[2]=**
```text
64.000000
```

### Properties and Relations

Extend the beam uniformly while keeping its cross section unchanged. With zero Poisson’s ratio, strain energy equals half the reference volume times Young’s modulus times the squared axial Green strain.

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

const result = ancfBeamResponse(beam);
const expected = 0.5 * 0.25 * 0.25 * 1024 * strain ** 2;
assert.ok(Math.abs(result.strainEnergy - expected) < 1e-10);
console.log(result.strainEnergy.toFixed(6));
```
**Out[3]=**
```text
0.564453
```

## See Also

[`AncfBeam`](AncfBeam.md) · [`AncfBeamInput`](AncfBeamInput.md) · [`ancfBeamLayerPoint`](ancfBeamLayerPoint.md) · [`ancfBeamModes`](ancfBeamModes.md) · [`ancfBeamMoment`](ancfBeamMoment.md) · [`AncfBeamNode`](AncfBeamNode.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-beam.ts#L207`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-beam.ts#L207)

<!-- END GENERATED -->
