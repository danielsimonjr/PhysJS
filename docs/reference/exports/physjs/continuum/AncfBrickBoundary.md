[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfBrickBoundary

# AncfBrickBoundary

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-brick-shape.ts:19`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/ancf-brick-shape.ts#L19)

**Usage**

```ts
interface AncfBrickBoundary
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { AncfBrickBoundary } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfBrickBoundary
```

## Public Members

<a id="member-brick"></a>
- `readonly brick: number` — Index in the model's bricks array.
<a id="member-face"></a>
- `readonly face: number` — −X, +X, −Y, +Y, −Z, +Z respectively.
<a id="member-axes"></a>
- `readonly axes: readonly [number, number, number]` — In-plane directions followed by the normal material axis.
<a id="member-corners"></a>
- `readonly corners: readonly number[]` — Local brick corners in face order.
<a id="member-dimensions"></a>
- `readonly dimensions: BrickDimensions` — *Unverified: no doc comment*

## See Also

[`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md) · [`AdaptiveStepReport`](AdaptiveStepReport.md) · [`addSoftBody`](addSoftBody.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-brick-shape.ts#L19`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/ancf-brick-shape.ts#L19)

<!-- END GENERATED -->
