[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfCableSpringResult

# AncfCableSpringResult

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-spring.ts:28`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/ancf-spring.ts#L28)

**Usage**

```ts
interface AncfCableSpringResult
```

Signed tension is positive in extension, negative in compression. Point loads act on the endpoints in world coordinates.

## Import

```ts
import type { AncfCableSpringResult } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfCableSpringResult
```

## Public Members

<a id="member-pointa"></a>
- `readonly pointA: number[]` — *Unverified: no doc comment*
<a id="member-pointb"></a>
- `readonly pointB: number[]` — *Unverified: no doc comment*
<a id="member-length"></a>
- `readonly length: number` — *Unverified: no doc comment*
<a id="member-extension"></a>
- `readonly extension: number` — *Unverified: no doc comment*
<a id="member-speed"></a>
- `readonly speed: number` — *Unverified: no doc comment*
<a id="member-tension"></a>
- `readonly tension: number` — *Unverified: no doc comment*
<a id="member-forceona"></a>
- `readonly forceOnA: number[]` — *Unverified: no doc comment*
<a id="member-forceonb"></a>
- `readonly forceOnB: number[]` — *Unverified: no doc comment*
<a id="member-energy"></a>
- `readonly energy: number` — *Unverified: no doc comment*
<a id="member-dampingpower"></a>
- `readonly dampingPower: number` — *Unverified: no doc comment*

## See Also

[`AncfCableSpring`](AncfCableSpring.md) · [`ancfCableSpringForces`](ancfCableSpringForces.md) · [`AncfCableSpringPoint`](AncfCableSpringPoint.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-spring.ts#L28`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/ancf-spring.ts#L28)

<!-- END GENERATED -->
