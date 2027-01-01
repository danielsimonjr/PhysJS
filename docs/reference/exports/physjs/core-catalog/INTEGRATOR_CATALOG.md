[PhysJS Reference](../../index.md) / [Core Catalog](index.md) / INTEGRATOR_CATALOG

# INTEGRATOR_CATALOG

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** const · **Entry:** `.` · **Source:** [`core/src/catalog/integrators.ts:25`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/core/src/catalog/integrators.ts#L25)

**Usage**

```ts
INTEGRATOR_CATALOG
```

Every integrator. Semi-implicit Euler updates velocity first, then position with the new velocity; the orientation turns by the exponential map of the new angular velocity.

## Import

```ts
import { INTEGRATOR_CATALOG } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
const INTEGRATOR_CATALOG: readonly [{ readonly name: "semi-implicit-euler"; readonly order: 1; readonly symplectic: true; readonly evaluations: 1; }, { readonly name: "angular-momentum"; readonly order: 1; readonly symplectic: false; readonly evaluations: 1; }, { readonly name: "gyroscopic-euler"; readonly order: 1; readonly symplectic: false; readonly evaluations: 1; }]
```

## See Also

[`IntegratorName`](IntegratorName.md) · [`ActiveCollisionTypes`](ActiveCollisionTypes.md) · [`ActiveEvents`](ActiveEvents.md) · [`ActiveHooks`](ActiveHooks.md) · [`BODY_FIELDS`](BODY_FIELDS.md) · [`BODY_TYPES`](BODY_TYPES.md)

## Reference

- [Public API index](../../../API.md)
- [Core Catalog category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/catalog/integrators.ts#L25`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/core/src/catalog/integrators.ts#L25)

<!-- END GENERATED -->
