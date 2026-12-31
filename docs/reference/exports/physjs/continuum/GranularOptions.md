[PhysJS Reference](../../index.md) / [Continuum](index.md) / GranularOptions

# GranularOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/granular.ts:6`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/granular.ts#L6)

**Usage**

```ts
interface GranularOptions
```

Initial conditions and controls for granular particles.

## Import

```ts
import type { GranularOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface GranularOptions
```

## Public Members

<a id="member-positions"></a>
- `readonly positions: readonly (readonly number[])[]` — *Unverified: no doc comment*
<a id="member-velocities"></a>
- `readonly velocities?: readonly (readonly number[])[]` — *Unverified: no doc comment*
<a id="member-spins"></a>
- `readonly spins?: readonly (readonly number[])[]` — *Unverified: no doc comment*
<a id="member-radius"></a>
- `readonly radius: number` — *Unverified: no doc comment*
<a id="member-particlemass"></a>
- `readonly particleMass: number` — *Unverified: no doc comment*
<a id="member-stiffness"></a>
- `readonly stiffness: number` — Normal contact stiffness in N/m.
<a id="member-damping"></a>
- `readonly damping?: number` — Normal dashpot coefficient in N s/m.
<a id="member-friction"></a>
- `readonly friction?: number` — *Unverified: no doc comment*
<a id="member-gravity"></a>
- `readonly gravity?: readonly number[]` — *Unverified: no doc comment*
<a id="member-bounds"></a>
- `readonly bounds?: { readonly min: readonly number[]; readonly max: readonly number[]; }` — Physical wall planes.

## See Also

[`createGranular`](createGranular.md) · [`Granular`](Granular.md) · [`stepGranular`](stepGranular.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/granular.ts#L6`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/granular.ts#L6)

<!-- END GENERATED -->
