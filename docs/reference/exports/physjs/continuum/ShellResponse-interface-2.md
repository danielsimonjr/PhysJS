[PhysJS Reference](../../index.md) / [Continuum](index.md) / ShellResponse

# ShellResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/shell.ts:370`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/shell.ts#L370)

**Usage**

```ts
interface ShellResponse
```

Shell response at the current displacement.

## Import

```ts
import type { ShellResponse } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
interface ShellResponse
```

## Public Members

<a id="member-strain"></a>
- `strain: number[]` — *Unverified: no doc comment*
<a id="member-curvature"></a>
- `curvature: number[]` — *Unverified: no doc comment*
<a id="member-transversestrain"></a>
- `transverseStrain: number[]` — *Unverified: no doc comment*
<a id="member-layers"></a>
- `layers: ShellLayerResponse[]` — Material-axis stresses and strains in bottom-to-top ply order.
<a id="member-membrane"></a>
- `membrane: number[]` — In-plane force per length, ordered xx, yy, xy.
<a id="member-moment"></a>
- `moment: number[]` — Bending moment per length, ordered xx, yy, xy.
<a id="member-shear"></a>
- `shear: number[]` — Transverse force per length, ordered xz, yz.

## See Also

[`createShell`](createShell.md) · [`Shell`](Shell.md) · [`ShellElement`](ShellElement.md) · [`shellEnergy`](shellEnergy.md) · [`ShellNode`](ShellNode.md) · [`ShellOptions`](ShellOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/shell.ts#L370`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/shell.ts#L370)

<!-- END GENERATED -->
