[PhysJS Reference](../../index.md) / [Continuum](index.md) / ancfBeamResponse

# ancfBeamResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-beam.ts:207`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/ancf-beam.ts#L207)

**Usage**

```ts
ancfBeamResponse(s, u, velocity)
```

Compute energies, internal force and independent position and rate derivatives.

## Import

```ts
import { ancfBeamResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ancfBeamResponse(s: AncfBeam, u?: Float64Array<ArrayBufferLike>, velocity?: Float64Array<ArrayBufferLike>): { tangent: number[][]; dampingMatrix: number[][]; kinetic: number; internal: Float64Array<ArrayBufferLike>; strainEnergy: number; materialPower: number; }
```

## See Also

[`AncfBeam`](AncfBeam.md) · [`AncfBeamInput`](AncfBeamInput.md) · [`ancfBeamLayerPoint`](ancfBeamLayerPoint.md) · [`ancfBeamModes`](ancfBeamModes.md) · [`ancfBeamMoment`](ancfBeamMoment.md) · [`AncfBeamNode`](AncfBeamNode.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-beam.ts#L207`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/ancf-beam.ts#L207)

<!-- END GENERATED -->
