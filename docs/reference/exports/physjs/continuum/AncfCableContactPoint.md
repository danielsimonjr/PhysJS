[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfCableContactPoint

# AncfCableContactPoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-contact.ts:45`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-contact.ts#L45)

**Usage**

```ts
interface AncfCableContactPoint
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { AncfCableContactPoint } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfCableContactPoint
```

## Public Members

<a id="member-sphere"></a>
- `readonly sphere: number` — *Unverified: no doc comment*
<a id="member-element"></a>
- `readonly element: number` — *Unverified: no doc comment*
<a id="member-parameter"></a>
- `readonly parameter: number` — *Unverified: no doc comment*
<a id="member-center"></a>
- `readonly center: V` — *Unverified: no doc comment*
<a id="member-position"></a>
- `readonly position: V` — *Unverified: no doc comment*
<a id="member-point"></a>
- `readonly point: V` — *Unverified: no doc comment*
<a id="member-normal"></a>
- `readonly normal: V` — Unit vector from the cable toward the sphere.
<a id="member-depth"></a>
- `readonly depth: number` — *Unverified: no doc comment*
<a id="member-normalforce"></a>
- `readonly normalForce: number` — *Unverified: no doc comment*
<a id="member-slipspeed"></a>
- `readonly slipSpeed: number` — *Unverified: no doc comment*
<a id="member-sliding"></a>
- `readonly sliding: boolean` — *Unverified: no doc comment*
<a id="member-force"></a>
- `readonly force: V` — Resultant on the sphere and moment about its center.
<a id="member-torque"></a>
- `readonly torque: V` — *Unverified: no doc comment*
<a id="member-cablemoment"></a>
- `readonly cableMoment: V` — Additional bending moment at the centerline, excluding moment of the point force.
<a id="member-pressureenergy"></a>
- `readonly pressureEnergy: number` — *Unverified: no doc comment*
<a id="member-dampingpower"></a>
- `readonly dampingPower: number` — *Unverified: no doc comment*
<a id="member-frictionpower"></a>
- `readonly frictionPower: number` — *Unverified: no doc comment*

## See Also

[`AncfCableContact`](AncfCableContact.md) · [`AncfCableContactReport`](AncfCableContactReport.md) · [`AncfCableSphere`](AncfCableSphere.md) · [`closestAncfCable`](closestAncfCable.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-contact.ts#L45`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-contact.ts#L45)

<!-- END GENERATED -->
