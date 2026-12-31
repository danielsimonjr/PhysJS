[PhysJS Reference](../../index.md) / [World](index.md) / setSurfaceVelocity

# setSurfaceVelocity

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:1022`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L1022)

**Usage**

```ts
setSurfaceVelocity(world, handle, velocity)
```

`setSurfaceVelocity(world, handle, velocity)` writes a collider's conveyor-belt surface velocity, in metres per second, expressed in the collider's own local coordinate frame, so its contact friction rows prescribe tangential belt motion while the collider's geometry, mass and contacts stay in place; a zero vector stops the belt.

## Import

```ts
import { setSurfaceVelocity } from '@danielsimonjr/physjs';
```

## Details

- The vector is stored on the collider record in the collider's LOCAL frame and rotated to world coordinates at every solved contact (`directionToWorld(colliderPose(world, c), c.surfaceVelocity)`, functions/src/dynamics/solver.ts:629), so a belt collider with rotation `[Math.PI / 2]` that stores `[0, -2]` still drives bodies 2 m/s along world +X (functions/tests/materials.test.ts:41). In a 2-D world the input is `[x, y]` and the stored record is the padded triple `[x, y, 0]`; in 3-D the input has 3 components. [`getCollider`](getCollider.md) reads the stored triple back.
- At each contact of colliders A and B the prescribed belt motion is `surfaceVelocity(A) - surfaceVelocity(B)`, each side rotated to its own world pose, and the contact creates no belt row when neither collider carries a velocity (functions/src/dynamics/solver.ts:623-631). The friction rows drive both bodies toward zero relative slip at the belt speed, so only the components tangent to the contact plane act and both colliders' velocities subtract: a collider carrying its own surface velocity, resting on a moving belt, is dragged at the difference.
- The Coulomb bound still applies: the tangential impulse cannot exceed the pair friction times the normal impulse. At gravity 10 m/s^2 and a 0.1 s step the normal impulse per unit mass is 1, so the pickup cap per step is the pair friction in m/s: belt speed 2 m/s under friction geometricMean(1, 0.25) = 0.5 picks up 0.5 m/s (functions/tests/materials.test.ts:59), strong friction reaches the full belt speed, and a zero vector prescribes zero belt motion, so the belt stops.
- The same record field drives multibody contacts (functions/src/multibody/contact.ts:400), soft-cluster contacts (functions/src/continuum/soft-contact.ts:172), track shoes (functions/src/tracks.ts:364), ray-cast vehicle road contact (functions/src/vehicle.ts:832) and shell tires (functions/src/shell-tire.ts:408).
- [`addCollider`](addCollider.md) takes a creator-side `surfaceVelocity` field routed through the same validation and storage (functions/src/world/colliders.ts:348-350), and a `setColliderShapes` edit whose descriptor omits the field retains the previous velocity. Voxel grids accept a per-grid `surfaceVelocity` at creation (functions/src/world/voxels.ts:94-99), but a packed grid collider cannot be edited by this call: it throws `RangeError: edit the parent voxel grid instead of its packed collider` (functions/src/world/colliders.ts:751).
- The write replaces only the record's `surfaceVelocity` field, wakes the collider's body and the partner bodies of its touching pairs (functions/src/world/colliders.ts:756-769, 797-806, `replace`), and leaves the AABB, mass and contacts untouched. The input is validated and copied into a new array, so mutating the caller's array afterwards changes nothing (functions/src/world/validate.ts:33, functions/tests/materials.test.ts:56).
- Validation runs through `readWorldVector(world, 'surfaceVelocity', velocity)` (functions/src/world/planar.ts:94): 2 components in a 2-D world, 3 in a 3-D world, every entry finite; plain arrays and typed arrays (`Float64Array` and other `ArrayBufferView`s except `DataView`) are accepted. A wrong type or length throws `TypeError: surfaceVelocity must be an array of 2 numbers; got ...` (3 in a 3-D world), and a non-finite entry throws `RangeError: surfaceVelocity[k] must be a finite number; got ...`. The vector is validated before the handle lookup, so with an invalid vector and a removed collider the vector error wins; with a valid vector a removed collider reports `RangeError: collider handle <n> is not live in this world`. A failed call writes nothing (functions/tests/materials.test.ts:69-70).

### TypeScript signatures

```ts
function setSurfaceVelocity(world: World, handle: ColliderHandle, velocity: NumericInput): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, checksum, colliderAabb, createWorld, getCollider, getLinearVelocity, isSleeping, removeCollider, setAxisLocks, setMaterialRules, setSurfaceVelocity, sleepBody, step } from '@danielsimonjr/physjs';
```

### Basic Examples

A runtime belt: setSurfaceVelocity on the floor collider drives the resting ball, and getCollider reads the stored local vector back.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const body = addBody(world, { type: 'dynamic', position: [0, 0.5] });
setAxisLocks(world, body, { rotation: true });
addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1, friction: 1 });
const floor = addBody(world, { type: 'static', position: [0, -1] });
const belt = addCollider(world, floor, { shape: { type: 'rectangle', halfExtents: [1, 5] }, rotation: [Math.PI / 2], density: 1, friction: 0.25 });
setSurfaceVelocity(world, belt, [0, -2]);
step(world, 0.1);
console.log(getLinearVelocity(world, body)[0].toFixed(6));
console.log(JSON.stringify(getCollider(world, belt).surfaceVelocity));
```
**Out[1]=**
```text
0.500000
[0,-2,0]
```

