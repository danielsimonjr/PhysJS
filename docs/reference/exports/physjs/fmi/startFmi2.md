[PhysJS Reference](../../index.md) / [FMI](index.md) / startFmi2

# startFmi2

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/fmi/fmi2.ts:177`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/fmi/fmi2.ts#L177)

**Usage**

```ts
startFmi2(description, unit, settings)
```

> **Unverified:** no doc comment in source.

## Import

```ts
import { startFmi2 } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function startFmi2(description: Fmi2Description, unit: Fmi2Instance, settings?: Fmi3Experiment): { canRestore: boolean; read: (name: string) => Fmi3Value; real: (name: string) => number; advance: (dt: number, inputs?: Readonly<Record<string, Fmi3Value | Fmi3Array>>) => { time: number; steps: number; terminateSimulation: boolean; }; snapshot: () => Fmi3Checkpoint; restore: (key: Fmi3Checkpoint) => void; terminate(): void; outputDerivatives(requests: readonly (readonly [name: string, order: number])[]): Float64Array<ArrayBuffer>; directionalDerivative(unknowns: readonly string[], knowns: readonly string[], seed: Seed): Float64Array<ArrayBufferLike>; adjointDerivative(unknowns: readonly string[], knowns: readonly string[], seed: Seed): Float64Array<ArrayBufferLike>; jacobian(unknowns: readonly string[], knowns: readonly string[]): { rows: number; columns: number; data: Float64Array<ArrayBuffer>; }; description: Fmi2Description; checkScalar: (name: string, kind: "input" | "output") => void; dimensions(name: string): readonly number[]; readArray(name: string): Fmi3Value[]; time: number; steps: number; ended: boolean; }
```

## See Also

[`Fmi2Component`](Fmi2Component.md) · [`Fmi2Description`](Fmi2Description.md) · [`Fmi2Instance`](Fmi2Instance.md) · [`Fmi2Mode`](Fmi2Mode.md) · [`parseFmi2Description`](parseFmi2Description.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/fmi2.ts#L177`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/fmi/fmi2.ts#L177)

<!-- END GENERATED -->
