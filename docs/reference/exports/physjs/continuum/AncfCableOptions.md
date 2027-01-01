[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfCableOptions

# AncfCableOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-cable.ts:139`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-cable.ts#L139)

**Usage**

```ts
interface AncfCableOptions
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { AncfCableOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfCableOptions
```

## Public Members

<a id="member-springs"></a>
- `readonly springs?: readonly AncfCableSpring[]` — Optional axial connectors between nodes, material points and supports.
<a id="member-hinges"></a>
- `readonly hinges?: readonly AncfCableHinge[]` — Coincident nodes with shared translations and independent slopes.
<a id="member-frames"></a>
- `readonly frames?: readonly AncfCableFrame[]` — World-space position and slope direction targets for selected nodes.
<a id="member-spherecontact"></a>
- `readonly sphereContact?: AncfCableContact` — Prescribed or World-coupled spherical contact probes.
<a id="member-selfcontact"></a>
- `readonly selfContact?: AncfCableContactMode` — Explicit isolated crossings or automatically discovered line contact.
<a id="member-nodes"></a>
- `readonly nodes: readonly AncfCableNode[]` — *Unverified: no doc comment*
<a id="member-elements"></a>
- `readonly elements: readonly AncfCableElement[]` — *Unverified: no doc comment*
<a id="member-gravity"></a>
- `readonly gravity?: readonly number[]` — Uniform acceleration in m/s², default zero.
<a id="member-damping"></a>
- `readonly damping?: number` — Mass-proportional damping rate, in 1/s.

## See Also

[`AncfCable`](AncfCable.md) · [`AncfCableElement`](AncfCableElement.md) · [`AncfCableNode`](AncfCableNode.md) · [`ancfCablePointLoad`](ancfCablePointLoad.md) · [`ancfCablePointTorque`](ancfCablePointTorque.md) · [`AncfCableReference`](AncfCableReference.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-cable.ts#L139`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-cable.ts#L139)

<!-- END GENERATED -->
