[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfCableNode

# AncfCableNode

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-cable.ts:87`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/ancf-cable.ts#L87)

**Usage**

```ts
interface AncfCableNode
```

One six-coordinate ANCF node. Adjacent elements share their material slope.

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
<a id="member-velocity"></a>
- `readonly velocity?: readonly number[]` — Initial velocity in m/s followed by the three slope rates in 1/s.
<a id="member-fixed"></a>
- `readonly fixed?: readonly boolean[]` — Translation xyz, then slope xyz.
<a id="member-prescribed"></a>
- `readonly prescribed?: readonly number[]` — Target changes to position and slope, on restrained coordinates.
<a id="member-load"></a>
- `readonly load?: readonly number[]` — Force (N) then generalized force conjugate to slope (N m).
<a id="member-mass"></a>
- `readonly mass?: number` — Additional translational point mass in kg.

## See Also

[`AncfCable`](AncfCable.md) · [`AncfCableElement`](AncfCableElement.md) · [`AncfCableOptions`](AncfCableOptions.md) · [`ancfCablePointLoad`](ancfCablePointLoad.md) · [`AncfCableReference`](AncfCableReference.md) · [`ancfCableResponse`](ancfCableResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-cable.ts#L87`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/ancf-cable.ts#L87)

<!-- END GENERATED -->
