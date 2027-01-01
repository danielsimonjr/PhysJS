[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfBrickCell

# AncfBrickCell

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-brick.ts:54`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/ancf-brick.ts#L54)

**Usage**

```ts
interface AncfBrickCell
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { AncfBrickCell } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfBrickCell
```

## Public Members

<a id="member-family"></a>
- `readonly family: "3843"` — *Unverified: no doc comment*
<a id="member-lengthz"></a>
- `readonly lengthZ: number` — *Unverified: no doc comment*
<a id="member-nodes"></a>
- `readonly nodes: readonly number[]` — *Unverified: no doc comment*
<a id="member-dofs"></a>
- `readonly dofs: readonly number[]` — *Unverified: no doc comment*
<a id="member-initial"></a>
- `readonly initial: V[]` — *Unverified: no doc comment*
<a id="member-layers"></a>
- `readonly layers: readonly AncfBeamLayerState[]` — *Unverified: no doc comment*
<a id="member-points"></a>
- `readonly points: GaussPoint[]` — *Unverified: no doc comment*
<a id="member-assumed"></a>
- `readonly assumed?: AssumedPanel` — *Unverified: no doc comment*
<a id="member-depth"></a>
- `readonly depth: readonly [number, number]` — Through-thickness range for the positive-Jacobian test.
<a id="member-determinant"></a>
- `readonly determinant: readonly number[]` — *Unverified: no doc comment*
<a id="member-boundary"></a>
- `readonly boundary?: AncfBrickBoundary` — *Unverified: no doc comment*
<a id="member-lengthx"></a>
- `readonly lengthX: number` — *Unverified: no doc comment*
<a id="member-lengthy"></a>
- `readonly lengthY: number` — *Unverified: no doc comment*
<a id="member-thickness"></a>
- `readonly thickness: number` — *Unverified: no doc comment*
<a id="member-midsurfaceoffset"></a>
- `readonly midsurfaceOffset: number` — *Unverified: no doc comment*
<a id="member-formulation"></a>
- `readonly formulation: "chrono-10" | "section"` — *Unverified: no doc comment*
<a id="member-integration"></a>
- `readonly integration: "full" | "standard"` — *Unverified: no doc comment*

## See Also

[`AncfBrick`](AncfBrick.md) · [`AncfBrickElement`](AncfBrickElement.md) · [`ancfBrickFace`](ancfBrickFace.md) · [`AncfBrickNode`](AncfBrickNode.md) · [`AncfBrickOptions`](AncfBrickOptions.md) · [`ancfBrickPointLoad`](ancfBrickPointLoad.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-brick.ts#L54`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/ancf-brick.ts#L54)

<!-- END GENERATED -->
