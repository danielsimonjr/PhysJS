[PhysJS Reference](../../index.md) / [Continuum](index.md) / TriangleShellEdgeLoad

# TriangleShellEdgeLoad

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/triangle-boundary.ts:10`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/triangle-boundary.ts#L10)

**Usage**

```ts
interface TriangleShellEdgeLoad
```

N/m at the two ends of a boundary edge, interpolated linearly along it.

## Import

```ts
import type { TriangleShellEdgeLoad } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TriangleShellEdgeLoad
```

## Public Members

<a id="member-nodes"></a>
- `readonly nodes: readonly number[]` — *Unverified: no doc comment*
<a id="member-traction"></a>
- `readonly traction: Vec` — *Unverified: no doc comment*
<a id="member-endtraction"></a>
- `readonly endTraction?: Vec` — End traction defaults to the start traction.
<a id="member-frame"></a>
- `readonly frame?: "world" | "edge"` — World axes (default), or edge tangent, normal × tangent and face normal.
<a id="member-length"></a>
- `readonly length?: "reference" | "current"` — Integrate per metre of reference (default) or current length.
<a id="member-scale"></a>
- `readonly scale?: number` — Dimensionless load multiplier, initially 1 by default.

## See Also

[`TriangleShellSlope`](TriangleShellSlope.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md) · [`AdaptiveStepReport`](AdaptiveStepReport.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/triangle-boundary.ts#L10`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/triangle-boundary.ts#L10)

<!-- END GENERATED -->
