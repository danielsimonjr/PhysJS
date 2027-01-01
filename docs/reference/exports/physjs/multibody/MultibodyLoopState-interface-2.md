[PhysJS Reference](../../index.md) / [Multibody](index.md) / MultibodyLoopState

# MultibodyLoopState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/multibody/loops.ts:60`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/multibody/loops.ts#L60)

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
- `readonly error: number` — Signed extension in metres for a distance, separation norm for a point.
<a id="member-speed"></a>
- `readonly speed: number` — Extension rate, or norm of the point velocity difference, in m/s.
<a id="member-impulse"></a>
- `readonly impulse: number[]` — Total world-space impulse on endpoint B over the last step, N s.
<a id="member-force"></a>
- `readonly force: number[]` — Mean world-space force on endpoint B over the last step, N.

## See Also

[`multibodyLoopState`](multibodyLoopState.md) · [`multibodyMimicState`](multibodyMimicState.md) · [`multibodyPlanetaryState`](multibodyPlanetaryState.md) · [`applyMultibodyImpulse`](applyMultibodyImpulse.md) · [`createMultibody`](createMultibody.md) · [`createMultibodyScene`](createMultibodyScene.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/loops.ts#L60`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/multibody/loops.ts#L60)

<!-- END GENERATED -->
