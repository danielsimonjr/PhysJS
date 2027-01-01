[PhysJS Reference](../../index.md) / [Vehicles](index.md) / ShaftFlexOptions

# ShaftFlexOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-torsion.ts:13`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/vehicle-torsion.ts#L13)

**Usage**

```ts
interface ShaftFlexOptions
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { ShaftFlexOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShaftFlexOptions
```

## Public Members

<a id="member-driveninertia"></a>
- `readonly drivenInertia: number` — Additional rotor inertia at the driven end of the coupling, kg m².
<a id="member-stiffness"></a>
- `readonly stiffness: number` — Torsional stiffness, N m/rad.
<a id="member-damping"></a>
- `readonly damping?: number` — Viscous damping, N m s/rad. Defaults to zero.

## See Also

[`ShaftFlexReaction`](ShaftFlexReaction.md) · [`ShaftFlexState`](ShaftFlexState.md) · [`ShaftFlexTelemetry`](ShaftFlexTelemetry.md) · [`ShaftTwist`](ShaftTwist.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-torsion.ts#L13`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/vehicle-torsion.ts#L13)

<!-- END GENERATED -->
