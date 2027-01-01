[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / BoxBodyFrame

# BoxBodyFrame

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/box-mass.ts:54`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/box-mass.ts#L54)

**Usage**

```ts
interface BoxBodyFrame
```

Pose of the PhysJS mass frame in native body coordinates. XYZ and WXYZ, even in 2D.

## Import

```ts
import type { BoxBodyFrame } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BoxBodyFrame
```

## Public Members

<a id="member-center"></a>
- `readonly center: readonly number[]` — *Unverified: no doc comment*
<a id="member-rotation"></a>
- `readonly rotation: readonly number[]` — *Unverified: no doc comment*

## See Also

[`getBoxBodyPose`](getBoxBodyPose.md) · [`applyWind`](applyWind.md) · [`box3DContactHooks`](box3DContactHooks.md) · [`Box3DContactOptions`](Box3DContactOptions.md) · [`Box3DMixCallback`](Box3DMixCallback.md) · [`BoxBodyCastOptions`](BoxBodyCastOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-mass.ts#L54`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/box-mass.ts#L54)

<!-- END GENERATED -->
