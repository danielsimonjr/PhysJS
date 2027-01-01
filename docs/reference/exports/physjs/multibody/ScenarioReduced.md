[PhysJS Reference](../../index.md) / [Multibody](index.md) / ScenarioReduced

# ScenarioReduced

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/multibody/scenario.ts:35`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/multibody/scenario.ts#L35)

**Usage**

```ts
interface ScenarioReduced
```

Named reduced mechanisms, their collision geometry and optional couplings.

## Import

```ts
import type { ScenarioReduced } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ScenarioReduced
```

## Public Members

<a id="member-mechanisms"></a>
- `readonly mechanisms: readonly { readonly id: string; readonly model: MultibodyDescriptor; readonly proxies?: readonly { readonly link: string; readonly colliders: readonly ColliderDescriptor[]; }[]; readonly selfCollision?: MultibodySceneEntry['selfCollision']; }[]` — *Unverified: no doc comment*
<a id="member-shaftnetwork"></a>
- `readonly shaftNetwork?: MultibodyShaftDevices & { readonly ports: readonly { readonly id: string; readonly scene: string; readonly link: string; }[]; }` — *Unverified: no doc comment*
<a id="member-joints"></a>
- `readonly joints?: readonly Joint[]` — *Unverified: no doc comment*

## See Also

[`LoadedReduced`](LoadedReduced.md) · [`ScenarioReducedStepOptions`](ScenarioReducedStepOptions.md) · [`stepScenarioReduced`](stepScenarioReduced.md) · [`applyMultibodyImpulse`](applyMultibodyImpulse.md) · [`createMultibody`](createMultibody.md) · [`createMultibodyScene`](createMultibodyScene.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/scenario.ts#L35`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/multibody/scenario.ts#L35)

<!-- END GENERATED -->
