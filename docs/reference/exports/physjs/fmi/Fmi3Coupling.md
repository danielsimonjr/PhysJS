[PhysJS Reference](../../index.md) / [FMI](index.md) / Fmi3Coupling

# Fmi3Coupling

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/fmi/coupling.ts:36`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/fmi/coupling.ts#L36)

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
- `readonly session: { canRestore: boolean; read: (name: string) => Fmi3Value; real: (name: string) => number; advance: (dt: number, inputs?: Readonly<Record<string, Fmi3Value | Fmi3Array>>) => { time: number; steps: number; terminateSimulation: boolean; }; snapshot: () => Fmi3Checkpoint; restore: (key: Fmi3Checkpoint) => void; terminate(): void; outputDerivatives(requests: readonly (readonly [name: string, order: number])[]): Float64Array<ArrayBuffer>; directionalDerivative(unknowns: readonly string[], knowns: readonly string[], seed: readonly number[] | Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>; adjointDerivative(unknowns: readonly string[], knowns: readonly string[], seed: readonly number[] | Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>; jacobian(unknowns: readonly string[], knowns: readonly string[]): { rows: number; columns: number; data: Float64Array<ArrayBuffer>; }; description: Fmi3Description; checkScalar: (name: string, kind: "input" | "output") => void; dimensions(name: string): readonly number[]; readArray(name: string): Fmi3Value[]; time: number; steps: number; ended: boolean; }` — *Unverified: no doc comment*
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
- Source [`functions/src/fmi/coupling.ts#L36`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/fmi/coupling.ts#L36)

<!-- END GENERATED -->
