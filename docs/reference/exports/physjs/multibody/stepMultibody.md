[PhysJS Reference](../../index.md) / [Multibody](index.md) / stepMultibody

# stepMultibody

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/step.ts:678`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/multibody/step.ts#L678)

**Usage**

```ts
stepMultibody(m, dt, efforts, substeps)
```

Advance by dt seconds with constant external generalized efforts. Updates state, mean motor efforts and total stop impulses only on a successful step.

## Import

```ts
import { stepMultibody } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepMultibody(m: Multibody, dt: number, efforts?: NumericInput, substeps?: number): void
```

## See Also

[`applyMultibodyImpulse`](applyMultibodyImpulse.md) · [`createMultibody`](createMultibody.md) · [`createMultibodyScene`](createMultibodyScene.md) · [`createMultibodySceneJoint`](createMultibodySceneJoint.md) · [`createMultibodyShaftNetwork`](createMultibodyShaftNetwork.md) · [`createUrdfMultibodyScene`](createUrdfMultibodyScene.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/step.ts#L678`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/multibody/step.ts#L678)

<!-- END GENERATED -->
