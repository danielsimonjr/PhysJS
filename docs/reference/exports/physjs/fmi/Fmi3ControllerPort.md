[PhysJS Reference](../../index.md) / [FMI](index.md) / Fmi3ControllerPort

# Fmi3ControllerPort

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/fmi/export-subsystems.ts:31`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/fmi/export-subsystems.ts#L31)

**Usage**

```ts
interface Fmi3ControllerPort
```

Expose a named wheeled, tracked or ray vehicle controller over FMI 3.

## Import

```ts
import type { Fmi3ControllerPort } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Fmi3ControllerPort
```

## Public Members

<a id="member-name"></a>
- `readonly name: string` — *Unverified: no doc comment*
<a id="member-controller"></a>
- `readonly controller: string` — *Unverified: no doc comment*
<a id="member-soil"></a>
- `readonly soil?: string` — Optional named scenario soil coupled to a wheeled controller's physical wheels.

## See Also

[`Fmi3FluidPort`](Fmi3FluidPort.md) · [`Fmi3HydraulicPort`](Fmi3HydraulicPort.md) · [`Fmi3HydraulicRailPort`](Fmi3HydraulicRailPort.md) · [`Fmi3SoftBodyPort`](Fmi3SoftBodyPort.md) · [`Fmi3SoilPort`](Fmi3SoilPort.md) · [`Fmi3SoilProbe`](Fmi3SoilProbe.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/export-subsystems.ts#L31`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/fmi/export-subsystems.ts#L31)

<!-- END GENERATED -->
