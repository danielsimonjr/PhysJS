[PhysJS Reference](../../index.md) / [Multibody](index.md) / LoadedReduced

# LoadedReduced

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/multibody/scenario.ts:54`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/multibody/scenario.ts#L54)

**Usage**

```ts
interface LoadedReduced
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { LoadedReduced } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface LoadedReduced
```

## Public Members

<a id="member-mechanisms"></a>
- `readonly mechanisms: ReadonlyMap<string, MultibodySceneEntry>` — *Unverified: no doc comment*
<a id="member-shaftnetwork"></a>
- `readonly shaftNetwork?: MultibodyShaftNetwork` — *Unverified: no doc comment*
<a id="member-joints"></a>
- `readonly joints: readonly MultibodySceneJoint[]` — *Unverified: no doc comment*

## See Also

[`ScenarioReduced`](ScenarioReduced.md) · [`ScenarioReducedStepOptions`](ScenarioReducedStepOptions.md) · [`stepScenarioReduced`](stepScenarioReduced.md) · [`applyMultibodyImpulse`](applyMultibodyImpulse.md) · [`createMultibody`](createMultibody.md) · [`createMultibodyScene`](createMultibodyScene.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/scenario.ts#L54`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/multibody/scenario.ts#L54)

<!-- END GENERATED -->
