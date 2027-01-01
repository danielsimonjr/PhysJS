[PhysJS Reference](../../index.md) / [Continuum](index.md) / GranularBoundaryLoad

# GranularBoundaryLoad

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/coupling.ts:131`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/coupling.ts#L131)

**Usage**

```ts
interface GranularBoundaryLoad
```

Reaction force and torque applied to a rigid body over a coupled granular step.

## Import

```ts
import type { GranularBoundaryLoad } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface GranularBoundaryLoad
```

## Public Members

<a id="member-body"></a>
- `readonly body: BodyHandle` — *Unverified: no doc comment*
<a id="member-force"></a>
- `readonly force: number[]` — *Unverified: no doc comment*
<a id="member-torque"></a>
- `readonly torque: number[]` — *Unverified: no doc comment*

## See Also

[`coupleFluid`](coupleFluid.md) · [`coupleGranular`](coupleGranular.md) · [`GranularCouplingOptions`](GranularCouplingOptions.md) · [`GranularCouplingReport`](GranularCouplingReport.md) · [`stepCoupledGranular`](stepCoupledGranular.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/coupling.ts#L131`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/coupling.ts#L131)

<!-- END GENERATED -->
