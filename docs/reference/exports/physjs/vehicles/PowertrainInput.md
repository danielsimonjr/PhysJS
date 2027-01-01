[PhysJS Reference](../../index.md) / [Vehicles](index.md) / PowertrainInput

# PowertrainInput

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-powertrain.ts:87`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/vehicle-powertrain.ts#L87)

**Usage**

```ts
interface PowertrainInput
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { PowertrainInput } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface PowertrainInput
```

## Public Members

<a id="member-speed"></a>
- `readonly speed: number` — Signed output speed after final reduction, in rad/s.
<a id="member-throttle"></a>
- `readonly throttle: number` — *Unverified: no doc comment*
<a id="member-gear"></a>
- `readonly gear: number | "auto"` — Automatic forward, or a requested gear. Reverse is −1 and neutral is zero.
<a id="member-clutch"></a>
- `readonly clutch?: number` — Physical clutch pressure fraction, from released (0) to engaged (1, default).

## See Also

[`advancePowertrain`](advancePowertrain.md) · [`AutomaticTransmissionOptions`](AutomaticTransmissionOptions.md) · [`createMappedPowertrain`](createMappedPowertrain.md) · [`CVTPowertrainOptions`](CVTPowertrainOptions.md) · [`CVTRange`](CVTRange.md) · [`CVTState`](CVTState.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-powertrain.ts#L87`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/vehicle-powertrain.ts#L87)

<!-- END GENERATED -->
