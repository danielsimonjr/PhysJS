[PhysJS Reference](../../index.md) / [Joints](index.md) / TorqueConverterFlow

# TorqueConverterFlow

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/joints/torque-converter.ts:36`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/joints/torque-converter.ts#L36)

**Usage**

```ts
interface TorqueConverterFlow
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { TorqueConverterFlow } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TorqueConverterFlow
```

## Public Members

<a id="member-speedratio"></a>
- `readonly speedRatio: number` — Unclamped ratio of turbine to pump speed in the stator frame.
<a id="member-slippage"></a>
- `readonly slippage: number` — *Unverified: no doc comment*
<a id="member-reverseflow"></a>
- `readonly reverseFlow: boolean` — *Unverified: no doc comment*
<a id="member-wrongimpellerdirection"></a>
- `readonly wrongImpellerDirection: boolean` — *Unverified: no doc comment*
<a id="member-capacityfactor"></a>
- `readonly capacityFactor: number` — *Unverified: no doc comment*
<a id="member-torqueratio"></a>
- `readonly torqueRatio: number` — *Unverified: no doc comment*
<a id="member-flowtorques"></a>
- `readonly flowTorques: number[]` — Instantaneous map at the supplied speeds, before finite-step limiting.
<a id="member-powerloss"></a>
- `readonly powerLoss: number` — Mechanical power absorbed by the instantaneous map in W.

## See Also

[`addTorqueConverter`](addTorqueConverter.md) · [`evaluateTorqueConverter`](evaluateTorqueConverter.md) · [`getTorqueConverterState`](getTorqueConverterState.md) · [`removeTorqueConverter`](removeTorqueConverter.md) · [`TorqueConverterDescriptor`](TorqueConverterDescriptor.md) · [`TorqueConverterMap`](TorqueConverterMap.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/torque-converter.ts#L36`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/joints/torque-converter.ts#L36)

<!-- END GENERATED -->
