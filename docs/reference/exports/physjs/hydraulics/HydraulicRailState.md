[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / HydraulicRailState

# HydraulicRailState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/hydraulic-rail.ts:67`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/hydraulic-rail.ts#L67)

**Usage**

```ts
interface HydraulicRailState
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { HydraulicRailState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface HydraulicRailState
```

## Public Members

<a id="member-spool"></a>
- `readonly spool: number` — Signed position of the inlet valve in [-1,1].
<a id="member-pressure"></a>
- `readonly pressure: number` — Instantaneous supply-line pressure in Pa.
<a id="member-hose"></a>
- `readonly hose?: HydraulicHoseState` — Initial default is uniform rail pressure and zero hose flow.
<a id="member-thermal"></a>
- `readonly thermal?: HydraulicThermalState` — Restartable lumped fluid thermal state (present when thermal options are configured).

## See Also

[`HydraulicRail`](HydraulicRail.md) · [`HydraulicRailDrive`](HydraulicRailDrive.md) · [`HydraulicRailOptions`](HydraulicRailOptions.md) · [`HydraulicRailReport`](HydraulicRailReport.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulic-rail.ts#L67`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/hydraulic-rail.ts#L67)

<!-- END GENERATED -->
