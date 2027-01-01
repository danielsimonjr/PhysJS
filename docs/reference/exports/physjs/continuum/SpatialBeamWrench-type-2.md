[PhysJS Reference](../../index.md) / [Continuum](index.md) / SpatialBeamWrench

# SpatialBeamWrench

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/continuum/beam-wrench.ts:40`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/beam-wrench.ts#L40)

**Usage**

```ts
type SpatialBeamWrench
```

A moving point wrench, or a uniform load per reference metre. Coordinates run over the entire member in normalized knot space.

## Import

```ts
import type { SpatialBeamWrench } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type SpatialBeamWrench = {
  /** Index in options.elements, before span expansion. */
  readonly member: number;
  /** Three forces followed by three moments, in N and N m for point loads. */
  readonly wrench: readonly number[];
  /** 'section' makes both vectors follow the instantaneous directors. */
  readonly frame?: 'world' | 'section';
  /** Material offset from the centerline in local metres. */
  readonly offset?: readonly number[];
  /** The default enforces exact virtual work. The native rule selects
   * midpoint line integration, nodal body-axis moments and Chrono 10
   * active block indexing. Fully fixed controls can shift the applied load. */
  readonly convention?: 'variational' | 'chrono-10';
} & (
  | { readonly at: number; readonly interval?: never }
  | { readonly interval: readonly number[]; readonly at?: never }
);
```

## See Also

[`setSpatialBeamWrench`](setSpatialBeamWrench.md) · [`spatialBeamWrench`](spatialBeamWrench.md) · [`SpatialWrenchResult`](SpatialWrenchResult.md) · [`SpatialWrenchState`](SpatialWrenchState.md) · [`SpatialWrenchStation`](SpatialWrenchStation.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/beam-wrench.ts#L40`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/beam-wrench.ts#L40)

<!-- END GENERATED -->
