[PhysJS Reference](../../index.md) / [Multibody](index.md) / MultibodyLoopState

# MultibodyLoopState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/multibody/loops.ts:164`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/multibody/loops.ts#L164)

**Usage**

```ts
interface MultibodyLoopState
```

Current measurements of a multibody loop closure.

## Import

```ts
import type { MultibodyLoopState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface MultibodyLoopState
```

## Public Members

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
<a id="member-angularerror"></a>
- `readonly angularError: number` — Magnitude of the constrained rotation error in radians (0 for point/distance loops).
<a id="member-angularspeed"></a>
- `readonly angularSpeed: number` — Magnitude of the constrained relative angular velocity in rad/s.
<a id="member-angularimpulse"></a>
- `readonly angularImpulse: number[]` — Total world-space angular impulse on endpoint B over the last step, N m s.
<a id="member-torque"></a>
- `readonly torque: number[]` — Mean world-space torque on endpoint B over the last step, N m.

## See Also

[`multibodyLoopState`](multibodyLoopState.md) · [`multibodyMimicState`](multibodyMimicState.md) · [`multibodyPlanetaryState`](multibodyPlanetaryState.md) · [`applyMultibodyImpulse`](applyMultibodyImpulse.md) · [`createMultibody`](createMultibody.md) · [`createMultibodyScene`](createMultibodyScene.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/loops.ts#L164`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/multibody/loops.ts#L164)

<!-- END GENERATED -->
