[PhysJS Reference](../../index.md) / [FMI](index.md) / Fmi3LinkPort

# Fmi3LinkPort

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/fmi/export.ts:46`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/fmi/export.ts#L46)

**Usage**

```ts
interface Fmi3LinkPort
```

A marker relative to the principal frame at a reduced link's centre of mass.

## Import

```ts
import type { Fmi3LinkPort } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Fmi3LinkPort
```

## Public Members

<a id="member-name"></a>
- `readonly name: string` — *Unverified: no doc comment*
<a id="member-loads"></a>
- `readonly loads?: boolean` — *Unverified: no doc comment*
<a id="member-position"></a>
- `readonly position?: NumericInput` — *Unverified: no doc comment*
<a id="member-rotation"></a>
- `readonly rotation?: NumericInput` — *Unverified: no doc comment*
<a id="member-mechanism"></a>
- `readonly mechanism: string` — *Unverified: no doc comment*
<a id="member-link"></a>
- `readonly link: string` — *Unverified: no doc comment*

## See Also

[`exportFmi3Scenario`](exportFmi3Scenario.md) · [`Fmi3ExportOptions`](Fmi3ExportOptions.md) · [`Fmi3ExportPort`](Fmi3ExportPort.md) · [`chronoFmiFrameValues`](chronoFmiFrameValues.md) · [`chronoFmiQuaternion`](chronoFmiQuaternion.md) · [`chronoFmiVector`](chronoFmiVector.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/export.ts#L46`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/fmi/export.ts#L46)

<!-- END GENERATED -->
