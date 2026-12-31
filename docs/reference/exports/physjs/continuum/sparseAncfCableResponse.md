[PhysJS Reference](../../index.md) / [Continuum](index.md) / sparseAncfCableResponse

# sparseAncfCableResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-cable.ts:812`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/ancf-cable.ts#L812)

**Usage**

```ts
sparseAncfCableResponse(s, u, velocity, contactStep)
```

Sparse equivalent with all coordinates, including constrained ones, in CSR.

## Import

```ts
import { sparseAncfCableResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function sparseAncfCableResponse(s: SparseAncfCable, u?: Float64Array<ArrayBufferLike>, velocity?: Float64Array<ArrayBufferLike>, contactStep?: number): { kinetic: number; tangent: CsrMatrix; dampingMatrix: CsrMatrix; contact: AncfCableContactReport; selfContact: AncfCablePairReport; internal: Float64Array<ArrayBufferLike>; extension: number; bending: number; strainEnergy: number; potential: number; dampingForce: Float64Array<ArrayBufferLike>; materialPower: number; springs: AncfCableSpringResult[]; springEnergy: number; springPower: number; }
```

## See Also

[`AncfCable`](AncfCable.md) · [`AncfCableElement`](AncfCableElement.md) · [`AncfCableNode`](AncfCableNode.md) · [`AncfCableOptions`](AncfCableOptions.md) · [`ancfCablePointLoad`](ancfCablePointLoad.md) · [`AncfCableReference`](AncfCableReference.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-cable.ts#L812`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/ancf-cable.ts#L812)

<!-- END GENERATED -->
