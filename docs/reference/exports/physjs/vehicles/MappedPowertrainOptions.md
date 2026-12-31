[PhysJS Reference](../../index.md) / [Vehicles](index.md) / MappedPowertrainOptions

# MappedPowertrainOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-powertrain.ts:51`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/vehicle-powertrain.ts#L51)

**Usage**

```ts
interface MappedPowertrainOptions
```

Reduction ratios are input speed divided by output speed.

## Import

```ts
import type { MappedPowertrainOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface MappedPowertrainOptions
```

## Public Members

<a id="member-torquecurve"></a>
- `readonly torqueCurve: Curve` — [engine rpm, torque in N m] at full throttle.
<a id="member-gears"></a>
- `readonly gears: readonly number[]` — *Unverified: no doc comment*
<a id="member-reverseratio"></a>
- `readonly reverseRatio: number` — *Unverified: no doc comment*
<a id="member-finaldrive"></a>
- `readonly finalDrive: number` — *Unverified: no doc comment*
<a id="member-efficiency"></a>
- `readonly efficiency: number` — *Unverified: no doc comment*
<a id="member-automatic"></a>
- `readonly automatic: AutomaticTransmissionOptions` — *Unverified: no doc comment*
<a id="member-drivetraininertia"></a>
- `readonly drivetrainInertia?: number` — Physical rotor inertia and equivalent driven inertia (kg m²), required with a clutch.
<a id="member-outputinertia"></a>
- `readonly outputInertia?: number` — *Unverified: no doc comment*

## See Also

[`advancePowertrain`](advancePowertrain.md) · [`AutomaticTransmissionOptions`](AutomaticTransmissionOptions.md) · [`createMappedPowertrain`](createMappedPowertrain.md) · [`CVTPowertrainOptions`](CVTPowertrainOptions.md) · [`CVTRange`](CVTRange.md) · [`CVTState`](CVTState.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-powertrain.ts#L51`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/vehicle-powertrain.ts#L51)

<!-- END GENERATED -->
