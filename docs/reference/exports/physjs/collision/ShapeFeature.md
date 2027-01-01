[PhysJS Reference](../../index.md) / [Collision](index.md) / ShapeFeature

# ShapeFeature

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/projection.ts:11`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/collision/projection.ts#L11)

**Usage**

```ts
interface ShapeFeature
```

A local feature of the sharp core. Where present, interpolate the indexed descriptor vertices using weights to recover the core witness.

## Import

```ts
import type { ShapeFeature } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShapeFeature
```

## Public Members

<a id="member-type"></a>
- `readonly type: "vertex" | "edge" | "face"` — *Unverified: no doc comment*
<a id="member-id"></a>
- `readonly id: number` — *Unverified: no doc comment*
<a id="member-vertices"></a>
- `readonly vertices?: readonly number[]` — *Unverified: no doc comment*
<a id="member-weights"></a>
- `readonly weights?: readonly number[]` — *Unverified: no doc comment*

## See Also

[`SurfaceProjection`](SurfaceProjection.md) · [`aabbOverlap`](aabbOverlap.md) · [`addTriangleMesh`](addTriangleMesh.md) · [`BodyCastHit`](BodyCastHit.md) · [`BodyCastOptions`](BodyCastOptions.md) · [`BodyMoverOptions`](BodyMoverOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/projection.ts#L11`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/collision/projection.ts#L11)

<!-- END GENERATED -->
