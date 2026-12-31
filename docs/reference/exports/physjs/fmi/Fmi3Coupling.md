[PhysJS Reference](../../index.md) / [FMI](index.md) / Fmi3Coupling

# Fmi3Coupling

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/fmi/coupling.ts:36`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/fmi/coupling.ts#L36)

**Usage**

```ts
interface Fmi3Coupling
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { Fmi3Coupling } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Fmi3Coupling
```

## Public Members

<a id="member-session"></a>
- `readonly session: { canRestore: boolean; read: (name: string) => Fmi3Value; real: (name: string) => number; ... 14 more ...; ended: boolean; }` — *Unverified: no doc comment*
<a id="member-bodies"></a>
- `readonly bodies: readonly Fmi3BodyPort[]` — *Unverified: no doc comment*
<a id="member-inputs"></a>
- `readonly inputs?: Readonly<Record<string, Fmi3Value | Fmi3Array>>` — *Unverified: no doc comment*

## See Also

[`Fmi3Axis`](Fmi3Axis.md) · [`Fmi3BodyPort`](Fmi3BodyPort.md) · [`Fmi3Port`](Fmi3Port.md) · [`stepFmi3World`](stepFmi3World.md) · [`stepFmiWorld`](stepFmiWorld.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/coupling.ts#L36`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/fmi/coupling.ts#L36)

<!-- END GENERATED -->
