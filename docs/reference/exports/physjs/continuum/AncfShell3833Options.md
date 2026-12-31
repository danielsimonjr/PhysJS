[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfShell3833Options

# AncfShell3833Options

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell.ts:152`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/ancf-shell.ts#L152)

**Usage**

```ts
interface AncfShell3833Options
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { AncfShell3833Options } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfShell3833Options
```

## Public Members

<a id="member-family"></a>
- `readonly family: "3833"` — *Unverified: no doc comment*
<a id="member-nodes"></a>
- `readonly nodes: readonly AncfShell3833Node[]` — *Unverified: no doc comment*
<a id="member-damping"></a>
- `readonly damping?: number` — *Unverified: no doc comment*
<a id="member-gravity"></a>
- `readonly gravity?: readonly number[]` — *Unverified: no doc comment*
<a id="member-elements"></a>
- `readonly elements: readonly AncfShellElement[]` — *Unverified: no doc comment*
<a id="member-loadassembly"></a>
- `readonly loadAssembly?: "consistent" | "chrono-10"` — Only select native active-node packing to reproduce Chrono 10 results.
<a id="member-surfaceloads"></a>
- `readonly surfaceLoads?: readonly AncfShellSurfaceLoad[]` — Additional pressure, traction and couple distributions at specified depths.
<a id="member-spherecontact"></a>
- `readonly sphereContact?: AncfShellSphereContact` — Optional prescribed or inertial rigid spheres on the shell.

## See Also

[`ancfBrickPoint`](ancfBrickPoint.md) · [`AncfShell`](AncfShell.md) · [`AncfShell3423Node`](AncfShell3423Node.md) · [`AncfShell3423Options`](AncfShell3423Options.md) · [`AncfShell3833Node`](AncfShell3833Node.md) · [`ancfShellContactResponse`](ancfShellContactResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-shell.ts#L152`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/ancf-shell.ts#L152)

<!-- END GENERATED -->
