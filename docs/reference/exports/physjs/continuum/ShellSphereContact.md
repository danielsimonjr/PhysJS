[PhysJS Reference](../../index.md) / [Continuum](index.md) / ShellSphereContact

# ShellSphereContact

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/shell-sphere.ts:35`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/shell-sphere.ts#L35)

**Usage**

```ts
interface ShellSphereContact
```

Rigid sphere or capsule to shell contact. Stiffnesses and dashpots are per probe, in N-based units in place of Pa-based surface coefficients.

## Import

```ts
import type { ShellSphereContact } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShellSphereContact
```

## Public Members

<a id="member-normalstiffness"></a>
- `readonly normalStiffness: number` — Normal stiffness in N/m for Hooke or N/m^(3/2) for Hertz.
<a id="member-normaldamping"></a>
- `readonly normalDamping?: number` — Normal dashpot in N s/m for Hooke or N s/m^(3/2) for Hertz.
<a id="member-shearstiffness"></a>
- `readonly shearStiffness?: number` — Tangential spring in N/m. Hertz scaling applies only to one-step memory.
<a id="member-sheardamping"></a>
- `readonly shearDamping?: number` — Tangential dashpot for one-step memory, in the same units as normalDamping.
<a id="member-maxpenetrationfraction"></a>
- `readonly maxPenetrationFraction?: number` — Limit relative to the sphere radius plus the panel half thickness. Default 0.9.
<a id="member-surface"></a>
- `readonly surface?: "triangles" | "bilinear"` — Use the complete bilinear patch or two triangles split on corners 2–4.
<a id="member-spheres"></a>
- `readonly spheres: readonly ShellSphere[]` — *Unverified: no doc comment*
<a id="member-friction"></a>
- `readonly friction?: number` — Nonnegative Coulomb coefficient, default zero.
<a id="member-law"></a>
- `readonly law?: "hertz" | "hooke"` — Hooke is linear in depth. Hertz multiplies the rate and stiffness coefficients by the square root of depth in metres.
<a id="member-memory"></a>
- `readonly memory?: "elastic" | "one-step"` — Transport elastic slip between increments (default for a spring) or use only the current displacement and rate (default with shear damping).

## See Also

[`ShellSphere`](ShellSphere.md) · [`ShellSpherePoint`](ShellSpherePoint.md) · [`ShellSphereResponse`](ShellSphereResponse.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/shell-sphere.ts#L35`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/shell-sphere.ts#L35)

<!-- END GENERATED -->
