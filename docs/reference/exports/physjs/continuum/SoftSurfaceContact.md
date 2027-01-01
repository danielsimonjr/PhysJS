[PhysJS Reference](../../index.md) / [Continuum](index.md) / SoftSurfaceContact

# SoftSurfaceContact

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-surface.ts:223`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/soft-surface.ts#L223)

**Usage**

```ts
interface SoftSurfaceContact
```

Surface point with contact information.

## Import

```ts
import type { SoftSurfaceContact } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoftSurfaceContact
```

## Public Members

<a id="member-impulse"></a>
- `readonly impulse: readonly number[]` — Applied to the rigid body, in N s. Each particle receives -weight times this impulse.
<a id="member-normalimpulse"></a>
- `readonly normalImpulse: number` — *Unverified: no doc comment*
<a id="member-collider"></a>
- `readonly collider: ColliderHandle` — *Unverified: no doc comment*
<a id="member-rigidbody"></a>
- `readonly rigidBody: BodyHandle` — *Unverified: no doc comment*
<a id="member-normal"></a>
- `readonly normal: readonly number[]` — Direction toward the rigid shape.
<a id="member-fraction"></a>
- `readonly fraction: number` — Predicted time of impact divided by dt. Zero for initial contacts.
<a id="member-depth"></a>
- `readonly depth: number` — Signed effective penetration at the sample, including both stand-offs.
<a id="member-body"></a>
- `readonly body: number` — Soft body index in the call, face index and particle indices before any end-of-step tears.
<a id="member-face"></a>
- `readonly face: number` — Stable skin element ID, or index in the lattice surface or structural edges.
<a id="member-skin"></a>
- `readonly skin?: number` — When present, index into options.skins and coordinates on that element before host interpolation.
<a id="member-cluster"></a>
- `readonly cluster?: number` — Index in options.clusters and stable mesh slot, for a cluster contact.
<a id="member-mesh"></a>
- `readonly mesh?: number` — *Unverified: no doc comment*
<a id="member-barycentric"></a>
- `readonly barycentric?: readonly number[]` — *Unverified: no doc comment*
<a id="member-nodes"></a>
- `readonly nodes: readonly number[]` — *Unverified: no doc comment*
<a id="member-weights"></a>
- `readonly weights: readonly number[]` — *Unverified: no doc comment*
<a id="member-point"></a>
- `readonly point: readonly number[]` — World point on the particle surface.

## See Also

[`SoftRecoveryOptions`](SoftRecoveryOptions.md) · [`SoftSurfaceContactOptions`](SoftSurfaceContactOptions.md) · [`SoftSurfaceLocation`](SoftSurfaceLocation.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-surface.ts#L223`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/soft-surface.ts#L223)

<!-- END GENERATED -->
