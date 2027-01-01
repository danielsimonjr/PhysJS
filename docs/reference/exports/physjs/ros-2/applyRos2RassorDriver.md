[PhysJS Reference](../../index.md) / [ROS 2](index.md) / applyRos2RassorDriver

# applyRos2RassorDriver

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/rover-drive.ts:102`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/ros2/rover-drive.ts#L102)

**Usage**

```ts
applyRos2RassorDriver(robot, joints, data)
```

`applyRos2RassorDriver(robot, joints, data)` decodes a `chrono_ros_interfaces/msg/RassorDriver` CDR payload `data` and atomically installs `'speed'` motor commands (rad/s) on the addressed wheel, drum, and arm hinge joints of `robot`.

## Import

```ts
import { applyRos2RassorDriver } from '@danielsimonjr/physjs';
```

## Details

- `joints` is a `Ros2RassorJoints` mapping with exact lengths `wheels.length === 4` (left front, right front, left rear, right rear), `drums.length === 2` (front, rear), and `arms.length === 2` (front, rear); any other length throws `RangeError('invalid Rassor joint count')`.
- Decodes `data` via `readRos2RassorDriver(data)` and prepares `{ mode: 'speed', target: entry.speed }` (rad/s) only for the joint IDs listed in `wheels`, `drums`, and `arms`; unaddressed joints retain their previous motor targets.
- Validates that every addressed joint exists in `robot.joints` as a `'hinge'` joint (`RangeError('expected URDF rover hinge')`) and is addressed at most once in the command (`RangeError('duplicate rover joint')`) before committing atomically (so a failing command leaves all joint motors unchanged).
- The URDF `<limit velocity="..."/>` rating clamps each speed target, and `<limit effort="..."/>` caps the motor torque (joints in `robot.chronoMotors` ignore both ratings). A joint with no finite effort cap throws `RangeError('URDF motor requires an explicit maxEffort or active effort rating')`.

### TypeScript signatures

```ts
function applyRos2RassorDriver(robot: UrdfRobot, joints: Ros2RassorJoints, data: Uint8Array): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { applyRos2RassorDriver, getJointCoordinate, importUrdf, ros2RassorDriver, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Import a minimal RASSOR URDF tree, apply a `RassorDriver` CDR command to a wheel and a drum, and step the world.

**In[1]:=**
```ts
const el = (nodeName, attrs = {}, childNodes = []) => ({
  nodeName, nodeType: 1, childNodes,
  getAttribute: (k) => (k in attrs ? String(attrs[k]) : null),
});
const names = ['w0', 'w1', 'w2', 'w3', 'd0', 'd1', 'a0', 'a1'];
const children = [
  el('link', { name: 'base' }, [el('inertial', {}, [el('mass', { value: 20 }), el('inertia', { ixx: 2, iyy: 2, izz: 2, ixy: 0, ixz: 0, iyz: 0 })])]),
  ...names.flatMap((n) => [
    el('link', { name: 'l_' + n }, [el('inertial', {}, [el('mass', { value: 1 }), el('inertia', { ixx: 0.1, iyy: 0.1, izz: 0.1, ixy: 0, ixz: 0, iyz: 0 })])]),
    el('joint', { name: n, type: 'continuous' }, [el('parent', { link: 'base' }), el('child', { link: 'l_' + n }), el('axis', { xyz: '0 1 0' }), el('limit', { effort: 50, velocity: 20 })]),
  ]),
];
const robot = importUrdf({ documentElement: el('robot', { name: 'rassor' }, children) }, { fixedBase: true, gravity: [0, 0, 0] });
const joints = { wheels: ['w0', 'w1', 'w2', 'w3'], drums: ['d0', 'd1'], arms: ['a0', 'a1'] };
const cmd = ros2RassorDriver(0, { wheels: [{ id: 0, speed: 4 }], drums: [{ id: 1, speed: -3 }], arms: [] }).data;
applyRos2RassorDriver(robot, joints, cmd);
for (let i = 0; i < 10; i++) step(robot.world, 1 / 60);
const w0Speed = getJointCoordinate(robot.world, robot.joints.get('w0')).speed;
const d1Speed = getJointCoordinate(robot.world, robot.joints.get('d1')).speed;
assert.ok(Math.abs(w0Speed - 4) < 0.1);
assert.ok(Math.abs(d1Speed - -3) < 0.1);
console.log(Number(w0Speed.toFixed(2)), Number(d1Speed.toFixed(2)));
```
**Out[1]=**
```text
4 -3
```

### Scope

Unaddressed joints keep their existing motor targets when a later `RassorDriver` message updates only another subsystem.

**In[2]:=**
```ts
const el = (nodeName, attrs = {}, childNodes = []) => ({
  nodeName, nodeType: 1, childNodes,
  getAttribute: (k) => (k in attrs ? String(attrs[k]) : null),
});
const names = ['w0', 'w1', 'w2', 'w3', 'd0', 'd1', 'a0', 'a1'];
const children = [
  el('link', { name: 'base' }, [el('inertial', {}, [el('mass', { value: 20 }), el('inertia', { ixx: 2, iyy: 2, izz: 2, ixy: 0, ixz: 0, iyz: 0 })])]),
  ...names.flatMap((n) => [
    el('link', { name: 'l_' + n }, [el('inertial', {}, [el('mass', { value: 1 }), el('inertia', { ixx: 0.1, iyy: 0.1, izz: 0.1, ixy: 0, ixz: 0, iyz: 0 })])]),
    el('joint', { name: n, type: 'continuous' }, [el('parent', { link: 'base' }), el('child', { link: 'l_' + n }), el('axis', { xyz: '0 1 0' }), el('limit', { effort: 50, velocity: 20 })]),
  ]),
];
const robot = importUrdf({ documentElement: el('robot', { name: 'rassor' }, children) }, { fixedBase: true, gravity: [0, 0, 0] });
const joints = { wheels: ['w0', 'w1', 'w2', 'w3'], drums: ['d0', 'd1'], arms: ['a0', 'a1'] };
applyRos2RassorDriver(robot, joints, ros2RassorDriver(0, { wheels: [{ id: 0, speed: 5 }], drums: [], arms: [] }).data);
applyRos2RassorDriver(robot, joints, ros2RassorDriver(0.1, { wheels: [], drums: [], arms: [{ id: 0, speed: 2 }] }).data);
for (let i = 0; i < 10; i++) step(robot.world, 1 / 60);
const w0 = getJointCoordinate(robot.world, robot.joints.get('w0')).speed;
const a0 = getJointCoordinate(robot.world, robot.joints.get('a0')).speed;
assert.ok(Math.abs(w0 - 5) < 0.1);
assert.ok(Math.abs(a0 - 2) < 0.1);
console.log(Number(w0.toFixed(2)), Number(a0.toFixed(2)));
```
**Out[2]=**
```text
5 2
```

### Properties and Relations

Commands are staged atomically: if a command addresses the same joint twice, it throws a `RangeError` without installing any motor change.

**In[3]:=**
```ts
const el = (nodeName, attrs = {}, childNodes = []) => ({
  nodeName, nodeType: 1, childNodes,
  getAttribute: (k) => (k in attrs ? String(attrs[k]) : null),
});
const names = ['w0', 'w1', 'w2', 'w3', 'd0', 'd1', 'a0', 'a1'];
const children = [
  el('link', { name: 'base' }, [el('inertial', {}, [el('mass', { value: 20 }), el('inertia', { ixx: 2, iyy: 2, izz: 2, ixy: 0, ixz: 0, iyz: 0 })])]),
  ...names.flatMap((n) => [
    el('link', { name: 'l_' + n }, [el('inertial', {}, [el('mass', { value: 1 }), el('inertia', { ixx: 0.1, iyy: 0.1, izz: 0.1, ixy: 0, ixz: 0, iyz: 0 })])]),
    el('joint', { name: n, type: 'continuous' }, [el('parent', { link: 'base' }), el('child', { link: 'l_' + n }), el('axis', { xyz: '0 1 0' }), el('limit', { effort: 50, velocity: 20 })]),
  ]),
];
const robot = importUrdf({ documentElement: el('robot', { name: 'rassor' }, children) }, { fixedBase: true, gravity: [0, 0, 0] });
const joints = { wheels: ['w0', 'w1', 'w2', 'w3'], drums: ['d0', 'd1'], arms: ['a0', 'a1'] };
let dupErr = false;
try {
  applyRos2RassorDriver(robot, joints, ros2RassorDriver(0, {
    wheels: [{ id: 0, speed: 5 }, { id: 0, speed: 2 }],
    drums: [],
    arms: [],
  }).data);
} catch (err) {
  dupErr = err instanceof RangeError;
}
step(robot.world, 1 / 60);
const w0 = getJointCoordinate(robot.world, robot.joints.get('w0')).speed;
assert.equal(dupErr, true);
assert.equal(w0, 0);
console.log(dupErr, w0);
```
**Out[3]=**
```text
true 0
```

### Possible Issues

Passing the wrong number of wheel joint names in `joints` throws a `RangeError`.

**In[4]:=**
```ts
const el = (nodeName, attrs = {}, childNodes = []) => ({
  nodeName, nodeType: 1, childNodes,
  getAttribute: (k) => (k in attrs ? String(attrs[k]) : null),
});
const robot = importUrdf({
  documentElement: el('robot', { name: 'r' }, [
    el('link', { name: 'base' }, [el('inertial', {}, [el('mass', { value: 1 }), el('inertia', { ixx: 1, iyy: 1, izz: 1, ixy: 0, ixz: 0, iyz: 0 })])]),
  ]),
}, { fixedBase: true, gravity: [0, 0, 0] });
let threw = false;
try {
  applyRos2RassorDriver(robot, { wheels: ['w0'], drums: ['d0', 'd1'], arms: ['a0', 'a1'] }, ros2RassorDriver(0, { wheels: [], drums: [], arms: [] }).data);
} catch (err) {
  threw = err instanceof RangeError;
}
assert.equal(threw, true);
console.log(threw);
```
**Out[4]=**
```text
true
```

## See Also

See [`ros2RassorDriver`](ros2RassorDriver.md), [`readRos2RassorDriver`](readRos2RassorDriver.md), [`applyRos2ViperDriver`](applyRos2ViperDriver.md), and [`importUrdf`](../urdf/importUrdf.md).

[`ros2RassorDriver`](ros2RassorDriver.md) · [`readRos2RassorDriver`](readRos2RassorDriver.md) · [`applyRos2ViperDriver`](applyRos2ViperDriver.md) · [`importUrdf`](../urdf/importUrdf.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/rover-drive.ts#L102`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/ros2/rover-drive.ts#L102)

<!-- END GENERATED -->
