[PhysJS Reference](../../index.md) / [Dynamics](index.md) / JointResponse

# JointResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/dynamics/solver.ts:572`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/dynamics/solver.ts#L572)

**Usage**

```ts
interface JointResponse
```

Per-step tuning of rigid joint constraints without modifying their drives.

## Import

```ts
import type { JointResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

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
- Source [`functions/src/dynamics/solver.ts#L572`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/dynamics/solver.ts#L572)

<!-- END GENERATED -->
