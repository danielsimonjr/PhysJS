[PhysJS Reference](../../index.md) / [Multibody](index.md) / MultibodyCableGuide

# MultibodyCableGuide

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/multibody/scene-cable.ts:19`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/multibody/scene-cable.ts#L19)

**Usage**

```ts
type MultibodyCableGuide
```

A fixed world point or a guide attached to a link at a local COM offset.

## Import

```ts
import type { MultibodyCableGuide } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type MultibodyCableGuide = PulleyOptions &
  (
    | { readonly point: NumericInput }
    | { readonly scene: MultibodyScene; readonly link: string; readonly anchor?: NumericInput }
  );
```

## See Also

[`MultibodyCableState`](MultibodyCableState.md) · [`applyMultibodyImpulse`](applyMultibodyImpulse.md) · [`createMultibody`](createMultibody.md) · [`createMultibodyScene`](createMultibodyScene.md) · [`createMultibodySceneJoint`](createMultibodySceneJoint.md) · [`createMultibodyShaftNetwork`](createMultibodyShaftNetwork.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/scene-cable.ts#L19`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/multibody/scene-cable.ts#L19)

<!-- END GENERATED -->
