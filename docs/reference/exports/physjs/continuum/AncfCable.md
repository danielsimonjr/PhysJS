[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfCable

# AncfCable

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-cable.ts:177`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/ancf-cable.ts#L177)

**Usage**

```ts
interface AncfCable
```

Cubic cable with consistent inertia. State vectors have six entries per node (position xyz, slope xyz), or seven (plus twist angle) when torsion is enabled.

## Import

```ts
import type { AncfCable } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfCable
```

## Public Members

<a id="member-type"></a>
- `readonly type: "ancf-cable"` — *Unverified: no doc comment*
<a id="member-dofspernode"></a>
- `readonly dofsPerNode: 6 | 7` — Number of coordinates per node: 6 (centerline only) or 7 (with nodal twist).
<a id="member-springs"></a>
- `readonly springs?: readonly CableSpringData[]` — *Unverified: no doc comment*
<a id="member-hinges"></a>
- `readonly hinges?: readonly AncfCableHinge[]` — *Unverified: no doc comment*
<a id="member-frames"></a>
- `frames?: readonly AncfCableFrame[]` — *Unverified: no doc comment*
<a id="member-spherecontact"></a>
- `sphereContact?: AncfCableContact` — Active probe configuration, with centers updated at each committed time step.
<a id="member-lastcontact"></a>
- `lastContact?: AncfCableContactReport` — Report for the last accepted increment.
<a id="member-selfcontact"></a>
- `readonly selfContact?: AncfCableContactMode` — *Unverified: no doc comment*
<a id="member-lastselfcontact"></a>
- `lastSelfContact?: AncfCablePairReport` — *Unverified: no doc comment*
<a id="member-elements"></a>
- `readonly elements: readonly Element[]` — *Unverified: no doc comment*
<a id="member-initialbalance"></a>
- `readonly initialBalance?: { readonly force: Float64Array; readonly energy: number; }` — Initial force and energy of elements using the Chrono 10 reference.
<a id="member-massmatrix"></a>
- `readonly massMatrix: CsrMatrix` — Full generalized inertia when massModel is consistent, including constrained rows and curvature coupling.
<a id="member-mass"></a>
- `readonly mass: Float64Array<ArrayBufferLike>` — Diagonal of the consistent matrix. Includes both positions and slopes.
<a id="member-totalmass"></a>
- `readonly totalMass: number` — *Unverified: no doc comment*
<a id="member-previousload"></a>
- `readonly previousLoad: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-prescribed"></a>
- `readonly prescribed: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-velocity"></a>
- `readonly velocity: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-free"></a>
- `readonly free: readonly number[]` — *Unverified: no doc comment*
<a id="member-damping"></a>
- `readonly damping: number` — *Unverified: no doc comment*
<a id="member-time"></a>
- `time: number` — *Unverified: no doc comment*
<a id="member-rest"></a>
- `readonly rest: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-load"></a>
- `readonly load: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-displacement"></a>
- `readonly displacement: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-reaction"></a>
- `readonly reaction: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*

## See Also

[`AncfCableElement`](AncfCableElement.md) · [`AncfCableNode`](AncfCableNode.md) · [`AncfCableOptions`](AncfCableOptions.md) · [`ancfCablePointLoad`](ancfCablePointLoad.md) · [`ancfCablePointTorque`](ancfCablePointTorque.md) · [`AncfCableReference`](AncfCableReference.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-cable.ts#L177`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/ancf-cable.ts#L177)

<!-- END GENERATED -->
