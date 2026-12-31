[PhysJS Reference](../../index.md) / [Tires](index.md) / loadFialaTireJson

# loadFialaTireJson

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/chrono-fiala.ts:222`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/chrono-fiala.ts#L222)

**Usage**

```ts
loadFialaTireJson(source)
```

Import a Chrono Vehicle FialaTire JSON file in SI units. Mass (kg) and principal inertia (kg m²) are tire-only, excluding the rim and carrier.

## Import

```ts
import { loadFialaTireJson } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function loadFialaTireJson(source: string): { radius: number; tire: ChronoFialaModel; tireDamping: number; mass: number; inertia: readonly number[]; ignored: string[]; }
```

## See Also

[`ChronoFialaModel`](ChronoFialaModel.md) · [`chronoFialaNormalForce`](chronoFialaNormalForce.md) · [`applyShellTire`](applyShellTire.md) · [`createShellTire`](createShellTire.md) · [`estimateTMsimpleTire`](estimateTMsimpleTire.md) · [`evaluateTire`](evaluateTire.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/chrono-fiala.ts#L222`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/chrono-fiala.ts#L222)

<!-- END GENERATED -->
