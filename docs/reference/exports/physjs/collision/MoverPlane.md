[PhysJS Reference](../../index.md) / [Collision](index.md) / MoverPlane

# MoverPlane

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:578`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/collision/queries.ts#L578)

**Usage**

```ts
interface MoverPlane
```

Collision plane with the body and collider that constrain motion.

## Import

```ts
import type { MoverPlane } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface MoverPlane
```

## Public Members

<a id="member-body"></a>
- `readonly body: BodyHandle` — *Unverified: no doc comment*
<a id="member-collider"></a>
- `readonly collider: ColliderHandle` — *Unverified: no doc comment*
<a id="member-normal"></a>
- `readonly normal: number[]` — *Unverified: no doc comment*
<a id="member-point"></a>
- `readonly point: number[]` — Obstacle core witness relative to the query origin, along world axes.
<a id="member-offset"></a>
- `readonly offset: number` — *Unverified: no doc comment*
<a id="member-pushlimit"></a>
- `readonly pushLimit?: number` — Maximum correction in metres. Defaults to Infinity.
<a id="member-clipvelocity"></a>
- `readonly clipVelocity?: boolean` — Clip inward velocity after a positive push. Defaults to true.

## See Also

[`BodyOverlapOptions`](BodyOverlapOptions.md) · [`castMover`](castMover.md) · [`CastOptions`](CastOptions.md) · [`CastVisit`](CastVisit.md) · [`characterContactPatches`](characterContactPatches.md) · [`characterContacts`](characterContacts.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L578`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/collision/queries.ts#L578)

<!-- END GENERATED -->
