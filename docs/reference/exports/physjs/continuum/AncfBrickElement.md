[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfBrickElement

# AncfBrickElement

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-brick.ts:29`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/ancf-brick.ts#L29)

**Usage**

```ts
type AncfBrickElement
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { AncfBrickElement } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type AncfBrickElement = {
  /** A–D counterclockwise from (−,−) on the lower face, E–H above. */
  readonly nodes: readonly number[];
  readonly lengthX: number;
  readonly lengthY: number;
  readonly lengthZ: number;
  readonly density: number;
  readonly alphaDamp?: number;
  /** Local reference chart and exact mass by default. Chrono 10 uses world axes and 4³ inertia quadrature. */
  readonly formulation?: 'chrono-10' | 'section';
  /** Additional rotation of the material basis as a unit [w,x,y,z] quaternion. */
  readonly materialRotation?: readonly number[];
  /** Either 4³ (Chrono standard) or 7³ material stations. */
  readonly integration?: 'standard' | 'full';
} & (
  | { readonly young: number; readonly poisson: number; readonly orthotropic?: never }
  | { readonly orthotropic: AncfBeamOrthotropy; readonly young?: never; readonly poisson?: never }
);
```

## See Also

[`AncfBrick`](AncfBrick.md) · [`AncfBrickCell`](AncfBrickCell.md) · [`ancfBrickFace`](ancfBrickFace.md) · [`AncfBrickNode`](AncfBrickNode.md) · [`AncfBrickOptions`](AncfBrickOptions.md) · [`ancfBrickPointLoad`](ancfBrickPointLoad.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-brick.ts#L29`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/ancf-brick.ts#L29)

<!-- END GENERATED -->