Retargeting a 3-D conveyor at runtime: strong friction carries the ball to the full belt speed each step, in either direction.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const floor = addBody(world, { type: 'static', position: [0, -1, 0] });
const belt = addCollider(world, floor, { shape: { type: 'box', halfExtents: [10, 1, 10] }, density: 1, friction: 10 });
const body = addBody(world, { type: 'dynamic', position: [0, 0.5, 0] });
addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 1, friction: 10 });
setAxisLocks(world, body, { rotation: true });
setSurfaceVelocity(world, belt, [1, 0, 0]);
step(world, 0.1);
console.log(getLinearVelocity(world, body)[0].toFixed(6));
setSurfaceVelocity(world, belt, [-2, 0, 0]);
step(world, 0.1);
console.log(getLinearVelocity(world, body)[0].toFixed(6));
```
**Out[2]=**
```text
1.000000
-2.000000
```

### Scope

The numbers are collider-local: the same stored local vector [0, -2] drives world +2 m/s on a belt rotated by PI / 2 and world -2 m/s on one rotated by -PI / 2; the pair friction geometricMean(1, 0.25) = 0.5 caps both pickups.

**In[3]:=**
```ts
const drive = (rotation) => {
  const world = createWorld({ dims: 2, gravity: [0, -10] });
  const body = addBody(world, { type: 'dynamic', position: [0, 0.5] });
  setAxisLocks(world, body, { rotation: true });
  addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1, friction: 1 });
  const floor = addBody(world, { type: 'static', position: [0, -1] });
  const belt = addCollider(world, floor, { shape: { type: 'rectangle', halfExtents: [1, 5] }, rotation: [rotation], density: 1, friction: 0.25 });
  setSurfaceVelocity(world, belt, [0, -2]);
  step(world, 0.1);
  return getLinearVelocity(world, body)[0].toFixed(6);
};
console.log(drive(Math.PI / 2) + ' ' + drive(-Math.PI / 2));
```
**Out[3]=**
```text
0.500000 -0.500000
```

Mutating the caller's array after the call changes nothing, and a zero vector stops the belt: friction 10 carries the ball to the full 2 m/s speed, then brings it back to rest (anything under 1e-9 prints as zero).

**In[4]:=**
```ts
const clean = (v) => (Math.abs(v) < 1e-9 ? 0 : v);
const world = createWorld({ dims: 2, gravity: [0, -10] });
const body = addBody(world, { type: 'dynamic', position: [0, 0.5] });
setAxisLocks(world, body, { rotation: true });
addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1, friction: 10 });
const floor = addBody(world, { type: 'static', position: [0, -1] });
const belt = addCollider(world, floor, { shape: { type: 'rectangle', halfExtents: [1, 5] }, rotation: [Math.PI / 2], density: 1, friction: 10 });
const input = [0, -2];
setSurfaceVelocity(world, belt, input);
input[1] = 5;
step(world, 0.1);
console.log(clean(getLinearVelocity(world, body)[0]).toFixed(6));
setSurfaceVelocity(world, belt, [0, 0]);
step(world, 0.1);
console.log(clean(getLinearVelocity(world, body)[0]).toFixed(6));
```
**Out[4]=**
```text
2.000000
0.000000
```

### Properties and Relations

The friction rule from setMaterialRules gates the same belt speed: the catalog geometricMean(1, 0.25) = 0.5 caps the pickup at 0.5 m/s, the 'min' rule at 0.25 m/s.

**In[5]:=**
```ts
const run = (rule) => {
  const world = createWorld({ dims: 2, gravity: [0, -10] });
  const body = addBody(world, { type: 'dynamic', position: [0, 0.5] });
  setAxisLocks(world, body, { rotation: true });
  addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1, friction: 1 });
  const floor = addBody(world, { type: 'static', position: [0, -1] });
  const belt = addCollider(world, floor, { shape: { type: 'rectangle', halfExtents: [1, 5] }, rotation: [Math.PI / 2], density: 1, friction: 0.25 });
  setSurfaceVelocity(world, belt, [0, -2]);
  if (rule) setMaterialRules(world, belt, { friction: rule });
  step(world, 0.1);
  return getLinearVelocity(world, body)[0].toFixed(6);
};
console.log(run());
console.log(run('min'));
```
**Out[5]=**
```text
0.500000
0.250000
```

Two moving colliders subtract: a ball collider with its own surface velocity [0.5, 0, 0] resting on a floor belt [1, 0, 0] is carried at the difference 0.5 m/s.

**In[6]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const floor = addBody(world, { type: 'static', position: [0, -1, 0] });
const ground = addCollider(world, floor, { shape: { type: 'box', halfExtents: [10, 1, 10] }, density: 1, friction: 10 });
const body = addBody(world, { type: 'dynamic', position: [0, 0.5, 0] });
const part = addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 1, friction: 10 });
setAxisLocks(world, body, { rotation: true });
setSurfaceVelocity(world, ground, [1, 0, 0]);
setSurfaceVelocity(world, part, [0.5, 0, 0]);
step(world, 0.1);
console.log(getLinearVelocity(world, body)[0].toFixed(6));
```
**Out[6]=**
```text
0.500000
```

