[PhysJS Reference](../../index.md) / [Multibody](index.md) / multibodyContactFeedback

# multibodyContactFeedback

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/integration.ts:153`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/multibody/integration.ts#L153)

**Usage**

```ts
multibodyContactFeedback(m, bodies)
```

Optional postSolve hook. Feeds solved proxy reactions into the *next* multibody step.

## Import

```ts
import { multibodyContactFeedback } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function multibodyContactFeedback(m: Multibody, bodies: ReadonlyMap<string, BodyHandle>): (result: SolvedContact) => void
```

## See Also

[`createUrdfMultibodyScene`](createUrdfMultibodyScene.md) · [`multibodyFromUrdf`](multibodyFromUrdf.md) · [`setMultibodyTargets`](setMultibodyTargets.md) · [`applyMultibodyImpulse`](applyMultibodyImpulse.md) · [`createMultibody`](createMultibody.md) · [`createMultibodyScene`](createMultibodyScene.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/integration.ts#L153`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/multibody/integration.ts#L153)

<!-- END GENERATED -->
