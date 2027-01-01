[PhysJS Reference](../../index.md) / [Continuum](index.md) / solveSolid

# solveSolid

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/solid.ts:624`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/solid.ts#L624)

**Usage**

```ts
solveSolid(s, options?)
```

Solve finite-deformation equilibrium using Newton load stepping, then zero the velocities.

## Import

```ts
import { solveSolid } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function solveSolid(s: Solid, options?: SolidSolverOptions): SolidSolveResult
```

## See Also

[`chronoHexaEASForces`](chronoHexaEASForces.md) · [`createSolid`](createSolid.md) · [`createSparseSolid`](createSparseSolid.md) · [`Solid`](Solid.md) · [`SolidCorotation`](SolidCorotation.md) · [`SolidElementResponse`](SolidElementResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/solid.ts#L624`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/solid.ts#L624)

<!-- END GENERATED -->
