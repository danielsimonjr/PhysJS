[PhysJS Reference](../../index.md) / [Core Configuration](index.md) / CollisionDefaults

# CollisionDefaults

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`core/src/config.ts:33`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/core/src/config.ts#L33)

**Usage**

```ts
interface CollisionDefaults
```

Collision settings used by the broadphase, narrowphase and queries.

## Import

```ts
import type { CollisionDefaults } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface CollisionDefaults
```

## Public Members

<a id="member-margin"></a>
- `readonly margin: number` — `findContacts` reports pairs whose surfaces are at most this far apart, metres.
<a id="member-tolerance"></a>
- `readonly tolerance: number` — GJK and EPA convergence and degeneracy tolerance, metres.
<a id="member-maxiterations"></a>
- `readonly maxIterations: number` — Iteration cap of GJK and of EPA.
<a id="member-featurealignment"></a>
- `readonly featureAlignment: number` — A segment counts as facing a direction when its cosine to it is at most this.
<a id="member-maxmanifoldpoints"></a>
- `readonly maxManifoldPoints: number` — Most points kept in one contact manifold.
<a id="member-planarhalfdepth"></a>
- `readonly planarHalfDepth: number` — Half the z thickness 2-D shapes are extruded by in a `dims: 2` world, metres.

## See Also

[`COLLISION_DEFAULTS`](COLLISION_DEFAULTS.md) · [`SOLVER_DEFAULTS`](SOLVER_DEFAULTS.md) · [`SolverDefaults`](SolverDefaults.md) · [`SUPPORTED_DIMS`](SUPPORTED_DIMS.md) · [`WORLD_DEFAULTS`](WORLD_DEFAULTS.md)

## Reference

- [Public API index](../../../API.md)
- [Core Configuration category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/config.ts#L33`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/core/src/config.ts#L33)

<!-- END GENERATED -->
