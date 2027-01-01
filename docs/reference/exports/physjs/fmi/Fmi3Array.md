[PhysJS Reference](../../index.md) / [FMI](index.md) / Fmi3Array

# Fmi3Array

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/fmi/instance.ts:85`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/fmi/instance.ts#L85)

**Usage**

```ts
type Fmi3Array
```

Arrays are flat, with the last dimension varying fastest.

## Import

```ts
import type { Fmi3Array } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type Fmi3Array =
  | readonly Fmi3Value[]
  | Float64Array
  | Float32Array
  | Int8Array
  | Uint8Array
  | Int16Array
  | Uint16Array
  | Int32Array
  | Uint32Array
  | BigInt64Array
  | BigUint64Array;
```

## See Also

[`Fmi3Component`](Fmi3Component.md) · [`Fmi3Instance`](Fmi3Instance.md) · [`Fmi3Status`](Fmi3Status.md) · [`Fmi3Step`](Fmi3Step.md) · [`Fmi3Value`](Fmi3Value.md) · [`Fmi3Values`](Fmi3Values.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/instance.ts#L85`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/fmi/instance.ts#L85)

<!-- END GENERATED -->
