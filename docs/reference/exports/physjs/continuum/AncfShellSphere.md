[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfShellSphere

# AncfShellSphere

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell-contact.ts:44`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/ancf-shell-contact.ts#L44)

**Usage**

```ts
interface AncfShellSphere
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { AncfShellSphere } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfShellSphere
```

## Public Members

<a id="member-center"></a>
- `readonly center: readonly number[]` — *Unverified: no doc comment*
<a id="member-radius"></a>
- `readonly radius: number` — *Unverified: no doc comment*
<a id="member-mass"></a>
- `readonly mass?: number` — A missing mass gives a prescribed probe. A massive sphere has I=2 m R²/5.
<a id="member-velocity"></a>
- `readonly velocity?: readonly number[]` — *Unverified: no doc comment*
<a id="member-angularvelocity"></a>
- `readonly angularVelocity?: readonly number[]` — *Unverified: no doc comment*
<a id="member-fixed"></a>
- `readonly fixed?: readonly boolean[]` — Six entries, XYZ translation followed by three spatial spin coordinates.
<a id="member-prescribed"></a>
- `readonly prescribed?: readonly number[]` — *Unverified: no doc comment*
<a id="member-load"></a>
- `readonly load?: readonly number[]` — *Unverified: no doc comment*
<a id="member-elements"></a>
- `readonly elements?: readonly number[]` — Candidate element indices. Defaults to all elements.
<a id="member-patches"></a>
- `readonly patches?: AncfShellPatches` — One contact per edge-connected component, triangle, or explicit group of element indices. Defaults to a single nearest contact.

## See Also

[`AncfShellContactPoint`](AncfShellContactPoint.md) · [`AncfShellSphereContact`](AncfShellSphereContact.md) · [`closestAncfShell`](closestAncfShell.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-shell-contact.ts#L44`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/ancf-shell-contact.ts#L44)

<!-- END GENERATED -->
