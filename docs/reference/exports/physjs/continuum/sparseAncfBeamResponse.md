[PhysJS Reference](../../index.md) / [Continuum](index.md) / sparseAncfBeamResponse

# sparseAncfBeamResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-beam.ts:217`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/ancf-beam.ts#L217)

**Usage**

```ts
sparseAncfBeamResponse(s, u, velocity)
```

Return the complete response with CSR tangent and material damping.

## Import

```ts
import { sparseAncfBeamResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function sparseAncfBeamResponse(s: SparseAncfBeam, u?: Float64Array<ArrayBufferLike>, velocity?: Float64Array<ArrayBufferLike>): { tangent: CsrMatrix; dampingMatrix: CsrMatrix; kinetic: number; internal: Float64Array<ArrayBufferLike>; strainEnergy: number; materialPower: number; }
```

## See Also

[`AncfBeam`](AncfBeam.md) · [`AncfBeamInput`](AncfBeamInput.md) · [`ancfBeamLayerPoint`](ancfBeamLayerPoint.md) · [`ancfBeamModes`](ancfBeamModes.md) · [`ancfBeamMoment`](ancfBeamMoment.md) · [`AncfBeamNode`](AncfBeamNode.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-beam.ts#L217`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/ancf-beam.ts#L217)

<!-- END GENERATED -->
