[PhysJS Reference](../../index.md) / [Vehicles](index.md) / CVTRange

# CVTRange

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-powertrain.ts:27`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/vehicle-powertrain.ts#L27)

**Usage**

```ts
interface CVTRange
```

Vehicle-side speeds at the gearbox output before the final drive. The sole forward gear supplies the starting reduction.

## Import

```ts
import type { CVTRange } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface CVTRange
```

## Public Members

<a id="member-startspeed"></a>
- `readonly startSpeed: number` — Start and end of variation, in rad/s.
<a id="member-endspeed"></a>
- `readonly endSpeed: number` — *Unverified: no doc comment*
<a id="member-endreduction"></a>
- `readonly endReduction: number` — Positive end reduction, smaller than the starting reduction.

## See Also

[`advancePowertrain`](advancePowertrain.md) · [`AutomaticTransmissionOptions`](AutomaticTransmissionOptions.md) · [`createMappedPowertrain`](createMappedPowertrain.md) · [`CVTPowertrainOptions`](CVTPowertrainOptions.md) · [`CVTState`](CVTState.md) · [`CVTTransmissionOptions`](CVTTransmissionOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-powertrain.ts#L27`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/vehicle-powertrain.ts#L27)

<!-- END GENERATED -->
