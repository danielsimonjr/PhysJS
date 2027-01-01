[PhysJS Reference](../../index.md) / [Continuum](index.md) / SpatialShellElement

# SpatialShellElement

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/continuum/spatial-shell.ts:123`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/spatial-shell.ts#L123)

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
  readon...
```

## See Also

[`createSparseSpatialShell`](createSparseSpatialShell.md) · [`createSpatialShell`](createSpatialShell.md) · [`ReissnerReferenceFrame`](ReissnerReferenceFrame.md) · [`solveSparseSpatialShell`](solveSparseSpatialShell.md) · [`solveSpatialShell`](solveSpatialShell.md) · [`SparseSpatialShell`](SparseSpatialShell.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/spatial-shell.ts#L123`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/spatial-shell.ts#L123)

<!-- END GENERATED -->
