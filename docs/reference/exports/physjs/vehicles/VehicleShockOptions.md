[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleShockOptions

# VehicleShockOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-axle.ts:27`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/vehicle-axle.ts#L27)

**Usage**

```ts
interface VehicleShockOptions
```

Symmetric shock mounting at the initial suspension pose.

## Import

```ts
import type { VehicleShockOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleShockOptions
```

## Public Members

<a id="member-offset"></a>
- `readonly offset: readonly number[]` — From moving eye to chassis eye in metres [outboard, up, forward].
<a id="member-restlength"></a>
- `readonly restLength?: number` — Free spring length in metres. Defaults to the initial eye separation.
<a id="member-stops"></a>
- `readonly stops?: Readonly<Partial<Record<"bump" | "rebound", { readonly length: number; readonly curve: readonly (readonly number[])[]; }>>>` — Bump and rebound buffers evaluated along the actual shock length.
<a id="member-pickup"></a>
- `readonly pickup?: number` — Fraction from lower arm pivot to ball in (0,1]. Omit to load the hub centre.

## See Also

[`VehicleAntiRollArm`](VehicleAntiRollArm.md) · [`VehicleAntiRollArmState`](VehicleAntiRollArmState.md) · [`VehicleAntiRollOptions`](VehicleAntiRollOptions.md) · [`VehicleAntiRollState`](VehicleAntiRollState.md) · [`VehicleAxles`](VehicleAxles.md) · [`VehicleShockState`](VehicleShockState.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-axle.ts#L27`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/vehicle-axle.ts#L27)

<!-- END GENERATED -->
