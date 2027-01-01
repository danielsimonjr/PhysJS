[PhysJS Reference](../../index.md) / [Collision](index.md) / BodyTargetOptions

# BodyTargetOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/body-queries.ts:81`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/collision/body-queries.ts#L81)

**Usage**

```ts
interface BodyTargetOptions
```

Optional hypothetical placement of the target body for single-body queries.

## Import

```ts
import type { BodyTargetOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BodyTargetOptions
```

## Public Members

<a id="member-bodyposition"></a>
- `readonly bodyPosition?: NumericInput` — Hypothetical world position of the target body (defaults to its current position).
<a id="member-bodyrotation"></a>
- `readonly bodyRotation?: NumericInput` — Hypothetical world orientation of the target body (defaults to its current rotation).
<a id="member-bodyframe"></a>
- `readonly bodyFrame?: BodyQueryFrame` — Interpret `bodyPosition`/`bodyRotation` in the solver COM frame (default) or authored origin frame.

## See Also

[`BodyCastHit`](BodyCastHit.md) · [`BodyCastOptions`](BodyCastOptions.md) · [`BodyMoverOptions`](BodyMoverOptions.md) · [`bodyPartCastOptions`](bodyPartCastOptions.md) · [`BodyPoseOverride`](BodyPoseOverride.md) · [`BodyProjectionOptions`](BodyProjectionOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/body-queries.ts#L81`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/collision/body-queries.ts#L81)

<!-- END GENERATED -->
