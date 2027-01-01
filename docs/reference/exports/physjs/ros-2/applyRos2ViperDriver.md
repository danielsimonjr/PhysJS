[PhysJS Reference](../../index.md) / [ROS 2](index.md) / applyRos2ViperDriver

# applyRos2ViperDriver

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/rover-drive.ts:119`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/ros2/rover-drive.ts#L119)

**Usage**

```ts
applyRos2ViperDriver(robot, joints, state, dt)
```

`applyRos2ViperDriver(robot, joints, state, dt)` computes Viper DC-motor wheel torques from the current URDF hinge speeds via `ros2ViperTorques` and atomically stages effort commands on all 4 wheel hinges and position commands (over `dt` seconds) on all 4 steering and 4 lift hinges of `robot`.

## Import

```ts
import { applyRos2ViperDriver } from '@danielsimonjr/physjs';
```

## Details

- `joints` is a `Ros2ViperJoints` mapping with exact lengths `wheels.length === 4`, `steering.length === 4`, and `lifts.length === 4` (12 distinct URDF `'hinge'` joints); any count mismatch throws `RangeError('invalid Viper joint count')`, non-hinge or missing joints throw `RangeError('expected URDF rover hinge')`, and duplicate joint names throw `RangeError('duplicate rover joint')`.
- Reads current angular speeds (rad/s) of all 4 `joints.wheels` via `getJointCoordinate`, evaluates `ros2ViperTorques(state, wheelSpeeds)`, and stages `{ mode: 'effort', target: torques[i] }` (N m) on `joints.wheels[i]`, `{ mode: 'position', target: state.steering[i], dt }` (rad) on `joints.steering[i]`, and `{ mode: 'position', target: state.lifting, dt }` (rad) on `joints.lifts[i]`.
- Because wheel efforts accumulate for one step and position targets depend on `dt`, call `applyRos2ViperDriver` once immediately before each `step(robot.world, dt)`.
- URDF joint `<limit effort="..." velocity="..."/>` ratings can cap the requested wheel efforts and steering/lift speeds inside `prepareUrdfMotor`, and the entire 12-joint batch commits atomically only after every joint passes validation. Steering and lift joints need a finite effort cap, and an invalid `dt` throws `RangeError('invalid motor dt')`.

### TypeScript signatures

```ts
function applyRos2ViperDriver(robot: UrdfRobot, joints: Ros2ViperJoints, state: Ros2ViperState, dt: number): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { applyRos2ViperDriver, getJointCoordinate, importUrdf, ros2ViperControl, ros2ViperState, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Import a 12-hinge Viper URDF tree, apply a `Ros2ViperState` before stepping, and observe wheel spin-up plus steering and lift motion.

**In[1]:=**
```ts
const el = (nodeName, attrs = {}, childNodes = []) => ({
  nodeName, nodeType: 1, childNodes,
  getAttribute: (k) => (k in attrs ? String(attrs[k]) : null),
});
const w = ['w0', 'w1', 'w2', 'w3'];
const s = ['s0', 's1', 's2', 's3'];
const l = ['l0', 'l1', 'l2', 'l3'];
const children = [
  el('link', { name: 'base' }, [el('inertial', {}, [el('mass', { value: 100 }), el('inertia', { ixx: 10, iyy: 10, izz: 10, ixy: 0, ixz: 0, iyz: 0 })])]),
  ...[...w, ...s, ...l].flatMap((n) => [
    el('link', { name: 'k_' + n }, [el('inertial', {}, [el('mass', { value: 1 }), el('inertia', { ixx: 0.2, iyy: 0.2, izz: 0.2, ixy: 0, ixz: 0, iyz: 0 })])]),
    el('joint', { name: n, type: 'continuous' }, [el('parent', { link: 'base' }), el('child', { link: 'k_' + n }), el('axis', { xyz: '0 1 0' }), el('limit', { effort: 500, velocity: 20 })]),
  ]),
];
const robot = importUrdf({ documentElement: el('robot', { name: 'viper' }, children) }, { fixedBase: true, gravity: [0, 0, 0] });
const joints = { wheels: w, steering: s, lifts: l };
const state = ros2ViperState(undefined, ros2ViperControl(0, {
  steering: [{ wheelId: 4, angle: 0.2 }],
  lifting: 0.1,
  stallTorque: { wheelId: 0, torque: 40 },
  noLoadSpeed: { wheelId: 0, speed: 5 },
}).data);
const dt = 0.05;
applyRos2ViperDriver(robot, joints, state, dt);
step(robot.world, dt);
const w0Speed = getJointCoordinate(robot.world, robot.joints.get('w0')).speed;
const s0Pos = getJointCoordinate(robot.world, robot.joints.get('s0')).position;
const l0Pos = getJointCoordinate(robot.world, robot.joints.get('l0')).position;
assert.ok(w0Speed > 0);
assert.ok(Math.abs(s0Pos - 0.2) < 1e-2);
assert.ok(Math.abs(l0Pos - 0.1) < 1e-2);
console.log(w0Speed > 0, Number(s0Pos.toFixed(3)), Number(l0Pos.toFixed(3)));
```
**Out[1]=**
```text
true 0.2 0.1
```

### Scope

Calling `applyRos2ViperDriver` on every step accelerates a wheel up toward its `noLoadSpeed`, where the DC-motor torque drops to zero.

**In[2]:=**
```ts
const el = (nodeName, attrs = {}, childNodes = []) => ({
  nodeName, nodeType: 1, childNodes,
  getAttribute: (k) => (k in attrs ? String(attrs[k]) : null),
});
const w = ['w0', 'w1', 'w2', 'w3'];
const s = ['s0', 's1', 's2', 's3'];
const l = ['l0', 'l1', 'l2', 'l3'];
const children = [
  el('link', { name: 'base' }, [el('inertial', {}, [el('mass', { value: 100 }), el('inertia', { ixx: 10, iyy: 10, izz: 10, ixy: 0, ixz: 0, iyz: 0 })])]),
  ...[...w, ...s, ...l].flatMap((n) => [
    el('link', { name: 'k_' + n }, [el('inertial', {}, [el('mass', { value: 1 }), el('inertia', { ixx: 0.2, iyy: 0.2, izz: 0.2, ixy: 0, ixz: 0, iyz: 0 })])]),
    el('joint', { name: n, type: 'continuous' }, [el('parent', { link: 'base' }), el('child', { link: 'k_' + n }), el('axis', { xyz: '0 1 0' }), el('limit', { effort: 500, velocity: 20 })]),
  ]),
];
const robot = importUrdf({ documentElement: el('robot', { name: 'viper' }, children) }, { fixedBase: true, gravity: [0, 0, 0] });
const joints = { wheels: w, steering: s, lifts: l };
const state = { steering: [0, 0, 0, 0], lifting: 0, stallTorque: [20, 20, 20, 20], noLoadSpeed: [3, 3, 3, 3] };
for (let i = 0; i < 40; i++) {
  applyRos2ViperDriver(robot, joints, state, 0.01);
  step(robot.world, 0.01);
}
const speed = getJointCoordinate(robot.world, robot.joints.get('w0')).speed;
assert.ok(speed > 2.5 && speed <= 3.1);
console.log(speed > 2.5 && speed <= 3.1);
```
**Out[2]=**
```text
true
```

### Properties and Relations

Zero `stallTorque` applies zero wheel effort while steering and lift position drives still track their targets.

**In[3]:=**
```ts
const el = (nodeName, attrs = {}, childNodes = []) => ({
  nodeName, nodeType: 1, childNodes,
  getAttribute: (k) => (k in attrs ? String(attrs[k]) : null),
});
const w = ['w0', 'w1', 'w2', 'w3'];
const s = ['s0', 's1', 's2', 's3'];
const l = ['l0', 'l1', 'l2', 'l3'];
const children = [
  el('link', { name: 'base' }, [el('inertial', {}, [el('mass', { value: 100 }), el('inertia', { ixx: 10, iyy: 10, izz: 10, ixy: 0, ixz: 0, iyz: 0 })])]),
  ...[...w, ...s, ...l].flatMap((n) => [
    el('link', { name: 'k_' + n }, [el('inertial', {}, [el('mass', { value: 1 }), el('inertia', { ixx: 0.2, iyy: 0.2, izz: 0.2, ixy: 0, ixz: 0, iyz: 0 })])]),
    el('joint', { name: n, type: 'continuous' }, [el('parent', { link: 'base' }), el('child', { link: 'k_' + n }), el('axis', { xyz: '0 1 0' }), el('limit', { effort: 500, velocity: 20 })]),
  ]),
];
const robot = importUrdf({ documentElement: el('robot', { name: 'viper' }, children) }, { fixedBase: true, gravity: [0, 0, 0] });
const joints = { wheels: w, steering: s, lifts: l };
const state = { steering: [0.15, -0.15, 0, 0], lifting: -0.05, stallTorque: [0, 0, 0, 0], noLoadSpeed: [3, 3, 3, 3] };
applyRos2ViperDriver(robot, joints, state, 0.05);
step(robot.world, 0.05);
const w0 = getJointCoordinate(robot.world, robot.joints.get('w0')).speed;
const s0 = getJointCoordinate(robot.world, robot.joints.get('s0')).position;
assert.equal(w0, 0);
assert.ok(Math.abs(s0 - 0.15) < 1e-2);
assert.ok(Math.abs(getJointCoordinate(robot.world, robot.joints.get('l0')).position - -0.05) < 1e-2);
console.log(w0, Number(s0.toFixed(3)));
```
**Out[3]=**
```text
0 0.15
```

### Possible Issues

Passing fewer than 4 wheel joint names throws a `RangeError`.

**In[4]:=**
```ts
const el = (nodeName, attrs = {}, childNodes = []) => ({
  nodeName, nodeType: 1, childNodes,
  getAttribute: (k) => (k in attrs ? String(attrs[k]) : null),
});
const robot = importUrdf({
  documentElement: el('robot', { name: 'v' }, [
    el('link', { name: 'base' }, [el('inertial', {}, [el('mass', { value: 1 }), el('inertia', { ixx: 1, iyy: 1, izz: 1, ixy: 0, ixz: 0, iyz: 0 })])]),
  ]),
}, { fixedBase: true, gravity: [0, 0, 0] });
let threw = false;
try {
  applyRos2ViperDriver(robot, { wheels: ['w0'], steering: ['s0', 's1', 's2', 's3'], lifts: ['l0', 'l1', 'l2', 'l3'] }, ros2ViperState(), 0.05);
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

See [`ros2ViperState`](ros2ViperState.md), [`ros2ViperTorques`](ros2ViperTorques.md), [`applyRos2RassorDriver`](applyRos2RassorDriver.md), and [`importUrdf`](../urdf/importUrdf.md).

[`ros2ViperState`](ros2ViperState.md) · [`ros2ViperTorques`](ros2ViperTorques.md) · [`applyRos2RassorDriver`](applyRos2RassorDriver.md) · [`importUrdf`](../urdf/importUrdf.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/rover-drive.ts#L119`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/ros2/rover-drive.ts#L119)

<!-- END GENERATED -->
