[PhysJS Reference](../../index.md) / [Joints](index.md) / JointMimic

# JointMimic

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/joints/mimic.ts:8`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/joints/mimic.ts#L8)

**Usage**

```ts
interface JointMimic
```

Signed affine relation between scalar coordinates. Defaults are k = 1 and b = 0.

## Import

```ts
import type { JointMimic } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface JointMimic
```

## Public Members

<a id="member-joint"></a>
- `readonly joint: string` — *Unverified: no doc comment*
<a id="member-multiplier"></a>
- `readonly multiplier?: number` — *Unverified: no doc comment*
<a id="member-offset"></a>
- `readonly offset?: number` — *Unverified: no doc comment*
<a id="member-backlash"></a>
- `readonly backlash?: number` — Free travel on each side of the nominal relation in follower units.

## See Also

[`addClutch`](addClutch.md) · [`addJoint`](addJoint.md) · [`addPlanetary`](addPlanetary.md) · [`addShaftEngine`](addShaftEngine.md) · [`addShaftGearbox`](addShaftGearbox.md) · [`addTorqueConverter`](addTorqueConverter.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/mimic.ts#L8`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/joints/mimic.ts#L8)

<!-- END GENERATED -->
