[PhysJS Reference](../../index.md) / [Continuum](index.md) / sparseAncfCableResponse

# sparseAncfCableResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-cable.ts:1006`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/ancf-cable.ts#L1006)

**Usage**

```ts
sparseAncfCableResponse(s, u?, velocity?, contactStep?)
```

Sparse equivalent with all coordinates, including constrained ones, in CSR.

## Import

```ts
import { sparseAncfCableResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function sparseAncfCableResponse(s: SparseAncfCable, u?: Float64Array<ArrayBufferLike>, velocity?: Float64Array<ArrayBufferLike>, contactStep?: number): { internal: Float64Array<ArrayBufferLike>; extension: number; bending: number; torsion: number; strainEnergy: number; potential: number; dampingForce: Float64Array<ArrayBufferLike>; materialPower: number; springs: AncfCableSpringResult[]; springEnergy: number; springPower: number; contact: AncfCableContactReport | undefined; selfContact: AncfCablePairReport | undefined; kinetic: number; tangent: CsrMatrix; dampingMatrix: CsrMatrix | undefined; }
```

## See Also

[`AncfCable`](AncfCable.md) · [`AncfCableElement`](AncfCableElement.md) · [`AncfCableNode`](AncfCableNode.md) · [`AncfCableOptions`](AncfCableOptions.md) · [`ancfCablePointLoad`](ancfCablePointLoad.md) · [`ancfCablePointTorque`](ancfCablePointTorque.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-cable.ts#L1006`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/ancf-cable.ts#L1006)

<!-- END GENERATED -->
