[PhysJS Reference](../../index.md) / [Continuum](index.md) / Shell

# Shell

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/shell.ts:66`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/shell.ts#L66)

**Usage**

```ts
interface Shell
```

Assembled shell model.

## Import

```ts
import type { Shell } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Shell
```

## Public Members

<a id="member-type"></a>
- `readonly type: "shell"` — *Unverified: no doc comment*
<a id="member-elements"></a>
- `readonly elements: readonly Facet[]` — *Unverified: no doc comment*
<a id="member-stiffness"></a>
- `readonly stiffness: readonly (readonly number[])[]` — *Unverified: no doc comment*
<a id="member-free"></a>
- `readonly free: readonly number[]` — *Unverified: no doc comment*
<a id="member-rest"></a>
- `readonly rest: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-displacement"></a>
- `readonly displacement: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-velocity"></a>
- `readonly velocity: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-mass"></a>
- `readonly mass: readonly (readonly number[])[]` — *Unverified: no doc comment*
<a id="member-damping"></a>
- `readonly damping: number` — *Unverified: no doc comment*
<a id="member-time"></a>
- `time: number` — *Unverified: no doc comment*
<a id="member-load"></a>
- `readonly load: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-reaction"></a>
- `readonly reaction: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*

## See Also

[`createShell`](createShell.md) · [`ShellElement`](ShellElement.md) · [`shellEnergy`](shellEnergy.md) · [`ShellNode`](ShellNode.md) · [`ShellOptions`](ShellOptions.md) · [`shellResponse`](shellResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/shell.ts#L66`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/shell.ts#L66)

<!-- END GENERATED -->
