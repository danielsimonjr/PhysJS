[PhysJS Reference](../../index.md) / [Continuum](index.md) / ShellSpherePoint

# ShellSpherePoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/shell-sphere.ts:52`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/shell-sphere.ts#L52)

**Usage**

```ts
interface ShellSpherePoint
```

Force on a probe at a single closest point on a panel.

## Import

```ts
import type { ShellSpherePoint } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShellSpherePoint
```

## Public Members

<a id="member-sphere"></a>
- `sphere: number` — Index in sphereContact.spheres.
<a id="member-node"></a>
- `node: number` — Spatial node at the sphere or capsule center.
<a id="member-center"></a>
- `center: number[]` — *Unverified: no doc comment*
<a id="member-spine"></a>
- `spine?: { position: number[]; parameter: number; feature: 'cap' | 'barrel' | 'parallel'; }` — Active point on the capsule spine, when configured. Parameter in [-1,1]. The frictional source moment is measured about this point.
<a id="member-normalforce"></a>
- `normalForce: number` — Nonnegative compressive force in N before tangential friction.
<a id="member-target"></a>
- `target: number` — *Unverified: no doc comment*
<a id="member-targetweights"></a>
- `targetWeights: number[]` — *Unverified: no doc comment*
<a id="member-coordinates"></a>
- `coordinates: number[]` — Natural coordinates on the target, between −1 and 1.
<a id="member-feature"></a>
- `feature: "corner" | "edge" | "face"` — *Unverified: no doc comment*
<a id="member-gap"></a>
- `gap: number` — Signed separation in m. Negative in compression.
<a id="member-normal"></a>
- `normal: number[]` — Unit vector from the target to the source midsurface.
<a id="member-force"></a>
- `force: number[]` — Physical force in N on the source. The opposite force acts on the target.
<a id="member-shear"></a>
- `shear?: ShellContactShear` — Friction force and two couples. Absent on the increment completing cohesive rupture.
<a id="member-targetpoint"></a>
- `targetPoint: number[]` — *Unverified: no doc comment*

## See Also

[`ShellSphere`](ShellSphere.md) · [`ShellSphereContact`](ShellSphereContact.md) · [`ShellSphereResponse`](ShellSphereResponse.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/shell-sphere.ts#L52`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/shell-sphere.ts#L52)

<!-- END GENERATED -->
