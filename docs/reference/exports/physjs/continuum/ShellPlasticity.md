[PhysJS Reference](../../index.md) / [Continuum](index.md) / ShellPlasticity

# ShellPlasticity

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/shell-plastic.ts:17`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/shell-plastic.ts#L17)

**Usage**

```ts
interface ShellPlasticity
```

Associated in-plane plasticity of one spatial-shell ply.

## Import

```ts
import type { ShellPlasticity } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShellPlasticity
```

## Public Members

<a id="member-yieldstress"></a>
- `readonly yieldStress: number` — Initial equivalent yield stress in Pa.
<a id="member-hardening"></a>
- `readonly hardening?: number` — Nonnegative linear isotropic hardening modulus in Pa. Defaults to zero.
<a id="member-hill"></a>
- `readonly hill?: ShellHillYield` — Optional anisotropic equivalent stress. Defaults to von Mises.
<a id="member-points"></a>
- `readonly points?: number` — Odd number of composite Simpson stations across this ply, 3 to 65. Defaults to 9.

## See Also

[`ShellHillYield`](ShellHillYield.md) · [`ShellPlasticPoint`](ShellPlasticPoint.md) · [`SpatialShellElementResponse`](SpatialShellElementResponse.md) · [`SpatialShellLayer`](SpatialShellLayer.md) · [`SpatialShellLayerResponse`](SpatialShellLayerResponse.md) · [`SpatialShellSection`](SpatialShellSection.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/shell-plastic.ts#L17`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/shell-plastic.ts#L17)

<!-- END GENERATED -->
