[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / BoxMaterialEdit

# BoxMaterialEdit

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/box-material.ts:335`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/box-material.ts#L335)

**Usage**

```ts
interface BoxMaterialEdit
```

An indexed material assignment observed by the host but missing from a Box3D command stream.

## Import

```ts
import type { BoxMaterialEdit } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BoxMaterialEdit
```

## Public Members

<a id="member-materialindex"></a>
- `readonly materialIndex: number` — *Unverified: no doc comment*
<a id="member-friction"></a>
- `readonly friction: number` — *Unverified: no doc comment*
<a id="member-restitution"></a>
- `readonly restitution: number` — *Unverified: no doc comment*
<a id="member-rollingresistance"></a>
- `readonly rollingResistance: number` — *Unverified: no doc comment*
<a id="member-usermaterialid"></a>
- `readonly userMaterialId: bigint` — *Unverified: no doc comment*
<a id="member-tangentvelocity"></a>
- `readonly tangentVelocity: readonly number[]` — *Unverified: no doc comment*
<a id="member-afterframe"></a>
- `readonly afterFrame: number` — Apply after this many recorded frames, before the next command. Zero means the initial image.
<a id="member-aftercommands"></a>
- `readonly afterCommands?: number` — Skip this many non-step commands since the indicated frame. Defaults to zero.
<a id="member-shapeid"></a>
- `readonly shapeId: bigint` — *Unverified: no doc comment*

## See Also

[`BoxMixCallback`](BoxMixCallback.md) · [`BoxSurface`](BoxSurface.md) · [`MaterialMixCallback`](MaterialMixCallback.md) · [`materialMixHooks`](materialMixHooks.md) · [`MaterialMixOptions`](MaterialMixOptions.md) · [`withMaterialMix`](withMaterialMix.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-material.ts#L335`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/box-material.ts#L335)

<!-- END GENERATED -->
