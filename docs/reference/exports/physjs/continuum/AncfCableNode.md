[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfCableNode

# AncfCableNode

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-cable.ts:87`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-cable.ts#L87)

**Usage**

```ts
interface AncfCableNode
```

One six- or seven-coordinate ANCF node. Adjacent elements share their material slope (and twist in 7-DOF mode).

## Import

```ts
import type { AncfCableNode } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfCableNode
```

## Public Members

<a id="member-position"></a>
- `readonly position: readonly number[]` — *Unverified: no doc comment*
<a id="member-slope"></a>
- `readonly slope: readonly number[]` — Initial derivative with respect to unstretched arc length.
<a id="member-twist"></a>
- `readonly twist?: number` — Initial twist angle in rad (7-DOF torsional cables only). Defaults to 0.
<a id="member-velocity"></a>
- `readonly velocity?: readonly number[]` — Initial velocity in m/s followed by the three slope rates in 1/s (and twist rate in rad/s in 7-DOF mode).
<a id="member-fixed"></a>
- `readonly fixed?: readonly boolean[]` — Translation xyz, then slope xyz (and twist in 7-DOF mode).
<a id="member-prescribed"></a>
- `readonly prescribed?: readonly number[]` — Target changes to position and slope (and twist in 7-DOF mode), on restrained coordinates.
<a id="member-load"></a>
- `readonly load?: readonly number[]` — Force (N), generalized force conjugate to slope (N m), and axial torque (N m) in 7-DOF mode.
<a id="member-mass"></a>
- `readonly mass?: number` — Additional translational point mass in kg.
<a id="member-rotaryinertia"></a>
- `readonly rotaryInertia?: number` — Additional lumped nodal torsional inertia in kg m² (7-DOF torsional cables only).

## See Also

[`AncfCable`](AncfCable.md) · [`AncfCableElement`](AncfCableElement.md) · [`AncfCableOptions`](AncfCableOptions.md) · [`ancfCablePointLoad`](ancfCablePointLoad.md) · [`ancfCablePointTorque`](ancfCablePointTorque.md) · [`AncfCableReference`](AncfCableReference.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-cable.ts#L87`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-cable.ts#L87)

<!-- END GENERATED -->
