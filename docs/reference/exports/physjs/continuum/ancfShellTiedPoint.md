[PhysJS Reference](../../index.md) / [Continuum](index.md) / ancfShellTiedPoint

# ancfShellTiedPoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell.ts:541`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-shell.ts#L541)

**Usage**

```ts
ancfShellTiedPoint(s, index, layer, xi, eta, zeta?)
```

Assumed natural strain and its elastic stress before enhancement, at a normalized whole-panel point in the requested 3423 material. Use ancfShellLayerPoint for the actual enhanced state of a ply.

## Import

```ts
import { ancfShellTiedPoint } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ancfShellTiedPoint(s: Model, index: number, layer: number, xi: number, eta: number, zeta?: number): { layer: number; z: number; weights: V; basis: V[]; deformation: number[][]; jacobian: number; cauchy: number[][]; strain: number[][]; strainRate: number[][]; stress: number[][]; vonMises: number; cauchyVonMises: number; position: number[]; velocity: number[]; referenceStrain: number[][]; referenceStress: number[][]; }
```

## See Also

[`ancfBrickPoint`](ancfBrickPoint.md) · [`AncfShell`](AncfShell.md) · [`AncfShell3423Node`](AncfShell3423Node.md) · [`AncfShell3423Options`](AncfShell3423Options.md) · [`AncfShell3833Node`](AncfShell3833Node.md) · [`AncfShell3833Options`](AncfShell3833Options.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-shell.ts#L541`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-shell.ts#L541)

<!-- END GENERATED -->
