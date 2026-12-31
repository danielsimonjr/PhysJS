[PhysJS Reference](../../index.md) / [Continuum](index.md) / ancfBrickPoint

# ancfBrickPoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell.ts:514`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/ancf-shell.ts#L514)

**Usage**

```ts
ancfBrickPoint(s, index, xi, eta, zeta)
```

Query a 3843 volume point in normalized coordinates in [-1,1]³. referenceJacobian is the reference volume per unit normalized volume.

## Import

```ts
import { ancfBrickPoint } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ancfBrickPoint(s: Model, index: number, xi: number, eta: number, zeta: number): { referenceJacobian: number; cauchyVonMises: number; position: number[]; velocity: number[]; referenceStrain: number[][]; referenceStress: number[][]; layer: number; z: number; weights: V; basis: V[]; deformation: number[][]; jacobian: number; cauchy: number[][]; strain: number[][]; strainRate: number[][]; stress: number[][]; vonMises: number; }
```

## See Also

[`AncfShell`](AncfShell.md) · [`AncfShell3423Node`](AncfShell3423Node.md) · [`AncfShell3423Options`](AncfShell3423Options.md) · [`AncfShell3833Node`](AncfShell3833Node.md) · [`AncfShell3833Options`](AncfShell3833Options.md) · [`ancfShellContactResponse`](ancfShellContactResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-shell.ts#L514`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/ancf-shell.ts#L514)

<!-- END GENERATED -->
