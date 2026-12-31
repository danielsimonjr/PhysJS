[PhysJS Reference](../../index.md) / [Multibody](index.md) / MultibodyCableGuide

# MultibodyCableGuide

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/multibody/scene-cable.ts:19`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/multibody/scene-cable.ts#L19)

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
- Source [`functions/src/multibody/scene-cable.ts#L19`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/multibody/scene-cable.ts#L19)

<!-- END GENERATED -->
