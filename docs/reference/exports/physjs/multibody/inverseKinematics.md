[PhysJS Reference](../../index.md) / [Multibody](index.md) / inverseKinematics

# inverseKinematics

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/ik.ts:82`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/multibody/ik.ts#L82)

**Usage**

```ts
inverseKinematics(m, targets, options)
```

Damped Gauss–Newton fit with simultaneous pose tasks and bound-constrained joint changes.

## Import

```ts
import { inverseKinematics } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function inverseKinematics(m: Multibody, targets: readonly MultibodyTarget[], options?: InverseKinematicsOptions): InverseKinematicsResult
```

## See Also

[`InverseKinematicsOptions`](InverseKinematicsOptions.md) · [`InverseKinematicsResult`](InverseKinematicsResult.md) · [`MultibodyTarget`](MultibodyTarget.md) · [`applyMultibodyImpulse`](applyMultibodyImpulse.md) · [`createMultibody`](createMultibody.md) · [`createMultibodyScene`](createMultibodyScene.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/ik.ts#L82`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/multibody/ik.ts#L82)

<!-- END GENERATED -->
