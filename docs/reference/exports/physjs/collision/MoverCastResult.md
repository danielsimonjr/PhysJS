[PhysJS Reference](../../index.md) / [Collision](index.md) / MoverCastResult

# MoverCastResult

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:1044`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/collision/queries.ts#L1044)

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
- Source [`functions/src/collision/queries.ts#L1044`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/collision/queries.ts#L1044)

<!-- END GENERATED -->
