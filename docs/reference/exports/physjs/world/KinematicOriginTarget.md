[PhysJS Reference](../../index.md) / [World](index.md) / KinematicOriginTarget

# KinematicOriginTarget

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/world/targets.ts:45`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/targets.ts#L45)

**Usage**

```ts
interface KinematicOriginTarget
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { KinematicOriginTarget } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface KinematicOriginTarget
```

## Public Members

<a id="member-position"></a>
- `readonly position?: NumericInput` — Absolute position of the authored origin. Retains the pending position if omitted.
<a id="member-rotation"></a>
- `readonly rotation?: NumericInput` — Absolute orientation of the authored axes. Retains the pending orientation if omitted.
<a id="member-angularsteplimit"></a>
- `readonly angularStepLimit?: number` — Maximum rotation used for contact velocities in one frame, radians. Defaults to π/4.

## See Also

[`getKinematicMotion`](getKinematicMotion.md) · [`getNextBodyOriginPose`](getNextBodyOriginPose.md) · [`setKinematicOriginTarget`](setKinematicOriginTarget.md) · [`setKinematicTarget`](setKinematicTarget.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/targets.ts#L45`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/targets.ts#L45)

<!-- END GENERATED -->
