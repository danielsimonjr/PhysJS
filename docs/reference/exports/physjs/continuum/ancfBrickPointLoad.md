[PhysJS Reference](../../index.md) / [Continuum](index.md) / ancfBrickPointLoad

# ancfBrickPointLoad

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-brick.ts:274`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/ancf-brick.ts#L274)

**Usage**

```ts
ancfBrickPointLoad(s, index, xi, eta, zeta, force, couple)
```

Apply a world force and optional spatial couple by virtual translation and half the spatial curl at a material point in the current configuration.

## Import

```ts
import { ancfBrickPointLoad } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function ancfBrickPointLoad(s: Model, index: number, xi: number, eta: number, zeta: number, force: readonly number[], couple?: readonly number[]): Float64Array<ArrayBufferLike>
```

## See Also

[`AncfBrick`](AncfBrick.md) · [`AncfBrickCell`](AncfBrickCell.md) · [`AncfBrickElement`](AncfBrickElement.md) · [`ancfBrickFace`](ancfBrickFace.md) · [`AncfBrickNode`](AncfBrickNode.md) · [`AncfBrickOptions`](AncfBrickOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-brick.ts#L274`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/ancf-brick.ts#L274)

<!-- END GENERATED -->
