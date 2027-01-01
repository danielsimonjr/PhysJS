[PhysJS Reference](../../index.md) / [Continuum](index.md) / closestAncfShell

# closestAncfShell

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell-contact.ts:245`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-shell-contact.ts#L245)

**Usage**

```ts
closestAncfShell(m, point, elements?)
```

Closest position on the configured contact surface without its swept radius. With no contact configuration, use the physical element midsurface.

## Import

```ts
import { closestAncfShell } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function closestAncfShell(m: Model, point: readonly number[], elements?: readonly number[]): { element: number; xi: number; eta: number; position: V; distance: number; }
```

## See Also

[`AncfShellContactPoint`](AncfShellContactPoint.md) · [`AncfShellSphere`](AncfShellSphere.md) · [`AncfShellSphereContact`](AncfShellSphereContact.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-shell-contact.ts#L245`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-shell-contact.ts#L245)

<!-- END GENERATED -->
