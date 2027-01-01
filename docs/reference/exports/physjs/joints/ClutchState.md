[PhysJS Reference](../../index.md) / [Joints](index.md) / ClutchState

# ClutchState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/joints/clutch.ts:29`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/joints/clutch.ts#L29)

**Usage**

```ts
interface ClutchState
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { ClutchState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ClutchState
```

## Public Members

<a id="member-sampledbrake"></a>
- `readonly sampledBrake?: true` — Track service brake using a fixed torque sampled before the solve.
<a id="member-limits"></a>
- `readonly limits: [number, number]` — Unmodulated signed bounds on the first port.
<a id="member-modulation"></a>
- `readonly modulation: number` — *Unverified: no doc comment*
<a id="member-slipangle"></a>
- `readonly slipAngle: number` — Unwrapped first angle minus second, including the assembly offset (rad).
<a id="member-slipspeed"></a>
- `readonly slipSpeed: number` — First speed minus second (rad/s).
<a id="member-status"></a>
- `readonly status: "disabled" | "locked" | "overrunning" | "released" | "slipping"` — *Unverified: no doc comment*
<a id="member-positions"></a>
- `readonly positions: number[]` — *Unverified: no doc comment*
<a id="member-speeds"></a>
- `readonly speeds: number[]` — *Unverified: no doc comment*
<a id="member-impulses"></a>
- `readonly impulses: number[]` — *Unverified: no doc comment*
<a id="member-torques"></a>
- `readonly torques: number[]` — *Unverified: no doc comment*
<a id="member-thermal"></a>
- `readonly thermal?: ClutchThermalState` — *Unverified: no doc comment*

## See Also

[`addClutch`](addClutch.md) · [`ClutchDescriptor`](ClutchDescriptor.md) · [`ClutchSettings`](ClutchSettings.md) · [`getClutchState`](getClutchState.md) · [`removeClutch`](removeClutch.md) · [`setClutch`](setClutch.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/clutch.ts#L29`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/joints/clutch.ts#L29)

<!-- END GENERATED -->
