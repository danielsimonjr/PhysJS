[PhysJS Reference](../../index.md) / [Multibody](index.md) / multibodyContactFeedback

# multibodyContactFeedback

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/integration.ts:153`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/multibody/integration.ts#L153)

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
- Source [`functions/src/multibody/integration.ts#L153`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/multibody/integration.ts#L153)

<!-- END GENERATED -->
