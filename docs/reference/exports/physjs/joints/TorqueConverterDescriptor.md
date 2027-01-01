[PhysJS Reference](../../index.md) / [Joints](index.md) / TorqueConverterDescriptor

# TorqueConverterDescriptor

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/joints/torque-converter.ts:30`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/joints/torque-converter.ts#L30)

**Usage**

```ts
interface TorqueConverterDescriptor
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { TorqueConverterDescriptor } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TorqueConverterDescriptor<Port = string>
```

## Public Members

<a id="member-id"></a>
- `readonly id: string` — *Unverified: no doc comment*
<a id="member-ports"></a>
- `readonly ports: readonly (Port | { readonly fixed: true; })[]` — Pump, turbine, stator. Typically the stator is { fixed: true }.
<a id="member-capacityfactor"></a>
- `readonly capacityFactor: readonly NumericInput[]` — [speed ratio, K] with positive K in (rad/s)/sqrt(N m), spanning 0 to 1.
<a id="member-torqueratio"></a>
- `readonly torqueRatio: readonly NumericInput[]` — [speed ratio, turbine torque / pump load] spanning 0 to 1.
<a id="member-speedreference"></a>
- `readonly speedReference?: "pump" | "stator"` — Use pump speed as in Chrono 10 (default), or speed relative to the stator, for capacity.
<a id="member-thermal"></a>
- `readonly thermal?: Pick<ClutchThermalOptions, "heatCapacity" | "ambientTemperature" | "cooling" | "initialTemperature"> & { readonly capacityScale?: readonly NumericInput[]; }` — Oil reservoir, cooler and optional [°C, multiplier of K] calibration.

## See Also

[`addTorqueConverter`](addTorqueConverter.md) · [`evaluateTorqueConverter`](evaluateTorqueConverter.md) · [`getTorqueConverterState`](getTorqueConverterState.md) · [`removeTorqueConverter`](removeTorqueConverter.md) · [`TorqueConverterFlow`](TorqueConverterFlow.md) · [`TorqueConverterMap`](TorqueConverterMap.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/torque-converter.ts#L30`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/joints/torque-converter.ts#L30)

<!-- END GENERATED -->
