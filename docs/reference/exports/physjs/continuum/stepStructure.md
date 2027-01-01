[PhysJS Reference](../../index.md) / [Continuum](index.md) / stepStructure

# stepStructure

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/structure.ts:578`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/structure.ts#L578)

**Usage**

```ts
stepStructure(s, dt, method)
```

Advance M u'' + damping M u' + K u = load, assuming constant loading over dt.

## Import

```ts
import { stepStructure } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepStructure(s: Structure, dt: number, method?: StructureIntegrator): void
```

## See Also

[`createSparseStructure`](createSparseStructure.md) · [`createStructure`](createStructure.md) · [`elementStress`](elementStress.md) · [`ElementStress`](ElementStress-type-2.md) · [`HexaCurvature`](HexaCurvature-interface-2.md) · [`HexaElement`](HexaElement.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/structure.ts#L578`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/structure.ts#L578)

<!-- END GENERATED -->
