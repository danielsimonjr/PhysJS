[PhysJS Reference](../../index.md) / [Scenarios](index.md) / ScenarioInstance

# ScenarioInstance

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/scenario.ts:144`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/scenario.ts#L144)

**Usage**

```ts
interface ScenarioInstance
```

Placement of an asset in a scenario.

## Import

```ts
import type { ScenarioInstance } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ScenarioInstance
```

## Public Members

<a id="member-id"></a>
- `readonly id: string` — *Unverified: no doc comment*
<a id="member-asset"></a>
- `readonly asset: string` — *Unverified: no doc comment*
<a id="member-axislocks"></a>
- `readonly axisLocks?: AxisLocks` — Replace the asset's locks, or pass an empty object to clear them.
<a id="member-persistentload"></a>
- `readonly persistentLoad?: PersistentLoad` — Constant force and torque. Instance values replace asset values.
<a id="member-kinematictarget"></a>
- `readonly kinematicTarget?: KinematicOriginTarget` — Prescribe the authored pose for the first enabled step.
<a id="member-additionalmass"></a>
- `readonly additionalMass?: number | ColliderMassProperties` — Extra mass or complete inertial properties in the authored frame.
<a id="member-solver"></a>
- `readonly solver?: BodySolverOptions` — *Unverified: no doc comment*
<a id="member-position"></a>
- `position?: NumericInput` — World position of the centre of mass, metres.
<a id="member-rotation"></a>
- `rotation?: NumericInput` — Orientation, a quaternion `[w, x, y, z]`; normalized on input.
<a id="member-linearvelocity"></a>
- `linearVelocity?: NumericInput` — World linear velocity, m/s. Must be zero on a static or kinematic-position body.
<a id="member-angularvelocity"></a>
- `angularVelocity?: NumericInput` — World angular velocity, rad/s. Must be zero on a static or kinematic-position body.

## See Also

[`applyScenarioHydraulic`](applyScenarioHydraulic.md) · [`createScenario`](createScenario.md) · [`getScenarioChain`](getScenarioChain.md) · [`getScenarioVoxelGrid`](getScenarioVoxelGrid.md) · [`LoadedController`](LoadedController.md) · [`LoadedHydraulic`](LoadedHydraulic.md)

## Reference

- [Public API index](../../../API.md)
- [Scenarios category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/scenario.ts#L144`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/scenario.ts#L144)

<!-- END GENERATED -->
