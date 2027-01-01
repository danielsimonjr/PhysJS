[PhysJS Reference](../../index.md) / [Continuum](index.md) / ancfShellLayerPoint

# ancfShellLayerPoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell.ts:527`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/ancf-shell.ts#L527)

**Usage**

```ts
ancfShellLayerPoint(s, index, layer, xi, eta, zeta?)
```

Evaluate a specific ply at its own normalized thickness coordinate.

## Import

```ts
import { ancfShellLayerPoint } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ancfShellLayerPoint(s: Model, index: number, layer: number, xi: number, eta: number, zeta?: number): { layer: number; z: number; weights: V; basis: V[]; deformation: number[][]; jacobian: number; cauchy: number[][]; strain: number[][]; strainRate: number[][]; stress: number[][]; vonMises: number; cauchyVonMises: number; position: number[]; velocity: number[]; referenceStrain: number[][]; referenceStress: number[][]; }
```

## See Also

[`ancfBrickPoint`](ancfBrickPoint.md) · [`AncfShell`](AncfShell.md) · [`AncfShell3423Node`](AncfShell3423Node.md) · [`AncfShell3423Options`](AncfShell3423Options.md) · [`AncfShell3833Node`](AncfShell3833Node.md) · [`AncfShell3833Options`](AncfShell3833Options.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-shell.ts#L527`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/ancf-shell.ts#L527)

<!-- END GENERATED -->
