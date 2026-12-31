[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfBrickOptions

# AncfBrickOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-brick.ts:47`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/ancf-brick.ts#L47)

**Usage**

```ts
interface AncfBrickOptions
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { AncfBrickOptions } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
interface AncfBrickOptions
```

## Public Members

<a id="member-family"></a>
- `readonly family: "3843"` — *Unverified: no doc comment*
<a id="member-bricks"></a>
- `readonly bricks: readonly AncfBrickElement[]` — *Unverified: no doc comment*
<a id="member-damping"></a>
- `readonly damping?: number` — *Unverified: no doc comment*
<a id="member-gravity"></a>
- `readonly gravity?: readonly number[]` — *Unverified: no doc comment*
<a id="member-nodes"></a>
- `readonly nodes: readonly AncfShellNode[]` — *Unverified: no doc comment*
<a id="member-surfaceloads"></a>
- `readonly surfaceLoads?: readonly AncfShellSurfaceLoad[]` — Additional pressure, traction and couple distributions at specified depths.
<a id="member-spherecontact"></a>
- `readonly sphereContact?: AncfShellSphereContact` — Optional prescribed or inertial rigid spheres on the shell.

## See Also

[`AncfBrick`](AncfBrick.md) · [`AncfBrickCell`](AncfBrickCell.md) · [`AncfBrickElement`](AncfBrickElement.md) · [`ancfBrickFace`](ancfBrickFace.md) · [`AncfBrickNode`](AncfBrickNode.md) · [`ancfBrickPointLoad`](ancfBrickPointLoad.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-brick.ts#L47`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/ancf-brick.ts#L47)

<!-- END GENERATED -->
