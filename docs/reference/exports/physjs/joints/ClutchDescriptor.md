[PhysJS Reference](../../index.md) / [Joints](index.md) / ClutchDescriptor

# ClutchDescriptor

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/joints/clutch.ts:15`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/joints/clutch.ts#L15)

**Usage**

```ts
interface ClutchDescriptor
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { ClutchDescriptor } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ClutchDescriptor<Port = string>
```

## Public Members

<a id="member-id"></a>
- `readonly id: string` — *Unverified: no doc comment*
<a id="member-ports"></a>
- `readonly ports: readonly (Port | { readonly fixed: true; })[]` — First and second rotary joints. A fixed port turns the clutch into a brake.
<a id="member-torquelimit"></a>
- `readonly torqueLimit: number | NumericInput` — Magnitude or signed [minimum, maximum] torque on the first port (N m).
<a id="member-modulation"></a>
- `readonly modulation?: number` — Capacity multiplier, clamped to [0,1]. Default 1.
<a id="member-thermal"></a>
- `readonly thermal?: ClutchThermalOptions` — Optional friction heating, cooling, fade and wear model.

## See Also

[`addClutch`](addClutch.md) · [`ClutchSettings`](ClutchSettings.md) · [`ClutchState`](ClutchState.md) · [`getClutchState`](getClutchState.md) · [`removeClutch`](removeClutch.md) · [`setClutch`](setClutch.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/clutch.ts#L15`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/joints/clutch.ts#L15)

<!-- END GENERATED -->
