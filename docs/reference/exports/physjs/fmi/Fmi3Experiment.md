[PhysJS Reference](../../index.md) / [FMI](index.md) / Fmi3Experiment

# Fmi3Experiment

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/fmi/session.ts:16`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/fmi/session.ts#L16)

**Usage**

```ts
interface Fmi3Experiment
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { Fmi3Experiment } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Fmi3Experiment
```

## Public Members

<a id="member-starttime"></a>
- `readonly startTime?: number` — *Unverified: no doc comment*
<a id="member-stoptime"></a>
- `readonly stopTime?: number` — *Unverified: no doc comment*
<a id="member-tolerance"></a>
- `readonly tolerance?: number` — *Unverified: no doc comment*
<a id="member-structuralparameters"></a>
- `readonly structuralParameters?: Readonly<Record<string, bigint>>` — Override UInt64 structural parameters in configuration mode before initialization.
<a id="member-parameters"></a>
- `readonly parameters?: Readonly<Record<string, Fmi3Array | Fmi3Value>>` — *Unverified: no doc comment*
<a id="member-inputs"></a>
- `readonly inputs?: Readonly<Record<string, Fmi3Array | Fmi3Value>>` — *Unverified: no doc comment*

## See Also

[`Fmi3Checkpoint`](Fmi3Checkpoint.md) · [`Fmi3Session`](Fmi3Session.md) · [`startFmi3`](startFmi3.md) · [`chronoFmiFrameValues`](chronoFmiFrameValues.md) · [`chronoFmiQuaternion`](chronoFmiQuaternion.md) · [`chronoFmiVector`](chronoFmiVector.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/session.ts#L16`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/fmi/session.ts#L16)

<!-- END GENERATED -->
