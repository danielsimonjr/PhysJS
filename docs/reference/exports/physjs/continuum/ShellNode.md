[PhysJS Reference](../../index.md) / [Continuum](index.md) / ShellNode

# ShellNode

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/shell.ts:22`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/shell.ts#L22)

**Usage**

```ts
interface ShellNode
```

Node of a shell mesh.

## Import

```ts
import type { ShellNode } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShellNode
```

## Public Members

<a id="member-position"></a>
- `readonly position: readonly number[]` — *Unverified: no doc comment*
<a id="member-fixed"></a>
- `readonly fixed?: readonly boolean[]` — Global translations followed by rotations about global axes.
<a id="member-load"></a>
- `readonly load?: readonly number[]` — Force in N followed by moment in N m.

## See Also

[`createShell`](createShell.md) · [`Shell`](Shell.md) · [`ShellElement`](ShellElement.md) · [`shellEnergy`](shellEnergy.md) · [`ShellOptions`](ShellOptions.md) · [`shellResponse`](shellResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/shell.ts#L22`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/shell.ts#L22)

<!-- END GENERATED -->
