[PhysJS Reference](../../index.md) / [FMI](index.md) / Fmi3SoilPort

# Fmi3SoilPort

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/fmi/export-subsystems.ts:58`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/fmi/export-subsystems.ts#L58)

**Usage**

```ts
interface Fmi3SoilPort
```

Expose a named SCM soil grid, its footprints and optional probes over FMI 3.

## Import

```ts
import type { Fmi3SoilPort } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Fmi3SoilPort
```

## Public Members

<a id="member-name"></a>
- `readonly name: string` — *Unverified: no doc comment*
<a id="member-soil"></a>
- `readonly soil: string` — *Unverified: no doc comment*
<a id="member-probes"></a>
- `readonly probes?: readonly Fmi3SoilProbe[]` — *Unverified: no doc comment*

## See Also

[`Fmi3ControllerPort`](Fmi3ControllerPort.md) · [`Fmi3FluidPort`](Fmi3FluidPort.md) · [`Fmi3HydraulicPort`](Fmi3HydraulicPort.md) · [`Fmi3HydraulicRailPort`](Fmi3HydraulicRailPort.md) · [`Fmi3SoftBodyPort`](Fmi3SoftBodyPort.md) · [`Fmi3SoilProbe`](Fmi3SoilProbe.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/export-subsystems.ts#L58`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/fmi/export-subsystems.ts#L58)

<!-- END GENERATED -->
