[PhysJS Reference](../../index.md) / [Multibody](index.md) / MultibodyLoop

# MultibodyLoop

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/multibody/model.ts:117`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/multibody/model.ts#L117)

**Usage**

```ts
interface MultibodyLoop
```

A bilateral constraint between two links or a link and the world.

## Import

```ts
import type { MultibodyLoop } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface MultibodyLoop
```

## Public Members

<a id="member-id"></a>
- `readonly id: string` — *Unverified: no doc comment*
<a id="member-type"></a>
- `readonly type: "point" | "fixed" | "distance" | "angular" | "cylindrical" | "revolute" | "prismatic"` — *Unverified: no doc comment*
<a id="member-linka"></a>
- `readonly linkA: string` — *Unverified: no doc comment*
<a id="member-linkb"></a>
- `readonly linkB?: string` — Leave out to constrain against the world frame.
<a id="member-anchora"></a>
- `readonly anchorA?: NumericInput` — Offsets in each link's COM frame, defaulting to the origin. Disallowed for angular loops.
<a id="member-anchorb"></a>
- `readonly anchorB?: NumericInput` — *Unverified: no doc comment*
<a id="member-length"></a>
- `readonly length?: number` — Positive separation in metres, required only for distance loops.
<a id="member-axis"></a>
- `readonly axis?: NumericInput` — Axis in link A's local frame (+Z for revolute, +X for prismatic and cylindrical).
<a id="member-referencerotation"></a>
- `readonly referenceRotation?: NumericInput` — Zero-displacement orientation of B in A's local frame, [w,x,y,z]. Captured by default.
<a id="member-stabilization"></a>
- `readonly stabilization?: number` — Fraction of closure error to remove per substep, in [0,1]. Defaults to 0.25.

## See Also

[`createMultibody`](createMultibody.md) · [`Multibody`](Multibody.md) · [`MultibodyBase`](MultibodyBase.md) · [`MultibodyClosure`](MultibodyClosure.md) · [`multibodyClutchState`](multibodyClutchState.md) · [`MultibodyDescriptor`](MultibodyDescriptor.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/model.ts#L117`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/multibody/model.ts#L117)

<!-- END GENERATED -->
