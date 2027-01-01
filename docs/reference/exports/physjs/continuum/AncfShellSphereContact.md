[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfShellSphereContact

# AncfShellSphereContact

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell-contact.ts:62`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/ancf-shell-contact.ts#L62)

**Usage**

```ts
interface AncfShellSphereContact
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { AncfShellSphereContact } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfShellSphereContact
```

## Public Members

<a id="member-spheres"></a>
- `readonly spheres: readonly AncfShellSphere[]` — *Unverified: no doc comment*
<a id="member-surface"></a>
- `readonly surface?: AncfShellGeometry` — Continuous element surface by default or its two corner triangles.
<a id="member-surfaceradius"></a>
- `readonly surfaceRadius?: number` — Swept radius about the chosen surface in metres. Defaults to half the thickness.
<a id="member-zeta"></a>
- `readonly zeta?: number` — Depth in the physical stack. Defaults to zero. Triangles use the four nodal positions.
<a id="member-friction"></a>
- `readonly friction?: number` — *Unverified: no doc comment*
<a id="member-law"></a>
- `readonly law?: "hertz" | "hooke"` — *Unverified: no doc comment*
<a id="member-normalstiffness"></a>
- `readonly normalStiffness: number` — *Unverified: no doc comment*
<a id="member-normaldamping"></a>
- `readonly normalDamping?: number` — *Unverified: no doc comment*
<a id="member-sheardamping"></a>
- `readonly shearDamping?: number` — *Unverified: no doc comment*
<a id="member-shearstiffness"></a>
- `readonly shearStiffness?: number` — One-step tangential stiffness. Its force is proportional to step size.
<a id="member-maxpenetrationfraction"></a>
- `readonly maxPenetrationFraction?: number` — Sweep and endpoint overlap limit relative to the sum of the radii. Default 0.9.

## See Also

[`AncfShellContactPoint`](AncfShellContactPoint.md) · [`AncfShellSphere`](AncfShellSphere.md) · [`closestAncfShell`](closestAncfShell.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-shell-contact.ts#L62`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/ancf-shell-contact.ts#L62)

<!-- END GENERATED -->
