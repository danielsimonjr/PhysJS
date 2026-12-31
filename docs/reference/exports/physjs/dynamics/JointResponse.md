[PhysJS Reference](../../index.md) / [Dynamics](index.md) / JointResponse

# JointResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/dynamics/solver.ts:555`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/dynamics/solver.ts#L555)

**Usage**

```ts
interface JointResponse
```

Per-step tuning of rigid joint constraints without modifying their drives.

## Import

```ts
import type { JointResponse } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
interface JointResponse
```

## Public Members

<a id="member-hertz"></a>
- `readonly hertz: number` — *Unverified: no doc comment*
<a id="member-dampingratio"></a>
- `readonly dampingRatio: number` — *Unverified: no doc comment*

## See Also

[`ContactMaterial`](ContactMaterial.md) · [`SolvedContact`](SolvedContact.md) · [`StepHooks`](StepHooks.md) · [`StepProfile`](StepProfile.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/solver.ts#L555`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/dynamics/solver.ts#L555)

<!-- END GENERATED -->
