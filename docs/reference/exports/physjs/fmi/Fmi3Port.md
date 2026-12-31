[PhysJS Reference](../../index.md) / [FMI](index.md) / Fmi3Port

# Fmi3Port

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/fmi/coupling.ts:22`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/fmi/coupling.ts#L22)

**Usage**

```ts
type Fmi3Port
```

Connect a complete rank-one variable using a shared scale and offset.

## Import

```ts
import type { Fmi3Port } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type Fmi3Port =
  | readonly Fmi3Axis[]
  | { readonly array: string; readonly scale?: number; readonly offset?: number };
```

## See Also

[`Fmi3Axis`](Fmi3Axis.md) · [`Fmi3BodyPort`](Fmi3BodyPort.md) · [`Fmi3Coupling`](Fmi3Coupling.md) · [`stepFmi3World`](stepFmi3World.md) · [`stepFmiWorld`](stepFmiWorld.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/coupling.ts#L22`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/fmi/coupling.ts#L22)

<!-- END GENERATED -->
