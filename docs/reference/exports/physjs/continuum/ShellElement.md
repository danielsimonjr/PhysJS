[PhysJS Reference](../../index.md) / [Continuum](index.md) / ShellElement

# ShellElement

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/shell.ts:31`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/shell.ts#L31)

**Usage**

```ts
interface ShellElement
```

Connectivity and material data for a shell element.

## Import

```ts
import type { ShellElement } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShellElement
```

## Public Members

<a id="member-nodes"></a>
- `readonly nodes: readonly number[]` — Four corners in perimeter order. The linear shell requires coplanarity.
<a id="member-thickness"></a>
- `readonly thickness: number` — *Unverified: no doc comment*
<a id="member-young"></a>
- `readonly young: number` — *Unverified: no doc comment*
<a id="member-poisson"></a>
- `readonly poisson: number` — *Unverified: no doc comment*
<a id="member-density"></a>
- `readonly density: number` — *Unverified: no doc comment*
<a id="member-pressure"></a>
- `readonly pressure?: number` — Uniform pressure in Pa along the positive local normal.

## See Also

[`createShell`](createShell.md) · [`Shell`](Shell.md) · [`shellEnergy`](shellEnergy.md) · [`ShellNode`](ShellNode.md) · [`ShellOptions`](ShellOptions.md) · [`shellResponse`](shellResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/shell.ts#L31`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/shell.ts#L31)

<!-- END GENERATED -->
