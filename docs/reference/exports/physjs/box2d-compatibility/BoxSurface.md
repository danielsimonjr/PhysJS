[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / BoxSurface

# BoxSurface

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/box-material.ts:20`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/box-material.ts#L20)

**Usage**

```ts
interface BoxSurface
```

Native material identifier and tangential motion of a Box surface.

## Import

```ts
import type { BoxSurface } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BoxSurface
```

## Public Members

<a id="member-usermaterialid"></a>
- `readonly userMaterialId: bigint` — Native unsigned 64-bit application identifier.
<a id="member-tangentspeed"></a>
- `readonly tangentSpeed?: number` — Box2D speed along the right perpendicular to the contact normal, m/s.
<a id="member-tangentvelocity"></a>
- `readonly tangentVelocity?: readonly number[]` — Box3D velocity in the compound child frame, or native body frame otherwise, m/s.
<a id="member-materialindex"></a>
- `readonly materialIndex?: number` — Slot in a Box3D mesh, height field or compound palette. Defaults to zero.
<a id="member-compoundchild"></a>
- `readonly compoundChild?: { readonly ordinal: number; readonly rotation: readonly number[]; }` — Compound hull or mesh ordinal and rotation relative to the native body frame.
<a id="member-unusedslotzero"></a>
- `readonly unusedSlotZero?: Readonly<NativeMaterial>` — Box3D palette entry retained on the first part when no part uses slot zero. It becomes active on replacement by a sphere or capsule.

## See Also

[`BoxMaterialEdit`](BoxMaterialEdit.md) · [`BoxMixCallback`](BoxMixCallback.md) · [`MaterialMixCallback`](MaterialMixCallback.md) · [`materialMixHooks`](materialMixHooks.md) · [`MaterialMixOptions`](MaterialMixOptions.md) · [`withMaterialMix`](withMaterialMix.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-material.ts#L20`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/box-material.ts#L20)

<!-- END GENERATED -->
