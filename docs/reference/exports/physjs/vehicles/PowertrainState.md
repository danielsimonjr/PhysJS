[PhysJS Reference](../../index.md) / [Vehicles](index.md) / PowertrainState

# PowertrainState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-powertrain.ts:69`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/vehicle-powertrain.ts#L69)

**Usage**

```ts
interface PowertrainState
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { PowertrainState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface PowertrainState
```

## Public Members

<a id="member-gear"></a>
- `readonly gear: number` — Current gear and remaining torque interruption (s).
<a id="member-shiftremaining"></a>
- `readonly shiftRemaining: number` — *Unverified: no doc comment*
<a id="member-shaftspeed"></a>
- `readonly shaftSpeed: number` — Last gearbox input speed in rad/s and last mapped engine torque in N m.
<a id="member-enginetorque"></a>
- `readonly engineTorque: number` — *Unverified: no doc comment*
<a id="member-rotorspeed"></a>
- `readonly rotorSpeed?: number` — Physical flywheel speed in rad/s and accumulated ideal clutch dissipation in J.
<a id="member-clutchheat"></a>
- `readonly clutchHeat?: number` — *Unverified: no doc comment*

## See Also

[`advancePowertrain`](advancePowertrain.md) · [`AutomaticTransmissionOptions`](AutomaticTransmissionOptions.md) · [`createMappedPowertrain`](createMappedPowertrain.md) · [`CVTPowertrainOptions`](CVTPowertrainOptions.md) · [`CVTRange`](CVTRange.md) · [`CVTState`](CVTState.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-powertrain.ts#L69`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/vehicle-powertrain.ts#L69)

<!-- END GENERATED -->
