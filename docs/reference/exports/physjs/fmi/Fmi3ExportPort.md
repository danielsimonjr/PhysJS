[PhysJS Reference](../../index.md) / [FMI](index.md) / Fmi3ExportPort

# Fmi3ExportPort

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/fmi/export.ts:15`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/fmi/export.ts#L15)

**Usage**

```ts
interface Fmi3ExportPort
```

A named, body-fixed observation frame with an optional applied wrench.

## Import

```ts
import type { Fmi3ExportPort } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Fmi3ExportPort
```

## Public Members

<a id="member-name"></a>
- `readonly name: string` — *Unverified: no doc comment*
<a id="member-body"></a>
- `readonly body: string` — *Unverified: no doc comment*
<a id="member-loads"></a>
- `readonly loads?: boolean` — *Unverified: no doc comment*
<a id="member-position"></a>
- `readonly position?: NumericInput` — *Unverified: no doc comment*
<a id="member-rotation"></a>
- `readonly rotation?: NumericInput` — *Unverified: no doc comment*

## See Also

[`exportFmi3Scenario`](exportFmi3Scenario.md) · [`Fmi3ExportOptions`](Fmi3ExportOptions.md) · [`Fmi3LinkPort`](Fmi3LinkPort.md) · [`chronoFmiFrameValues`](chronoFmiFrameValues.md) · [`chronoFmiQuaternion`](chronoFmiQuaternion.md) · [`chronoFmiVector`](chronoFmiVector.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/export.ts#L15`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/fmi/export.ts#L15)

<!-- END GENERATED -->
