[PhysJS Reference](../../index.md) / [Dynamics](index.md) / ContactMaterial

# ContactMaterial

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/dynamics/solver.ts:506`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/dynamics/solver.ts#L506)

**Usage**

```ts
type ContactMaterial
```

The material value of a contact, combined from its colliders by the field's rule.

## Import

```ts
import type { ContactMaterial } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type ContactMaterial = Partial<Record<MaterialFieldName, number>> & {
  [deferRollingResistance]?: true;
  [sameCircleFeature]?: true;
  [retainedContactAnchor]?: Arms & {
    readonly localA: Vec;
    readonly localB: Vec;
    readonly meshAnchor: NonNullable<CachedImpulse['meshAnchor']>;
  };
  [retainedContactPatch]?:
    | false
    | {
        readonly contact: ContactManifold;
        readonly graphKey?: string;
        readonly sources: readonly ContactManifold[];
        readonly recycled?: readonly CachedImpulse[];
        readonly features?: readonly (string | undefined)[];
        readonly vertexFrames: readonly ('localA' | 'localB' | undefined)[];
        readonly restOffset: number;
        readonly interleave: boolean;
        readonly moving?: true;
      };
  /** Additional world surface velocity of A relative to B, in m/s. Only the
   * tangent component contributes, alongside collider-local conveyor speeds. */
  readonly relativeSurfaceVelocity?: readonly number[];
};
```

## See Also

[`JointResponse`](JointResponse.md) · [`SolvedContact`](SolvedContact.md) · [`StepHooks`](StepHooks.md) · [`StepProfile`](StepProfile.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/solver.ts#L506`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/dynamics/solver.ts#L506)

<!-- END GENERATED -->
