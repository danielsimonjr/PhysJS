[PhysJS Reference](../../index.md) / [Continuum](index.md) / stepSolid

# stepSolid

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/solid.ts:629`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/solid.ts#L629)

**Usage**

```ts
stepSolid(s, dt, options)
```

Implicit finite-deformation dynamics with constant external load and mass damping.

## Import

```ts
import { stepSolid } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepSolid(s: Solid, dt: number, options?: SolidSolverOptions): SolidSolveResult
```

## See Also

[`chronoHexaEASForces`](chronoHexaEASForces.md) · [`createSolid`](createSolid.md) · [`createSparseSolid`](createSparseSolid.md) · [`Solid`](Solid.md) · [`SolidCorotation`](SolidCorotation.md) · [`SolidElementResponse`](SolidElementResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/solid.ts#L629`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/solid.ts#L629)

<!-- END GENERATED -->
