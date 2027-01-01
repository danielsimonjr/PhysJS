[PhysJS Reference](../../index.md) / [Joints](index.md) / TorqueConverterMap

# TorqueConverterMap

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/joints/torque-converter.ts:14`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/joints/torque-converter.ts#L14)

**Usage**

```ts
interface TorqueConverterMap
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { TorqueConverterMap } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TorqueConverterMap
```

## Public Members

<a id="member-capacityfactor"></a>
- `readonly capacityFactor: readonly NumericInput[]` — [speed ratio, K] with positive K in (rad/s)/sqrt(N m), spanning 0 to 1.
<a id="member-torqueratio"></a>
- `readonly torqueRatio: readonly NumericInput[]` — [speed ratio, turbine torque / pump load] spanning 0 to 1.
<a id="member-speedreference"></a>
- `readonly speedReference?: "pump" | "stator"` — Use pump speed as in Chrono 10 (default), or speed relative to the stator, for capacity.
<a id="member-thermal"></a>
- `readonly thermal?: Pick<ClutchThermalOptions, "heatCapacity" | "ambientTemperature" | "cooling" | "initialTemperature"> & { readonly capacityScale?: readonly NumericInput[]; }` — Oil reservoir, cooler and optional [°C, multiplier of K] calibration.

## See Also

[`addTorqueConverter`](addTorqueConverter.md) · [`evaluateTorqueConverter`](evaluateTorqueConverter.md) · [`getTorqueConverterState`](getTorqueConverterState.md) · [`removeTorqueConverter`](removeTorqueConverter.md) · [`TorqueConverterDescriptor`](TorqueConverterDescriptor.md) · [`TorqueConverterFlow`](TorqueConverterFlow.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/torque-converter.ts#L14`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/joints/torque-converter.ts#L14)

<!-- END GENERATED -->
