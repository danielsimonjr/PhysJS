[PhysJS Reference](../../index.md) / [Tires](index.md) / Pac02TirOptions

# Pac02TirOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/pac02-tir.ts:4`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/pac02-tir.ts#L4)

**Usage**

```ts
interface Pac02TirOptions
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { Pac02TirOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Pac02TirOptions
```

## Public Members

<a id="member-interpretation"></a>
- `readonly interpretation?: "chrono10" | "coefficients"` — Preserve the calibration by default. Choose chrono10 for replay of the native 10.0.0 file loader and its zero fitted camber.
<a id="member-referencefriction"></a>
- `readonly referenceFriction?: number` — Road coefficient of the calibration surface. Defaults to 0.8.
<a id="member-relaxation"></a>
- `readonly relaxation?: "backwardEuler" | "exponential" | undefined` — Apply the PTX and PTY fits as optional transient slip states.

## See Also

[`loadPac02Tir`](loadPac02Tir.md) · [`applyShellTire`](applyShellTire.md) · [`ChronoFialaModel`](ChronoFialaModel.md) · [`chronoFialaNormalForce`](chronoFialaNormalForce.md) · [`createShellTire`](createShellTire.md) · [`estimateTMsimpleTire`](estimateTMsimpleTire.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/pac02-tir.ts#L4`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/pac02-tir.ts#L4)

<!-- END GENERATED -->
