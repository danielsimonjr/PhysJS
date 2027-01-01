[PhysJS Reference](../../index.md) / [Dynamics](index.md) / StepHooks

# StepHooks

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/dynamics/solver.ts:589`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/dynamics/solver.ts#L589)

**Usage**

```ts
interface StepHooks
```

Callbacks for the phases of a simulation step.

## Import

```ts
import type { StepHooks } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface StepHooks
```

## Public Members

<a id="member-jointresponse"></a>
- `readonly jointResponse?: ReadonlyMap<JointHandle, JointResponse>` — Implicit recovery and post-motion velocity relaxation on selected rigid joint axes.
<a id="member-maxlinearspeed"></a>
- `readonly maxLinearSpeed?: number` — Cap linear speed in m/s after the solve and before advancing positions.
<a id="member-contactresponse"></a>
- `readonly contactResponse?: ContactResponse` — Use a frequency-based normal spring, relax after motion, then apply restitution.
<a id="member-nsccontact"></a>
- `readonly nscContact?: NscContactOptions` — Project a 3D non-smooth contact block at both penetrating and speculative contacts.
<a id="member-profile"></a>
- `readonly profile?: (profile: StepProfile) => void` — Called once after a committed step, including empty scenes.
<a id="member-filter"></a>
- `readonly filter?: (contact: ContactManifold) => boolean` — Exclude a detected pair from both events and solving.
<a id="member-presolve"></a>
- `readonly preSolve?: (contact: ContactManifold) => false | ContactMaterial | void` — Return false to suppress response only, or override combined coefficients for this step.
<a id="member-postsolve"></a>
- `readonly postSolve?: (result: SolvedContact) => void` — Called after a completed step, once per solved point.
<a id="member-filtercontactpair"></a>
- `readonly filterContactPair?: FilterPair<0 | 1 | null>` — For subscribed solids, return null to drop a pair, EMPTY for events only, or COMPUTE_IMPULSE to use the normal solver rules.
<a id="member-filterintersectionpair"></a>
- `readonly filterIntersectionPair?: FilterPair<boolean>` — For subscribed pairs involving sensors, return false to skip overlap detection.

## See Also

[`ContactMaterial`](ContactMaterial.md) · [`JointResponse`](JointResponse.md) · [`SolvedContact`](SolvedContact.md) · [`StepProfile`](StepProfile.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/solver.ts#L589`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/dynamics/solver.ts#L589)

<!-- END GENERATED -->
