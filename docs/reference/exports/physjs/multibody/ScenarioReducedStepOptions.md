[PhysJS Reference](../../index.md) / [Multibody](index.md) / ScenarioReducedStepOptions

# ScenarioReducedStepOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/multibody/scenario.ts:142`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/multibody/scenario.ts#L142)

**Usage**

```ts
interface ScenarioReducedStepOptions
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { ScenarioReducedStepOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ScenarioReducedStepOptions
```

## Public Members

<a id="member-efforts"></a>
- `readonly efforts?: Readonly<Record<string, NumericInput>>` — Generalized forces by mechanism ID. Unspecified mechanisms have zero user effort.
<a id="member-rigidstepper"></a>
- `readonly rigidStepper?: (world: World, dt: number, hooks?: StepHooks) => void` — Use step (default) or createWasmStepper() for the rigid phases and independent constraint pairs.
<a id="member-continuous"></a>
- `readonly continuous?: boolean | MultibodyContinuousOptions` — Split at swept link impacts. Defaults to discrete detection.
<a id="member-couplerigidbodies"></a>
- `readonly coupleRigidBodies?: boolean` — Alternate link sweeps with the rigid contact and joint islands they touch. Defaults to false.
<a id="member-iterations"></a>
- `readonly iterations?: number` — Common contact sweeps, defaulting to the world solver iteration count.

## See Also

[`LoadedReduced`](LoadedReduced.md) · [`ScenarioReduced`](ScenarioReduced.md) · [`stepScenarioReduced`](stepScenarioReduced.md) · [`applyMultibodyImpulse`](applyMultibodyImpulse.md) · [`createMultibody`](createMultibody.md) · [`createMultibodyScene`](createMultibodyScene.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/scenario.ts#L142`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/multibody/scenario.ts#L142)

<!-- END GENERATED -->
