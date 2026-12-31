[PhysJS Reference](../../index.md) / [Dynamics](index.md) / BodyMassProperties

# BodyMassProperties

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/dynamics/mass-properties.ts:10`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/dynamics/mass-properties.ts#L10)

**Usage**

```ts
interface BodyMassProperties
```

A detached view of the principal moments and the body's world-space response to impulses.

## Import

```ts
import type { BodyMassProperties } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
interface BodyMassProperties
```

## Public Members

<a id="member-mass"></a>
- `readonly mass: number` — *Unverified: no doc comment*
<a id="member-inversemass"></a>
- `readonly inverseMass: number` — *Unverified: no doc comment*
<a id="member-effectiveinversemass"></a>
- `readonly effectiveInverseMass: number[]` — One entry per translation axis. A locked axis has zero response.
<a id="member-principalinertia"></a>
- `readonly principalInertia: number[]` — Principal values in the solver frame, one in 2D or three in 3D.
<a id="member-inverseprincipalinertia"></a>
- `readonly inversePrincipalInertia: number[]` — *Unverified: no doc comment*
<a id="member-effectiveworldinverseinertia"></a>
- `readonly effectiveWorldInverseInertia: number[][]` — Square matrix, indexed by row then column. A planar body has a single z row and column.
<a id="member-effectiveangularinertia"></a>
- `readonly effectiveAngularInertia: number[][]` — Pseudoinverse on the mobile angular subspace, in kg m².

## See Also

[`effectiveMassAtPoint`](effectiveMassAtPoint.md) · [`getBodyMassProperties`](getBodyMassProperties.md) · [`addPersistentLoad`](addPersistentLoad.md) · [`addRayVehicleWheel`](addRayVehicleWheel.md) · [`applyAngularImpulse`](applyAngularImpulse.md) · [`applyBuoyancy`](applyBuoyancy.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/mass-properties.ts#L10`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/dynamics/mass-properties.ts#L10)

<!-- END GENERATED -->
