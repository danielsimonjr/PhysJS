[PhysJS Reference](../../index.md) / [Continuum](index.md) / ancfShellPoint

# ancfShellPoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell.ts:523`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/ancf-shell.ts#L523)

**Usage**

```ts
ancfShellPoint(s, index, xi, eta, zeta?)
```

Evaluate a material point. Coordinates range from −1 to +1 across the entire element. At an interface the positive-Z ply supplies the stress.

## Import

```ts
import { ancfShellPoint } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ancfShellPoint(s: Model, index: number, xi: number, eta: number, zeta?: number): { layer: number; z: number; weights: V; basis: V[]; deformation: number[][]; jacobian: number; cauchy: number[][]; strain: number[][]; strainRate: number[][]; stress: number[][]; vonMises: number; cauchyVonMises: number; position: number[]; velocity: number[]; referenceStrain: number[][]; referenceStress: number[][]; }
```

## See Also

[`ancfBrickPoint`](ancfBrickPoint.md) · [`AncfShell`](AncfShell.md) · [`AncfShell3423Node`](AncfShell3423Node.md) · [`AncfShell3423Options`](AncfShell3423Options.md) · [`AncfShell3833Node`](AncfShell3833Node.md) · [`AncfShell3833Options`](AncfShell3833Options.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-shell.ts#L523`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/ancf-shell.ts#L523)

<!-- END GENERATED -->
