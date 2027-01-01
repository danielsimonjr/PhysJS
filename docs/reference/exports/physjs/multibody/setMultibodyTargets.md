[PhysJS Reference](../../index.md) / [Multibody](index.md) / setMultibodyTargets

# setMultibodyTargets

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/integration.ts:117`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/multibody/integration.ts#L117)

**Usage**

```ts
setMultibodyTargets(world, m, bodies)
```

Queue the current COM poses for kinematic-position bodies on the next world step.

## Import

```ts
import { setMultibodyTargets } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setMultibodyTargets(world: World, m: Multibody, bodies: ReadonlyMap<string, BodyHandle>): void
```

## See Also

[`createUrdfMultibodyScene`](createUrdfMultibodyScene.md) · [`multibodyContactFeedback`](multibodyContactFeedback.md) · [`multibodyFromUrdf`](multibodyFromUrdf.md) · [`applyMultibodyImpulse`](applyMultibodyImpulse.md) · [`createMultibody`](createMultibody.md) · [`createMultibodyScene`](createMultibodyScene.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/integration.ts#L117`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/multibody/integration.ts#L117)

<!-- END GENERATED -->
