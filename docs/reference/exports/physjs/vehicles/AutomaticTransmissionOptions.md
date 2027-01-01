[PhysJS Reference](../../index.md) / [Vehicles](index.md) / AutomaticTransmissionOptions

# AutomaticTransmissionOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-powertrain.ts:6`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/vehicle-powertrain.ts#L6)

**Usage**

```ts
interface AutomaticTransmissionOptions
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { AutomaticTransmissionOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AutomaticTransmissionOptions
```

## Public Members

<a id="member-closedthrottle"></a>
- `readonly closedThrottle: Curve` — [engine rpm, torque in N m] at zero throttle. Signed engine braking is allowed.
<a id="member-shiftbands"></a>
- `readonly shiftBands: Curve` — [downshift rpm, upshift rpm] per forward gear. Empty for a normalized CVT.
<a id="member-cvt"></a>
- `readonly cvt?: CVTRange` — Continuous ratio range instead of shift bands.
<a id="member-maxrpm"></a>
- `readonly maxRpm?: number` — Maximum map sampling speed in rpm. Also the cutoff with maxPower. Defaults to the last full-throttle knot.
<a id="member-maxpower"></a>
- `readonly maxPower?: number` — Limit full-throttle power (W) and cut positive torque at maxRpm.
<a id="member-shifttime"></a>
- `readonly shiftTime?: number` — Torque interruption per shift between engaged ratios, seconds. Default zero.
<a id="member-clutchtorque"></a>
- `readonly clutchTorque?: number` — Select a physical engine rotor and this clutch capacity in N m.
<a id="member-initialspeed"></a>
- `readonly initialSpeed?: number` — Initial physical rotor speed, rad/s. Defaults to zero.

## See Also

[`advancePowertrain`](advancePowertrain.md) · [`createMappedPowertrain`](createMappedPowertrain.md) · [`CVTPowertrainOptions`](CVTPowertrainOptions.md) · [`CVTRange`](CVTRange.md) · [`CVTState`](CVTState.md) · [`CVTTransmissionOptions`](CVTTransmissionOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-powertrain.ts#L6`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/vehicle-powertrain.ts#L6)

<!-- END GENERATED -->
