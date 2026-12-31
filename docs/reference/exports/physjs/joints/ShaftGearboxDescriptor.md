[PhysJS Reference](../../index.md) / [Joints](index.md) / ShaftGearboxDescriptor

# ShaftGearboxDescriptor

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/joints/shaft-gearbox.ts:24`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/joints/shaft-gearbox.ts#L24)

**Usage**

```ts
interface ShaftGearboxDescriptor
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { ShaftGearboxDescriptor } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShaftGearboxDescriptor<Port = string>
```

## Public Members

<a id="member-id"></a>
- `readonly id: string` — *Unverified: no doc comment*
<a id="member-ports"></a>
- `readonly ports: readonly (Port | { readonly fixed: true; })[]` — Input, output and case. Only the case may be fixed.
<a id="member-gears"></a>
- `readonly gears: readonly number[]` — Positive input/output speed reductions in descending order.
<a id="member-reverseratio"></a>
- `readonly reverseRatio?: number` — Positive magnitude of the reverse reduction.
<a id="member-shiftbands"></a>
- `readonly shiftBands?: readonly NumericInput[]` — Input shaft [downshift, upshift] thresholds in rad/s relative to the case.
<a id="member-selector"></a>
- `readonly selector?: ShaftGearSelector` — -1 reverse, 0 neutral, 1..N forward. Default auto with bands or first without.
<a id="member-torquelimit"></a>
- `readonly torqueLimit: number` — Fully engaged and synchronizer-only torque limits at the input, in N m.
<a id="member-synchronizertorque"></a>
- `readonly synchronizerTorque: number` — *Unverified: no doc comment*
<a id="member-thermal"></a>
- `readonly thermal?: ClutchThermalOptions` — One independent friction pack per gear, including reverse.
<a id="member-synctolerance"></a>
- `readonly syncTolerance?: number` — Maximum relative speed for synchronizer handoff, in rad/s.
<a id="member-releasetime"></a>
- `readonly releaseTime?: number` — Opening ramp, disengaged wait, closing ramp and minimum automatic hold in s.
<a id="member-neutraltime"></a>
- `readonly neutralTime?: number` — *Unverified: no doc comment*
<a id="member-engagetime"></a>
- `readonly engageTime?: number` — *Unverified: no doc comment*
<a id="member-minimumhold"></a>
- `readonly minimumHold?: number` — *Unverified: no doc comment*

## See Also

[`addShaftGearbox`](addShaftGearbox.md) · [`getShaftGearboxState`](getShaftGearboxState.md) · [`removeShaftGearbox`](removeShaftGearbox.md) · [`setShaftGearbox`](setShaftGearbox.md) · [`ShaftGearboxState`](ShaftGearboxState.md) · [`ShaftGearSelector`](ShaftGearSelector.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/shaft-gearbox.ts#L24`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/joints/shaft-gearbox.ts#L24)

<!-- END GENERATED -->
