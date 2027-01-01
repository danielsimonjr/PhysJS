[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfCableElement

# AncfCableElement

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-cable.ts:111`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/ancf-cable.ts#L111)

**Usage**

```ts
interface AncfCableElement
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { AncfCableElement } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfCableElement
```

## Public Members

<a id="member-reference"></a>
- `readonly reference?: AncfCableReference` — Select the element's elastic reference. Defaults to straight.
<a id="member-alphadamp"></a>
- `readonly alphaDamp?: number` — Material time constant (seconds) for axial strain and curvature rates.
<a id="member-torsiondamp"></a>
- `readonly torsionDamp?: number` — Material time constant (seconds) for torsional strain rate (7-DOF cables). Defaults to alphaDamp.
<a id="member-nodes"></a>
- `readonly nodes: readonly number[]` — Start and end nodes, oriented with the material coordinate.
<a id="member-length"></a>
- `readonly length?: number` — Material coordinate length in m, defaulting to the initial chord.
<a id="member-young"></a>
- `readonly young: number` — *Unverified: no doc comment*
<a id="member-shear"></a>
- `readonly shear?: number` — Shear modulus in Pa. Supplying shear on all elements activates the 7th nodal twist DOF.
<a id="member-density"></a>
- `readonly density: number` — *Unverified: no doc comment*
<a id="member-area"></a>
- `readonly area: number` — *Unverified: no doc comment*
<a id="member-inertia"></a>
- `readonly inertia: number` — Geometric second moment of area for either bending axis, in m⁴.
<a id="member-torsion"></a>
- `readonly torsion?: number` — Saint-Venant torsion constant J in m⁴ (7-DOF cables). Defaults to 2 * inertia.
<a id="member-polarinertia"></a>
- `readonly polarInertia?: number` — Polar second moment of area I_p in m⁴ (7-DOF cables). Defaults to 2 * inertia.
<a id="member-lineload"></a>
- `readonly lineLoad?: readonly number[]` — Dead force per unit unstretched length in world N/m.
<a id="member-linetorque"></a>
- `readonly lineTorque?: number` — Distributed axial torque per unit unstretched length in N m/m (7-DOF cables).

## See Also

[`AncfCable`](AncfCable.md) · [`AncfCableNode`](AncfCableNode.md) · [`AncfCableOptions`](AncfCableOptions.md) · [`ancfCablePointLoad`](ancfCablePointLoad.md) · [`ancfCablePointTorque`](ancfCablePointTorque.md) · [`AncfCableReference`](AncfCableReference.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-cable.ts#L111`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/ancf-cable.ts#L111)

<!-- END GENERATED -->
