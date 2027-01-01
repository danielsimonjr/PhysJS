[PhysJS Reference](../../index.md) / [Tires](index.md) / pac02RelaxationLengths

# pac02RelaxationLengths

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/pac02.ts:549`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/pac02.ts#L549)

**Usage**

```ts
pac02RelaxationLengths(tire, radius, normalLoad, camber)
```

Native PAC02 length fits in metres. The supplied axle tilt is clipped to the fit limit in radians. Both lengths are zero off the ground.

## Import

```ts
import { pac02RelaxationLengths } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function pac02RelaxationLengths(tire: Pac02Model, radius: number, normalLoad: number, camber?: number): { longitudinal: number; lateral: number; }
```

## See Also

[`Pac02Coefficient`](Pac02Coefficient.md) · [`Pac02Model`](Pac02Model.md) · [`applyShellTire`](applyShellTire.md) · [`ChronoFialaModel`](ChronoFialaModel.md) · [`chronoFialaNormalForce`](chronoFialaNormalForce.md) · [`createShellTire`](createShellTire.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/pac02.ts#L549`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/pac02.ts#L549)

<!-- END GENERATED -->
