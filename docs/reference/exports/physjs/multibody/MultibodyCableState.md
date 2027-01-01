[PhysJS Reference](../../index.md) / [Multibody](index.md) / MultibodyCableState

# MultibodyCableState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/multibody/scene-cable.ts:26`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/multibody/scene-cable.ts#L26)

**Usage**

```ts
interface MultibodyCableState
```

Cable slack, span lengths and pulley geometry at the current pose.

## Import

```ts
import type { MultibodyCableState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface MultibodyCableState
```

## Public Members

<a id="member-slack"></a>
- `readonly slack: number` — Current slack and individual straight span lengths, excluding arcs, in metres.
<a id="member-lengths"></a>
- `readonly lengths: number[]` — *Unverified: no doc comment*
<a id="member-tensionimpulse"></a>
- `readonly tensionImpulse: number` — Nonnegative tension impulse (N s) and mean tension (N) in each span.
<a id="member-tension"></a>
- `readonly tension: number` — *Unverified: no doc comment*
<a id="member-points"></a>
- `readonly points: { readonly position: number[]; readonly velocity: number[]; readonly impulse: number[]; readonly force: number[]; readonly angularImpulse: number[]; readonly torque: number[]; readonly pulley?: PulleyArc & { readonly entryImpulse: number[]; readonly exitImpulse: number[]; readonly entryForce: number[]; readonly exitForce: number[]; }; }[]` — Endpoint A, guides in order, endpoint B. Motion is current, loads refer to the last successful step. Vectors use world axes.

## See Also

[`MultibodyCableGuide`](MultibodyCableGuide.md) · [`applyMultibodyImpulse`](applyMultibodyImpulse.md) · [`createMultibody`](createMultibody.md) · [`createMultibodyScene`](createMultibodyScene.md) · [`createMultibodySceneJoint`](createMultibodySceneJoint.md) · [`createMultibodyShaftNetwork`](createMultibodyShaftNetwork.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/scene-cable.ts#L26`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/multibody/scene-cable.ts#L26)

<!-- END GENERATED -->
