[PhysJS Reference](../../index.md) / [FMI](index.md) / Fmi3Axis

# Fmi3Axis

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/fmi/coupling.ts:19`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/fmi/coupling.ts#L19)

**Usage**

```ts
type Fmi3Axis
```

y = scale * x + offset. A null axis is unconnected.

## Import

```ts
import type { Fmi3Axis } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type Fmi3Axis =
  null | string | { readonly name: string; readonly scale?: number; readonly offset?: number };
```

## See Also

[`Fmi3BodyPort`](Fmi3BodyPort.md) · [`Fmi3Coupling`](Fmi3Coupling.md) · [`Fmi3Port`](Fmi3Port.md) · [`stepFmi3World`](stepFmi3World.md) · [`stepFmiWorld`](stepFmiWorld.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/coupling.ts#L19`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/fmi/coupling.ts#L19)

<!-- END GENERATED -->
