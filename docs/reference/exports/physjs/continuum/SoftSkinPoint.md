[PhysJS Reference](../../index.md) / [Continuum](index.md) / SoftSkinPoint

# SoftSkinPoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-skin.ts:164`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/soft-skin.ts#L164)

**Usage**

```ts
interface SoftSkinPoint
```

Sample on a deforming skin.

## Import

```ts
import type { SoftSkinPoint } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoftSkinPoint
```

## Public Members

<a id="member-skin"></a>
- `readonly skin: SoftSkin` — *Unverified: no doc comment*
<a id="member-element"></a>
- `readonly element: number` — Original element ID, stable across index compaction.
<a id="member-barycentric"></a>
- `readonly barycentric: readonly number[]` — *Unverified: no doc comment*
<a id="member-topologyversion"></a>
- `readonly topologyVersion: number` — *Unverified: no doc comment*
<a id="member-point"></a>
- `readonly point: readonly number[]` — *Unverified: no doc comment*
<a id="member-velocity"></a>
- `readonly velocity: readonly number[]` — *Unverified: no doc comment*
<a id="member-particles"></a>
- `readonly particles: readonly number[]` — *Unverified: no doc comment*
<a id="member-weights"></a>
- `readonly weights: readonly number[]` — *Unverified: no doc comment*

## See Also

[`applySoftSkinForce`](applySoftSkinForce.md) · [`applySoftSkinImpulse`](applySoftSkinImpulse.md) · [`sampleSoftSkin`](sampleSoftSkin.md) · [`SoftSkinBuffers`](SoftSkinBuffers.md) · [`softSkinVertex`](softSkinVertex.md) · [`updateSoftSkin`](updateSoftSkin.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-skin.ts#L164`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/soft-skin.ts#L164)

<!-- END GENERATED -->
