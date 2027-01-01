[PhysJS Reference](../../index.md) / [Core Configuration](index.md) / SolverDefaults

# SolverDefaults

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`core/src/config.ts:59`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/core/src/config.ts#L59)

**Usage**

```ts
interface SolverDefaults
```

Contact solver and sleep settings used by `step`.

## Import

```ts
import type { SolverDefaults } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SolverDefaults
```

## Public Members

<a id="member-iterations"></a>
- `readonly iterations: number` — Projected Gauss-Seidel sweeps per step.
<a id="member-baumgarte"></a>
- `readonly baumgarte: number` — Fraction of the penetration beyond `slop` pushed out per step.
<a id="member-jointbaumgarte"></a>
- `readonly jointBaumgarte: number` — Fraction of a joint's drift removed per step.
<a id="member-slop"></a>
- `readonly slop: number` — Penetration left alone, metres, so resting contacts stay touching.
<a id="member-contactmargin"></a>
- `readonly contactMargin: number` — Contact margin `step` passes to `findContacts`, metres.
<a id="member-restitutionthreshold"></a>
- `readonly restitutionThreshold: number` — Approach speed below which restitution is ignored, m/s.
<a id="member-warmstartradius"></a>
- `readonly warmStartRadius: number` — Distance within which a contact point inherits last step's impulses, metres.
<a id="member-sleeplinearspeed"></a>
- `readonly sleepLinearSpeed: number` — Linear speed under which a body counts as resting, m/s.
<a id="member-sleepangularspeed"></a>
- `readonly sleepAngularSpeed: number` — Angular speed under which a body counts as resting, rad/s.
<a id="member-sleeptime"></a>
- `readonly sleepTime: number` — Seconds at rest before a body falls asleep.

## See Also

[`COLLISION_DEFAULTS`](COLLISION_DEFAULTS.md) · [`CollisionDefaults`](CollisionDefaults.md) · [`SOLVER_DEFAULTS`](SOLVER_DEFAULTS.md) · [`SUPPORTED_DIMS`](SUPPORTED_DIMS.md) · [`WORLD_DEFAULTS`](WORLD_DEFAULTS.md)

## Reference

- [Public API index](../../../API.md)
- [Core Configuration category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/config.ts#L59`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/core/src/config.ts#L59)

<!-- END GENERATED -->
