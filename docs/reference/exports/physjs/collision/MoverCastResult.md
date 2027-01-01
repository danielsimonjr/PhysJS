[PhysJS Reference](../../index.md) / [Collision](index.md) / MoverCastResult

# MoverCastResult

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:1044`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/collision/queries.ts#L1044)

**Usage**

```ts
interface MoverCastResult
```

Result of {@link castMover}. On a miss, `fraction` equals `maxFraction` and `hit` is omitted.

## Import

```ts
import type { MoverCastResult } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface MoverCastResult
```

## Public Members

<a id="member-fraction"></a>
- `readonly fraction: number` — Earliest blocking travel fraction in `[0, maxFraction]`.
<a id="member-hit"></a>
- `readonly hit?: ShapeCastHit` — Earliest blocking hit, if any.

## See Also

[`BodyOverlapOptions`](BodyOverlapOptions.md) · [`castMover`](castMover.md) · [`CastOptions`](CastOptions.md) · [`CastVisit`](CastVisit.md) · [`characterContactPatches`](characterContactPatches.md) · [`characterContacts`](characterContacts.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L1044`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/collision/queries.ts#L1044)

<!-- END GENERATED -->
