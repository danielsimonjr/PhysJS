[PhysJS Reference](../../index.md) / [Continuum](index.md) / WagnerFrameNode

# WagnerFrameNode

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/wagner-frame.ts:45`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/wagner-frame.ts#L45)

**Usage**

```ts
interface WagnerFrameNode
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { WagnerFrameNode } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface WagnerFrameNode
```

## Public Members

<a id="member-prescribed"></a>
- `readonly prescribed?: readonly number[]` — Seven prescribed values on constrained axes. Free entries must be zero.
<a id="member-fixed"></a>
- `readonly fixed?: readonly boolean[]` — Seven flags. The seventh restrains warping independently of twist.
<a id="member-load"></a>
- `readonly load?: readonly number[]` — World force and moment, then generalized bimoment (N m²).
<a id="member-warpingspring"></a>
- `readonly warpingSpring?: number` — Elastic restraint against warping in N m³. Zero by default.
<a id="member-position"></a>
- `readonly position: readonly number[]` — *Unverified: no doc comment*
<a id="member-mass"></a>
- `readonly mass?: number` — Optional point mass (kg) and principal moments about world axes (kg m²).
<a id="member-inertia"></a>
- `readonly inertia?: readonly number[]` — *Unverified: no doc comment*

## See Also

[`createSparseWagnerFrame`](createSparseWagnerFrame.md) · [`createWagnerFrame`](createWagnerFrame.md) · [`setWagnerFrameLoads`](setWagnerFrameLoads.md) · [`solveSparseWagnerFrame`](solveSparseWagnerFrame.md) · [`solveWagnerFrame`](solveWagnerFrame.md) · [`SparseWagnerFrame`](SparseWagnerFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/wagner-frame.ts#L45`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/wagner-frame.ts#L45)

<!-- END GENERATED -->
