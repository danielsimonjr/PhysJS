[PhysJS Reference](../../index.md) / [Dynamics](index.md) / StepProfile

# StepProfile

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/dynamics/solver.ts:560`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/dynamics/solver.ts#L560)

**Usage**

```ts
interface StepProfile
```

Optional wall-clock diagnostics. Durations are in milliseconds, outside the snapshot.

## Import

```ts
import type { StepProfile } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface StepProfile
```

## Public Members

<a id="member-candidatepairs"></a>
- `readonly candidatePairs: number` — *Unverified: no doc comment*
<a id="member-manifolds"></a>
- `readonly manifolds: number` — *Unverified: no doc comment*
<a id="member-recycledmanifolds"></a>
- `readonly recycledManifolds: number` — *Unverified: no doc comment*
<a id="member-solvedpoints"></a>
- `readonly solvedPoints: number` — *Unverified: no doc comment*
<a id="member-persistedpoints"></a>
- `readonly persistedPoints: number` — *Unverified: no doc comment*
<a id="member-islands"></a>
- `readonly islands: number` — *Unverified: no doc comment*
<a id="member-rows"></a>
- `readonly rows: number` — *Unverified: no doc comment*
<a id="member-jobs"></a>
- `readonly jobs: number` — *Unverified: no doc comment*
<a id="member-collisionjobs"></a>
- `readonly collisionJobs: number` — *Unverified: no doc comment*
<a id="member-collisionms"></a>
- `readonly collisionMs: number` — *Unverified: no doc comment*
<a id="member-preparationms"></a>
- `readonly preparationMs: number` — *Unverified: no doc comment*
<a id="member-solvems"></a>
- `readonly solveMs: number` — *Unverified: no doc comment*
<a id="member-integrationms"></a>
- `readonly integrationMs: number` — *Unverified: no doc comment*

## See Also

[`ContactMaterial`](ContactMaterial.md) · [`JointResponse`](JointResponse.md) · [`SolvedContact`](SolvedContact.md) · [`StepHooks`](StepHooks.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/solver.ts#L560`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/dynamics/solver.ts#L560)

<!-- END GENERATED -->
