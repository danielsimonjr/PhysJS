[PhysJS Reference](../../index.md) / [Continuum](index.md) / thermalPower

# thermalPower

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/thermal.ts:390`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/thermal.ts#L390)

**Usage**

```ts
thermalPower(s)
```

Nodal heat input (W) before storage and temperature constraints.

## Import

```ts
import { thermalPower } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function thermalPower(s: System): { applied: Float64Array<ArrayBufferLike>; convection: Float64Array<ArrayBufferLike>; internal: Float64Array<ArrayBufferLike>; }
```

## See Also

[`createSparseThermal`](createSparseThermal.md) · [`createThermal`](createThermal.md) · [`solveSparseThermal`](solveSparseThermal.md) · [`solveThermal`](solveThermal.md) · [`SparseThermal`](SparseThermal.md) · [`stepSparseThermal`](stepSparseThermal.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/thermal.ts#L390`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/thermal.ts#L390)

<!-- END GENERATED -->
