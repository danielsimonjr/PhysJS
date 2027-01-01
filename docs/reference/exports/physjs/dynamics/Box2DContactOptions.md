[PhysJS Reference](../../index.md) / [Dynamics](index.md) / Box2DContactOptions

# Box2DContactOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/dynamics/box-planar.ts:50`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/dynamics/box-planar.ts#L50)

**Usage**

```ts
type Box2DContactOptions
```

Live contact tuning. Joint recovery defaults to 60 Hz and damping ratio 2. Use the step's jointResponse map for individual overrides.

## Import

```ts
import type { Box2DContactOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type Box2DContactOptions = Partial<Omit<ContactResponse, 'frictionAfterMotion'>> & {
  /** Positive integer solves per detection and reporting interval. Defaults to one. */
  readonly substeps?: number;
  /** Optional linear speed cap applied after each substep, m/s. */
  readonly maxLinearSpeed?: number;
};
```

## See Also

[`box2DContactHooks`](box2DContactHooks.md) · [`Box2DJointEvent`](Box2DJointEvent.md) · [`box2DJointEvents`](box2DJointEvents.md) · [`Box2DJointThreshold`](Box2DJointThreshold.md) · [`Box3DJointEvent`](Box3DJointEvent.md) · [`box3DJointEvents`](box3DJointEvents.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/box-planar.ts#L50`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/dynamics/box-planar.ts#L50)

<!-- END GENERATED -->
