[PhysJS Reference](../../index.md) / [Collision](index.md) / BodyPoseOverride

# BodyPoseOverride

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/body-queries.ts:71`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/collision/body-queries.ts#L71)

**Usage**

```ts
interface BodyPoseOverride
```

Optional hypothetical placement of a body for whole-body world queries.

## Import

```ts
import type { BodyPoseOverride } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BodyPoseOverride
```

## Public Members

<a id="member-position"></a>
- `readonly position?: NumericInput` — Hypothetical world position (defaults to the body's current position).
<a id="member-rotation"></a>
- `readonly rotation?: NumericInput` — Hypothetical world orientation (defaults to the body's current rotation).
<a id="member-frame"></a>
- `readonly frame?: BodyQueryFrame` — Interpret `position`/`rotation` in the solver COM frame (default) or authored origin frame.

## See Also

[`BodyCastHit`](BodyCastHit.md) · [`BodyCastOptions`](BodyCastOptions.md) · [`BodyMoverOptions`](BodyMoverOptions.md) · [`bodyPartCastOptions`](bodyPartCastOptions.md) · [`BodyProjectionOptions`](BodyProjectionOptions.md) · [`BodyQueryFrame`](BodyQueryFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/body-queries.ts#L71`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/collision/body-queries.ts#L71)

<!-- END GENERATED -->
