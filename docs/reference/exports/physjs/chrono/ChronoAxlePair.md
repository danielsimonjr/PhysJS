[PhysJS Reference](../../index.md) / [chrono](index.md) / ChronoAxlePair

# ChronoAxlePair

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/chrono-vehicle.ts:38`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/chrono-vehicle.ts#L38)

**Usage**

```ts
type ChronoAxlePair
```

Single subsystem applied to both axles, a `[front, rear]` tuple, or `{ front, rear? }`.

## Import

```ts
import type { ChronoAxlePair } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type ChronoAxlePair<T> = T | readonly [T, T] | { readonly front: T; readonly rear?: T };
```

## See Also

[`ChronoJsonSource`](ChronoJsonSource.md) · [`ChronoVehicleImportOptions`](ChronoVehicleImportOptions.md) · [`ChronoVehicleJsonInput`](ChronoVehicleJsonInput.md) · [`importChronoVehicleJson`](importChronoVehicleJson.md) · [`ImportedChronoChassis`](ImportedChronoChassis.md) · [`ImportedChronoVehicle`](ImportedChronoVehicle.md)

## Reference

- [Public API index](../../../API.md)
- [chrono category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/chrono-vehicle.ts#L38`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/chrono-vehicle.ts#L38)

<!-- END GENERATED -->
