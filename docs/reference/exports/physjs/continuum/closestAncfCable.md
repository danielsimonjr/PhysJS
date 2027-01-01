[PhysJS Reference](../../index.md) / [Continuum](index.md) / closestAncfCable

# closestAncfCable

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-contact.ts:205`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-contact.ts#L205)

**Usage**

```ts
closestAncfCable(m, point, elements?)
```

Find the global nearest centerline point on the chosen cubic spans.

## Import

```ts
import { closestAncfCable } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function closestAncfCable(m: Model, point: readonly number[], elements?: readonly number[]): { element: number; parameter: number; distance: number; position: number[]; }
```

## See Also

[`AncfCableContact`](AncfCableContact.md) · [`AncfCableContactPoint`](AncfCableContactPoint.md) · [`AncfCableContactReport`](AncfCableContactReport.md) · [`AncfCableSphere`](AncfCableSphere.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-contact.ts#L205`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-contact.ts#L205)

<!-- END GENERATED -->
