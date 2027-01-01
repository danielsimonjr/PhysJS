[PhysJS Reference](../../index.md) / [Vehicles](index.md) / CVTState

# CVTState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-powertrain.ts:42`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/vehicle-powertrain.ts#L42)

**Usage**

```ts
interface CVTState
```

Current unsigned variable ratio and speed before the final drive.

## Import

```ts
import type { CVTState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface CVTState
```

## Public Members

<a id="member-speed"></a>
- `readonly speed: number` — *Unverified: no doc comment*
<a id="member-progress"></a>
- `readonly progress: number` — Fraction through the range, from zero at low speed to one at high speed.
<a id="member-reduction"></a>
- `readonly reduction: number` — Engine speed divided by gearbox output speed, before final reduction.

## See Also

[`advancePowertrain`](advancePowertrain.md) · [`AutomaticTransmissionOptions`](AutomaticTransmissionOptions.md) · [`createMappedPowertrain`](createMappedPowertrain.md) · [`CVTPowertrainOptions`](CVTPowertrainOptions.md) · [`CVTRange`](CVTRange.md) · [`CVTTransmissionOptions`](CVTTransmissionOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-powertrain.ts#L42`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/vehicle-powertrain.ts#L42)

<!-- END GENERATED -->
