[PhysJS Reference](../../index.md) / [Continuum](index.md) / thermalPower

# thermalPower

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/thermal.ts:271`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/thermal.ts#L271)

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
- Source [`functions/src/continuum/thermal.ts#L271`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/thermal.ts#L271)

<!-- END GENERATED -->
