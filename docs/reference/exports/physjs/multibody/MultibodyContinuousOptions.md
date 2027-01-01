[PhysJS Reference](../../index.md) / [Multibody](index.md) / MultibodyContinuousOptions

# MultibodyContinuousOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/multibody/continuous.ts:20`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/multibody/continuous.ts#L20)

**Usage**

```ts
type MultibodyContinuousOptions
```

All active, responding pairs involving a mapped link are swept.

## Import

```ts
import type { MultibodyContinuousOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type MultibodyContinuousOptions = Pick<
  ContinuousOptions,
  'substeps' | 'maxSubsteps' | 'simplexCache'
> & {
  /** Integrate a linear change in generalized velocities within each smooth slice. */
  readonly acceleration?: boolean;
};
```

## See Also

[`applyMultibodyImpulse`](applyMultibodyImpulse.md) · [`createMultibody`](createMultibody.md) · [`createMultibodyScene`](createMultibodyScene.md) · [`createMultibodySceneJoint`](createMultibodySceneJoint.md) · [`createMultibodyShaftNetwork`](createMultibodyShaftNetwork.md) · [`createUrdfMultibodyScene`](createUrdfMultibodyScene.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/continuous.ts#L20`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/multibody/continuous.ts#L20)

<!-- END GENERATED -->
