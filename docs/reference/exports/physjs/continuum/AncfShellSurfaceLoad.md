[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfShellSurfaceLoad

# AncfShellSurfaceLoad

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell-surface.ts:28`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/ancf-shell-surface.ts#L28)

**Usage**

```ts
interface AncfShellSurfaceLoad
```

Surface values are constant over the element or bilinear from its four corners.

## Import

```ts
import type { AncfShellSurfaceLoad } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfShellSurfaceLoad
```

## Public Members

<a id="member-element"></a>
- `readonly element: number` — *Unverified: no doc comment*
<a id="member-zeta"></a>
- `readonly zeta?: number` — Through-thickness coordinate in [-1,1], default 0.
<a id="member-pressure"></a>
- `readonly pressure?: number | readonly number[]` — Positive along the chosen normal, in Pa.
<a id="member-traction"></a>
- `readonly traction?: VectorField` — World force per area in N/m².
<a id="member-couple"></a>
- `readonly couple?: VectorField` — World couple per area in N m/m², conjugate to local spatial spin.
<a id="member-area"></a>
- `readonly area?: "reference" | "current"` — Current or reference integration measure.
<a id="member-normal"></a>
- `readonly normal?: "geometric" | "director"` — Geometric surface normal or unit material thickness gradient.
<a id="member-order"></a>
- `readonly order?: 1 | 2 | 3 | 4 | 5 | 7` — Gauss points along each material direction.
<a id="member-scale"></a>
- `readonly scale?: number` — Initial multiplier for this field, default one.

## See Also

[`AncfShellLoadOrder`](AncfShellLoadOrder.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md) · [`AdaptiveStepReport`](AdaptiveStepReport.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-shell-surface.ts#L28`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/ancf-shell-surface.ts#L28)

<!-- END GENERATED -->
