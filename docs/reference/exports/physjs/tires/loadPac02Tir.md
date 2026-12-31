[PhysJS Reference](../../index.md) / [Tires](index.md) / loadPac02Tir

# loadPac02Tir

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/pac02-tir.ts:115`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/pac02-tir.ts#L115)

**Usage**

```ts
loadPac02Tir(source, options)
```

Import a PAC2002 / MF_05 property file from text. Inspect ignored for unused section keys. Radius is metres and tireDamping N s/m.

## Import

```ts
import { loadPac02Tir } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function loadPac02Tir(source: string, options?: Pac02TirOptions): { radius: number; tire: Pac02Model; tireDamping: number; ignored: string[]; }
```

## See Also

[`Pac02TirOptions`](Pac02TirOptions.md) · [`applyShellTire`](applyShellTire.md) · [`ChronoFialaModel`](ChronoFialaModel.md) · [`chronoFialaNormalForce`](chronoFialaNormalForce.md) · [`createShellTire`](createShellTire.md) · [`estimateTMsimpleTire`](estimateTMsimpleTire.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/pac02-tir.ts#L115`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/pac02-tir.ts#L115)

<!-- END GENERATED -->
