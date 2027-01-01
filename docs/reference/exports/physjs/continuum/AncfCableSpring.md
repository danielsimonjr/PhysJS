[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfCableSpring

# AncfCableSpring

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-spring.ts:15`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-spring.ts#L15)

**Usage**

```ts
interface AncfCableSpring
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { AncfCableSpring } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfCableSpring
```

## Public Members

<a id="member-a"></a>
- `readonly a: AncfCableSpringPoint` — *Unverified: no doc comment*
<a id="member-b"></a>
- `readonly b: AncfCableSpringPoint` — *Unverified: no doc comment*
<a id="member-stiffness"></a>
- `readonly stiffness: number` — Axial stiffness in N/m.
<a id="member-damping"></a>
- `readonly damping?: number` — Axial viscous damping in N s/m.
<a id="member-restlength"></a>
- `readonly restLength?: number` — Neutral length in m. Defaults to the initial endpoint distance.

## See Also

[`ancfCableSpringForces`](ancfCableSpringForces.md) · [`AncfCableSpringPoint`](AncfCableSpringPoint.md) · [`AncfCableSpringResult`](AncfCableSpringResult.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-spring.ts#L15`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/ancf-spring.ts#L15)

<!-- END GENERATED -->
