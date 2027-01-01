[PhysJS Reference](../../index.md) / [Continuum](index.md) / PeridynamicNode

# PeridynamicNode

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/peridynamics.ts:5`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/peridynamics.ts#L5)

**Usage**

```ts
interface PeridynamicNode
```

Node of a nonlocal bond model.

## Import

```ts
import type { PeridynamicNode } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface PeridynamicNode
```

## Public Members

<a id="member-position"></a>
- `readonly position: readonly number[]` — Reference position in m and represented volume in m³.
<a id="member-volume"></a>
- `readonly volume: number` — *Unverified: no doc comment*
<a id="member-velocity"></a>
- `readonly velocity?: readonly number[]` — *Unverified: no doc comment*
<a id="member-load"></a>
- `readonly load?: readonly number[]` — Persistent force in N.
<a id="member-fixed"></a>
- `readonly fixed?: readonly boolean[]` — Pin selected Cartesian components at their current positions.

## See Also

[`createPeridynamics`](createPeridynamics.md) · [`PeridynamicBond`](PeridynamicBond.md) · [`peridynamicResponse`](peridynamicResponse.md) · [`Peridynamics`](Peridynamics.md) · [`PeridynamicsOptions`](PeridynamicsOptions.md) · [`peridynamicTimeStep`](peridynamicTimeStep.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/peridynamics.ts#L5`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/peridynamics.ts#L5)

<!-- END GENERATED -->
