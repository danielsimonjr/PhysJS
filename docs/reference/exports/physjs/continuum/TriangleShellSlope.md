[PhysJS Reference](../../index.md) / [Continuum](index.md) / TriangleShellSlope

# TriangleShellSlope

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/triangle-boundary.ts:24`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/triangle-boundary.ts#L24)

**Usage**

```ts
interface TriangleShellSlope
```

Fixed tangent plane on a supported edge with optional prescribed rotation.

## Import

```ts
import type { TriangleShellSlope } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TriangleShellSlope
```

## Public Members

<a id="member-nodes"></a>
- `readonly nodes: readonly number[]` — *Unverified: no doc comment*
<a id="member-angle"></a>
- `readonly angle?: number` — Radians from the rest face about the directed edge, positive by the right hand rule.

## See Also

[`TriangleShellEdgeLoad`](TriangleShellEdgeLoad.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md) · [`AdaptiveStepReport`](AdaptiveStepReport.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/triangle-boundary.ts#L24`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/triangle-boundary.ts#L24)

<!-- END GENERATED -->
