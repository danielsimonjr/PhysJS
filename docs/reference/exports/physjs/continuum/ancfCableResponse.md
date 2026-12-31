[PhysJS Reference](../../index.md) / [Continuum](index.md) / ancfCableResponse

# ancfCableResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-cable.ts:793`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/ancf-cable.ts#L793)

**Usage**

```ts
ancfCableResponse(s, u, velocity, contactStep)
```

Evaluate internal forces, energy and independent position and velocity tangents without updating the model. Excludes global mass damping.

## Import

```ts
import { ancfCableResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ancfCableResponse(s: AncfCable, u?: Float64Array<ArrayBufferLike>, velocity?: Float64Array<ArrayBufferLike>, contactStep?: number): { kinetic: number; tangent: number[][]; dampingMatrix: number[][]; contact: AncfCableContactReport; selfContact: AncfCablePairReport; internal: Float64Array<ArrayBufferLike>; extension: number; bending: number; strainEnergy: number; potential: number; dampingForce: Float64Array<ArrayBufferLike>; materialPower: number; springs: AncfCableSpringResult[]; springEnergy: number; springPower: number; }
```

## See Also

[`AncfCable`](AncfCable.md) · [`AncfCableElement`](AncfCableElement.md) · [`AncfCableNode`](AncfCableNode.md) · [`AncfCableOptions`](AncfCableOptions.md) · [`ancfCablePointLoad`](ancfCablePointLoad.md) · [`AncfCableReference`](AncfCableReference.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-cable.ts#L793`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/ancf-cable.ts#L793)

<!-- END GENERATED -->
