[PhysJS Reference](../../index.md) / [Joints](index.md) / getSphericalAngles

# getSphericalAngles

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:1122`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/joints/joints.ts#L1122)

**Usage**

```ts
getSphericalAngles(world, handle)
```

`getSphericalAngles(world, handle)` decomposes a 3-D `spherical` joint's current relative orientation into `{ coneAngle, twistAngle }` in radians (swing angle away from the reference twist axis and signed twist angle about it).

## Import

```ts
import { getSphericalAngles } from '@danielsimonjr/physjs';
```

## Details

- Requires a live 3-D `spherical` joint (`RangeError("expected a 3D spherical joint")` otherwise).
- Uses swing-twist decomposition (`sphereCoordinates`) on the scalar-first quaternion orientation of `bodyB` relative to `bodyA`, returning non-negative `coneAngle` in `[0, pi]` rad and signed `twistAngle` in `(-pi, pi]` rad (`0` when the swing is `pi` and twist is undefined).

### TypeScript signatures

```ts
function getSphericalAngles(world: World, handle: JointHandle): { coneAngle: number; twistAngle: number; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, createWorld, getSphericalAngles, setRotation } from '@danielsimonjr/physjs';
```

### Basic Examples

At assembly orientation, both `coneAngle` and `twistAngle` are zero.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, { type: 'spherical', bodyA: a, bodyB: b, anchorA: [0, 0, 0], axis: [1, 0, 0] });
const ang = getSphericalAngles(world, j);
assert.equal(ang.coneAngle, 0);
assert.equal(ang.twistAngle, 0);
console.log(ang.coneAngle, ang.twistAngle);
```
**Out[1]=**
```text
0 0
```

### Scope

A pure twist of `pi/2` rad about the `+X` twist axis gives `coneAngle = 0` and `twistAngle = pi/2`.

**In[2]:=**
```ts
const s = Math.SQRT1_2;
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, { type: 'spherical', bodyA: a, bodyB: b, anchorA: [0, 0, 0], axis: [1, 0, 0] });
setRotation(world, b, [s, s, 0, 0]);
const ang = getSphericalAngles(world, j);
assert.ok(Math.abs(ang.coneAngle) < 1e-12);
assert.ok(Math.abs(ang.twistAngle - Math.PI / 2) < 1e-12);
console.log(Number(ang.coneAngle.toFixed(4)), Number(ang.twistAngle.toFixed(4)));
```
**Out[2]=**
```text
0 1.5708
```

### Properties and Relations

A pure swing of `pi/2` rad about `+Z` (orthogonal to `+X` twist axis) gives `coneAngle = pi/2` and `twistAngle = 0`.

**In[3]:=**
```ts
const s = Math.SQRT1_2;
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, { type: 'spherical', bodyA: a, bodyB: b, anchorA: [0, 0, 0], axis: [1, 0, 0] });
setRotation(world, b, [s, 0, 0, s]);
const ang = getSphericalAngles(world, j);
assert.ok(Math.abs(ang.coneAngle - Math.PI / 2) < 1e-12);
assert.ok(Math.abs(ang.twistAngle) < 1e-12);
console.log(Number(ang.coneAngle.toFixed(4)), Number(ang.twistAngle.toFixed(4)));
```
**Out[3]=**
```text
1.5708 0
```

### Possible Issues

Passing a non-spherical joint handle throws `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const h = addJoint(world, { type: 'hinge', bodyA: a, bodyB: b, anchorA: [0, 0, 0], axis: [1, 0, 0] });
let errName = '';
try { getSphericalAngles(world, h); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`setSphericalLimits`](setSphericalLimits.md) and [`setSphericalDrive`](setSphericalDrive.md) for controlling spherical joints.

[`setSphericalLimits`](setSphericalLimits.md) · [`setSphericalDrive`](setSphericalDrive.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L1122`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/joints/joints.ts#L1122)

<!-- END GENERATED -->
