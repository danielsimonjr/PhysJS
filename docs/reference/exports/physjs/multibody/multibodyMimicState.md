[PhysJS Reference](../../index.md) / [Multibody](index.md) / multibodyMimicState

# multibodyMimicState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/loops.ts:288`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/multibody/loops.ts#L288)

**Usage**

```ts
multibodyMimicState(m, follower)
```

Signed residuals and mean coupling efforts from the previous accepted step.

## Import

```ts
import { multibodyMimicState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function multibodyMimicState(m: Multibody, follower: string): { error: number; speed: number; impulse: number; effort: number; sourceEffort: number; backlash: number; source: string; multiplier: number; offset: number; }
```

## See Also

[`multibodyLoopState`](multibodyLoopState.md) · [`MultibodyLoopState`](MultibodyLoopState-interface-2.md) · [`multibodyPlanetaryState`](multibodyPlanetaryState.md) · [`applyMultibodyImpulse`](applyMultibodyImpulse.md) · [`createMultibody`](createMultibody.md) · [`createMultibodyScene`](createMultibodyScene.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/loops.ts#L288`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/multibody/loops.ts#L288)

<!-- END GENERATED -->
