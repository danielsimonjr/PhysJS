[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfShellContactPoint

# AncfShellContactPoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell-contact.ts:89`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/ancf-shell-contact.ts#L89)

**Usage**

```ts
interface AncfShellContactPoint
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { AncfShellContactPoint } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfShellContactPoint
```

## Public Members

<a id="member-sphere"></a>
- `sphere: number` — *Unverified: no doc comment*
<a id="member-patch"></a>
- `patch?: number` — Zero-based patch index on this sphere when patch selection is enabled.
<a id="member-triangle"></a>
- `triangle?: 0 | 1` — Triangle index for independent triangles (0 = ABD, 1 = CDB).
<a id="member-element"></a>
- `element: number` — *Unverified: no doc comment*
<a id="member-xi"></a>
- `xi: number` — *Unverified: no doc comment*
<a id="member-eta"></a>
- `eta: number` — *Unverified: no doc comment*
<a id="member-depth"></a>
- `depth: number` — *Unverified: no doc comment*
<a id="member-center"></a>
- `center: V` — *Unverified: no doc comment*
<a id="member-position"></a>
- `position: V` — *Unverified: no doc comment*
<a id="member-point"></a>
- `point: V` — Common force application point on the sphere.
<a id="member-shellmoment"></a>
- `shellMoment: V` — *Unverified: no doc comment*
<a id="member-normal"></a>
- `normal: V` — *Unverified: no doc comment*
<a id="member-force"></a>
- `force: V` — Force on the sphere and its moment about the sphere center.
<a id="member-torque"></a>
- `torque: V` — *Unverified: no doc comment*
<a id="member-normalforce"></a>
- `normalForce: number` — *Unverified: no doc comment*
<a id="member-slipspeed"></a>
- `slipSpeed: number` — *Unverified: no doc comment*
<a id="member-sliding"></a>
- `sliding: boolean` — *Unverified: no doc comment*

## See Also

[`AncfShellSphere`](AncfShellSphere.md) · [`AncfShellSphereContact`](AncfShellSphereContact.md) · [`closestAncfShell`](closestAncfShell.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-shell-contact.ts#L89`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/ancf-shell-contact.ts#L89)

<!-- END GENERATED -->