The write wakes the sleeping contact partner so the next step sees the belt, while the collider's geometry stays in place.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const slab = addCollider(world, addBody(world, { type: 'static', position: [0, -0.25] }), { shape: { type: 'rectangle', halfExtents: [1, 0.25] }, density: 1 });
const body = addBody(world, { type: 'dynamic', position: [0, 0.25] });
const ball = addCollider(world, body, { shape: { type: 'circle', radius: 0.25 }, density: 1 });
step(world, 0.01);
const bounds = JSON.stringify(colliderAabb(world, getCollider(world, slab)));
sleepBody(world, body);
console.log(isSleeping(world, body));
setSurfaceVelocity(world, slab, [1, 0]);
console.log(isSleeping(world, body));
console.log(JSON.stringify(colliderAabb(world, getCollider(world, slab))) === bounds);
```
**Out[7]=**
```text
true
false
true
```

### Possible Issues

Every invalid vector or dead handle throws before anything is written, the failed calls leave the checksum intact, and a typed array is accepted.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const body = addBody(world, { type: 'dynamic', position: [0, 0.5] });
const ball = addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const fail = (fn) => {
  try {
    fn();
    return 'no throw';
  } catch (e) {
    return e.constructor.name + ': ' + e.message;
  }
};
const before = checksum(world);
console.log(fail(() => setSurfaceVelocity(world, 99, [1, 0])));
console.log(fail(() => setSurfaceVelocity(world, ball, [1, 2, 3])));
console.log(fail(() => setSurfaceVelocity(world, ball, [1, NaN])));
console.log(fail(() => setSurfaceVelocity(world, 99, [1, NaN])));
console.log('checksum intact: ' + (checksum(world) === before));
setSurfaceVelocity(world, ball, new Float64Array([1, 0]));
console.log(JSON.stringify(getCollider(world, ball).surfaceVelocity));
```
**Out[8]=**
```text
RangeError: collider handle 99 is not live in this world
TypeError: surfaceVelocity must be an array of 2 numbers; got [1,2,3]
RangeError: surfaceVelocity[1] must be a finite number; got NaN
RangeError: surfaceVelocity[1] must be a finite number; got NaN
checksum intact: true
[1,0,0]
```

## See Also

Set the field at creation with [`addCollider`](addCollider.md), read it back with [`getCollider`](getCollider.md), gate the tangential cap with [`setMaterialRules`](setMaterialRules.md), and simulate with [`step`](step.md).

[`addCollider`](addCollider.md) · [`getCollider`](getCollider.md) · [`setMaterialRules`](setMaterialRules.md) · [`removeCollider`](removeCollider.md) · [`step`](step.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L1022`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L1022)

<!-- END GENERATED -->
