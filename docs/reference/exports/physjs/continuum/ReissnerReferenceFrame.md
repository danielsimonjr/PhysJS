[PhysJS Reference](../../index.md) / [Continuum](index.md) / ReissnerReferenceFrame

# ReissnerReferenceFrame

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/spatial-shell.ts:531`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/spatial-shell.ts#L531)

**Usage**

```ts
interface ReissnerReferenceFrame
```

Undeformed Reissner material basis and physical shape gradients. The corner order follows the element's node list.

## Import

```ts
import type { ReissnerReferenceFrame } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ReissnerReferenceFrame
```

## Public Members

<a id="member-x"></a>
- `readonly x: number[]` — *Unverified: no doc comment*
<a id="member-y"></a>
- `readonly y: number[]` — *Unverified: no doc comment*
<a id="member-z"></a>
- `readonly z: number[]` — *Unverified: no doc comment*
<a id="member-dx"></a>
- `readonly dx: number[]` — *Unverified: no doc comment*
<a id="member-dy"></a>
- `readonly dy: number[]` — *Unverified: no doc comment*
<a id="member-jacobian"></a>
- `readonly jacobian: number` — *Unverified: no doc comment*

## See Also

[`createSparseSpatialShell`](createSparseSpatialShell.md) · [`createSpatialShell`](createSpatialShell.md) · [`solveSparseSpatialShell`](solveSparseSpatialShell.md) · [`solveSpatialShell`](solveSpatialShell.md) · [`SparseSpatialShell`](SparseSpatialShell.md) · [`sparseSpatialShellResponse`](sparseSpatialShellResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/spatial-shell.ts#L531`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/spatial-shell.ts#L531)

<!-- END GENERATED -->
