[PhysJS Reference](../../index.md) / [Joints](index.md) / TorqueConverterState

# TorqueConverterState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/joints/torque-converter.ts:50`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/joints/torque-converter.ts#L50)

**Usage**

```ts
interface TorqueConverterState
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { TorqueConverterState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TorqueConverterState
```

## Public Members

<a id="member-enabled"></a>
- `readonly enabled: boolean` — *Unverified: no doc comment*
<a id="member-thermal"></a>
- `readonly thermal?: { readonly temperature: number; readonly capacityScale: number; readonly storedEnergy: number; readonly generatedHeat: number; readonly rejectedHeat: number; readonly gearboxHeat: number; }` — End oil temperature in °C, multiplier of K and cumulative energies in J.
<a id="member-positions"></a>
- `readonly positions: number[]` — *Unverified: no doc comment*
<a id="member-speeds"></a>
- `readonly speeds: number[]` — *Unverified: no doc comment*
<a id="member-impulses"></a>
- `readonly impulses: number[]` — Signed angular impulses and applied mean torques over the last accepted solve.
<a id="member-torques"></a>
- `readonly torques: number[]` — *Unverified: no doc comment*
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

[`addTorqueConverter`](addTorqueConverter.md) · [`evaluateTorqueConverter`](evaluateTorqueConverter.md) · [`getTorqueConverterState`](getTorqueConverterState.md) · [`removeTorqueConverter`](removeTorqueConverter.md) · [`TorqueConverterDescriptor`](TorqueConverterDescriptor.md) · [`TorqueConverterFlow`](TorqueConverterFlow.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/torque-converter.ts#L50`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/joints/torque-converter.ts#L50)

<!-- END GENERATED -->
