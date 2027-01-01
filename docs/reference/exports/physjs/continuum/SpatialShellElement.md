[PhysJS Reference](../../index.md) / [Continuum](index.md) / SpatialShellElement

# SpatialShellElement

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/continuum/spatial-shell.ts:123`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/spatial-shell.ts#L123)

**Usage**

```ts
type SpatialShellElement
```

Shell connectivity and optional reference geometry through the thickness.

## Import

```ts
import type { SpatialShellElement } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type SpatialShellElement = (
  | (ShellElement & { readonly plasticity?: ShellPlasticity })
  | (Omit<LayeredShellElement, 'layers'> & { readonly layers: readonly SpatialShellLayer[] })
) & {
  /** Finite rotation kinematics. Reissner uses an independent material triad. */
  readonly formulation?: 'director' | 'reissner';
  /** Positive modulus factor on the two Reissner drilling curvatures. Defaults to 0.1. */
  readonly torqueFactor?: number;
  /** Optional Chrono 10 orthotropic curvature and transverse shear conventions.
   * Available on elastic Reissner laminates. */
  readonly sectionConvention?: 'standard' | 'chrono-orthotropic';
  /** Tie shear in covariant coordinates (default) or local material coordinates. Reissner only. */
  readonly shearInterpolation?: 'covariant' | 'material';
  /** Reissner section axes aligned to the first edge (default) or
   * the first local isoparametric tangent at each station. Use tangent for warped panels. */
  readonly sectionAxes?: 'edge' | 'tangent';
  /** Reissner rotation field. Normalized quaternion blending is the
   * default. The chrono-10 comparison uses nonconservative virtual work. */
  readonly rotationInterpolation?: 'normalized' | 'logarithmic' | 'chrono-10';
  /** Reissner nodal masses or rotating cells with skew or orthogonal spans. */
  readonly inertia?: 'point' | 'panel' | 'panel-orthogonal';
  /** Weight pressure by shape functions (default) or share each resultant equally between corners. */
  readonly pressureDistribution?: 'consistent' | 'equal';
  /** Optional stress-free through-thickness directions in global components, in corner order. */
  readonly directors?: readonly (readonly number[])[];
};
```

## See Also

[`createSparseSpatialShell`](createSparseSpatialShell.md) · [`createSpatialShell`](createSpatialShell.md) · [`ReissnerReferenceFrame`](ReissnerReferenceFrame.md) · [`solveSparseSpatialShell`](solveSparseSpatialShell.md) · [`solveSpatialShell`](solveSpatialShell.md) · [`SparseSpatialShell`](SparseSpatialShell.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/spatial-shell.ts#L123`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/spatial-shell.ts#L123)

<!-- END GENERATED -->
