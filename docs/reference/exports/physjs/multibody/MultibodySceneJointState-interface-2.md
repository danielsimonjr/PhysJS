[PhysJS Reference](../../index.md) / [Multibody](index.md) / MultibodySceneJointState

# MultibodySceneJointState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/multibody/scene-rows.ts:100`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/scene-rows.ts#L100)

**Usage**

```ts
interface MultibodySceneJointState
```

Measured state of a scene joint.

## Import

```ts
import type { MultibodySceneJointState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface MultibodySceneJointState
```

## Public Members

<a id="member-angularerror"></a>
- `readonly angularError: number` — Magnitudes of the constrained rotation and relative angular velocity, rad and rad/s.
<a id="member-angularspeed"></a>
- `readonly angularSpeed: number` — Magnitude of the constrained relative angular velocity in rad/s.
<a id="member-angularimpulse"></a>
- `readonly angularImpulse: number[]` — Free couple on B in world axes. Includes the pitch force's moment about shaft B for gears and pulleys.
<a id="member-torque"></a>
- `readonly torque: number[]` — Mean world-space torque on endpoint B over the last step, N m.
<a id="member-coordinate"></a>
- `readonly coordinate?: number` — Signed hinge angle, rail displacement or rope separation, and its derivative.
<a id="member-rate"></a>
- `readonly rate?: number` — *Unverified: no doc comment*
<a id="member-limiterror"></a>
- `readonly limitError: number` — Signed excursion outside the interval. Positive for upper violations.
<a id="member-limitimpulse"></a>
- `readonly limitImpulse: number` — Stop impulse on B. Negative for upper stops and rope tension.
<a id="member-driveeffort"></a>
- `readonly driveEffort: number` — Mean motor force or torque on B over the last step.
<a id="member-cable"></a>
- `readonly cable?: MultibodyCableState` — Present for a rope routed through one or more points.
<a id="member-transmission"></a>
- `readonly transmission?: { readonly pointA: number[]; readonly pointB: number[]; readonly direction: number[]; readonly speedA: number; readonly speedB: number; readonly slip: number; }` — World pitch geometry and speeds in m/s. Absent for a disengaged transmission.
<a id="member-pointa"></a>
- `readonly pointA: number[]` — *Unverified: no doc comment*
<a id="member-pointb"></a>
- `readonly pointB: number[]` — *Unverified: no doc comment*
<a id="member-error"></a>
- `readonly error: number` — Signed extension in metres for a distance, or constrained separation norm otherwise.
<a id="member-speed"></a>
- `readonly speed: number` — Extension rate, or norm of the constrained relative linear velocity, in m/s.
<a id="member-impulse"></a>
- `readonly impulse: number[]` — Total world-space impulse on endpoint B over the last step, N s.
<a id="member-force"></a>
- `readonly force: number[]` — Mean world-space force on endpoint B over the last step, N.

## See Also

[`MultibodySceneJointDescriptor`](MultibodySceneJointDescriptor.md) · [`applyMultibodyImpulse`](applyMultibodyImpulse.md) · [`createMultibody`](createMultibody.md) · [`createMultibodyScene`](createMultibodyScene.md) · [`createMultibodySceneJoint`](createMultibodySceneJoint.md) · [`createMultibodyShaftNetwork`](createMultibodyShaftNetwork.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/scene-rows.ts#L100`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/scene-rows.ts#L100)

<!-- END GENERATED -->
