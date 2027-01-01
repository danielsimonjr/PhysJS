[PhysJS Reference](../../index.md) / [Continuum](index.md) / sparseAncfBeamResponse

# sparseAncfBeamResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-beam.ts:217`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-beam.ts#L217)

**Usage**

```ts
sparseAncfBeamResponse(s, u?, velocity?)
```

Return the complete response with CSR tangent and material damping.

## Import

```ts
import { sparseAncfBeamResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function sparseAncfBeamResponse(s: SparseAncfBeam, u?: Float64Array<ArrayBufferLike>, velocity?: Float64Array<ArrayBufferLike>): { internal: Float64Array<ArrayBufferLike>; strainEnergy: number; materialPower: number; kinetic: number; tangent: CsrMatrix; dampingMatrix: CsrMatrix; }
```

## See Also

[`AncfBeam`](AncfBeam.md) · [`AncfBeamInput`](AncfBeamInput.md) · [`ancfBeamLayerPoint`](ancfBeamLayerPoint.md) · [`ancfBeamModes`](ancfBeamModes.md) · [`ancfBeamMoment`](ancfBeamMoment.md) · [`AncfBeamNode`](AncfBeamNode.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-beam.ts#L217`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-beam.ts#L217)

<!-- END GENERATED -->
