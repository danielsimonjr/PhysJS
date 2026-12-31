[PhysJS Reference](../../index.md) / [Continuum](index.md) / ShellOptions

# ShellOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/shell.ts:43`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/shell.ts#L43)

**Usage**

```ts
interface ShellOptions
```

Geometry and loading of the shell model.

## Import

```ts
import type { ShellOptions } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
interface ShellOptions
```

## Public Members

<a id="member-nodes"></a>
- `readonly nodes: readonly ShellNode[]` — *Unverified: no doc comment*
<a id="member-elements"></a>
- `readonly elements: readonly (ShellElement | LayeredShellElement)[]` — *Unverified: no doc comment*
<a id="member-gravity"></a>
- `readonly gravity?: readonly number[]` — *Unverified: no doc comment*
<a id="member-damping"></a>
- `readonly damping?: number` — Mass-proportional damping coefficient in 1/s.

## See Also

[`createShell`](createShell.md) · [`Shell`](Shell.md) · [`ShellElement`](ShellElement.md) · [`shellEnergy`](shellEnergy.md) · [`ShellNode`](ShellNode.md) · [`shellResponse`](shellResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/shell.ts#L43`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/shell.ts#L43)

<!-- END GENERATED -->
