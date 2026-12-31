[PhysJS Reference](../../index.md) / [Continuum](index.md) / sparseAncfBeamResponse

# sparseAncfBeamResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-beam.ts:217`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/ancf-beam.ts#L217)

**Usage**

```ts
sparseAncfBeamResponse(s, u, velocity)
```

Return the complete response with CSR tangent and material damping.

## Import

```ts
import { sparseAncfBeamResponse } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function sparseAncfBeamResponse(s: SparseAncfBeam, u?: Float64Array<ArrayBufferLike>, velocity?: Float64Array<ArrayBufferLike>): { tangent: CsrMatrix; dampingMatrix: CsrMatrix; kinetic: number; internal: Float64Array<ArrayBufferLike>; strainEnergy: number; materialPower: number; }
```

## See Also

[`AncfBeam`](AncfBeam.md) · [`AncfBeamInput`](AncfBeamInput.md) · [`ancfBeamLayerPoint`](ancfBeamLayerPoint.md) · [`ancfBeamModes`](ancfBeamModes.md) · [`ancfBeamMoment`](ancfBeamMoment.md) · [`AncfBeamNode`](AncfBeamNode.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-beam.ts#L217`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/ancf-beam.ts#L217)

<!-- END GENERATED -->
