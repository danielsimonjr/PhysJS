[PhysJS Reference](../../index.md) / [Continuum](index.md) / Granular

# Granular

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/granular.ts:23`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/granular.ts#L23)

**Usage**

```ts
interface Granular
```

State of a granular particle system.

## Import

```ts
import type { Granular } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Granular
```

## Public Members

<a id="member-type"></a>
- `readonly type: "granular"` — *Unverified: no doc comment*
<a id="member-position"></a>
- `readonly position: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-velocity"></a>
- `readonly velocity: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-spin"></a>
- `readonly spin: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-radius"></a>
- `readonly radius: number` — *Unverified: no doc comment*
<a id="member-particlemass"></a>
- `readonly particleMass: number` — *Unverified: no doc comment*
<a id="member-inertia"></a>
- `readonly inertia: number` — *Unverified: no doc comment*
<a id="member-stiffness"></a>
- `readonly stiffness: number` — *Unverified: no doc comment*
<a id="member-damping"></a>
- `readonly damping: number` — *Unverified: no doc comment*
<a id="member-friction"></a>
- `readonly friction: number` — *Unverified: no doc comment*
<a id="member-gravity"></a>
- `readonly gravity: readonly number[]` — *Unverified: no doc comment*
<a id="member-bounds"></a>
- `readonly bounds?: { readonly min: readonly number[]; readonly max: readonly number[]; }` — *Unverified: no doc comment*
<a id="member-time"></a>
- `time: number` — *Unverified: no doc comment*

## See Also

[`createGranular`](createGranular.md) · [`GranularOptions`](GranularOptions.md) · [`stepGranular`](stepGranular.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/granular.ts#L23`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/granular.ts#L23)

<!-- END GENERATED -->
