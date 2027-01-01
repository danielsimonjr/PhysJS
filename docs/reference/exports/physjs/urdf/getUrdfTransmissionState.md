[PhysJS Reference](../../index.md) / [URDF](index.md) / getUrdfTransmissionState

# getUrdfTransmissionState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/urdf-coupled.ts:149`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/urdf-coupled.ts#L149)

**Usage**

```ts
getUrdfTransmissionState(robot, name, jointEfforts?)
```

`getUrdfTransmissionState(robot, name, jointEfforts?)` reads the live joint pair (`joints: [j1, j2]`) and mapped actuator pair (`actuators: [a1, a2]`) for a named coupled URDF transmission.

## Import

```ts
import { getUrdfTransmissionState } from '@danielsimonjr/physjs';
```

## Details

- Reads each bound joint's `{ position, speed }` via `getJointCoordinate`. When `jointEfforts` is omitted, each joint's `effort` is the dot product of `getJointReaction(world, handle, "motor")` (`torque` for `hinge`, `force` for `prismatic`) with the world joint axis `directionToWorld(bodyPose(world, joint.bodyA), joint.localAxisA)`.
- Passing `jointEfforts: [e1, e2]` overrides the motor-reaction efforts (for example, to transform externally applied or back-driven loads through the gearbox).
- Computes `actuators` via `coupledTransmissionToActuators(tx, joints)` under the default `"physical"` (power-preserving) convention.
- Throws `RangeError` if `name` is not in `robot.coupledTransmissions`, if either bound joint is missing or non-scalar, or if `jointEfforts` contains non-finite values; throws `TypeError` if `jointEfforts` is not a 2-element numeric sequence.

### TypeScript signatures

```ts
function getUrdfTransmissionState(robot: UrdfRobot, name: string, jointEfforts?: Pair): { joints: readonly [TransmissionState, TransmissionState]; actuators: Pair<TransmissionState>; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { commandUrdfTransmission, getUrdfTransmissionState, importUrdf, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Read live joint and actuator speeds after stepping a velocity-controlled differential transmission.

**In[1]:=**
```ts
const el = (nodeName, attrs = {}, ...childNodes) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const txt = (nodeName, textContent) => ({ ...el(nodeName), textContent });
const makeDiffRobot = () => {
  const link = (name) => el('link', { name },
    el('inertial', {}, el('mass', { value: '1' }), el('inertia', { ixx: '0.5', ixy: '0', ixz: '0', iyy: '0.5', iyz: '0', izz: '0.5' }))
  );
  const jnt = (name, child) => el('joint', { name, type: 'revolute' },
    el('parent', { link: 'base' }), el('child', { link: child }),
    el('axis', { xyz: '0 0 1' }), el('limit', { lower: '-3', upper: '3', effort: '40', velocity: '10' })
  );
  return importUrdf({
    documentElement: el('robot', { name: 'wrist-bot' },
      el('link', { name: 'base' }), link('l1'), link('l2'),
      jnt('j1', 'l1'), jnt('j2', 'l2'),
      el('transmission', { name: 'wrist' },
        txt('type', 'transmission_interface/DifferentialTransmission'),
        el('joint', { name: 'j1' }, txt('role', 'joint1'), txt('mechanicalReduction', '1')),
        el('joint', { name: 'j2' }, txt('role', 'joint2'), txt('mechanicalReduction', '1')),
        el('actuator', { name: 'a1' }, txt('role', 'actuator1'), txt('mechanicalReduction', '2')),
        el('actuator', { name: 'a2' }, txt('role', 'actuator2'), txt('mechanicalReduction', '2'))
      )
    )
  }, { gravity: [0, 0, 0] });
};
const robot = makeDiffRobot();
commandUrdfTransmission(robot, 'wrist', { mode: 'speed', target: [6, 2] });
step(robot.world, 0.1);
const state = getUrdfTransmissionState(robot, 'wrist');
assert.ok(Math.abs(state.joints[0].speed - 2) < 1e-6);
assert.ok(Math.abs(state.joints[1].speed - 1) < 1e-6);
assert.ok(Math.abs(state.actuators[0].speed - 6) < 1e-6);
assert.ok(Math.abs(state.actuators[1].speed - 2) < 1e-6);
console.log(
  state.joints.map((j) => Number(j.speed.toFixed(2))).join(','),
  state.actuators.map((a) => Number(a.speed.toFixed(2))).join(',')
);
```
**Out[1]=**
```text
2,1 6,2
```

### Scope

Supply explicit `jointEfforts` to transform external or back-driven joint loads into actuator space.

**In[2]:=**
```ts
const el = (nodeName, attrs = {}, ...childNodes) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const txt = (nodeName, textContent) => ({ ...el(nodeName), textContent });
const makeDiffRobot = () => {
  const link = (name) => el('link', { name },
    el('inertial', {}, el('mass', { value: '1' }), el('inertia', { ixx: '0.5', ixy: '0', ixz: '0', iyy: '0.5', iyz: '0', izz: '0.5' }))
  );
  const jnt = (name, child) => el('joint', { name, type: 'revolute' },
    el('parent', { link: 'base' }), el('child', { link: child }),
    el('axis', { xyz: '0 0 1' }), el('limit', { lower: '-3', upper: '3', effort: '40', velocity: '10' })
  );
  return importUrdf({
    documentElement: el('robot', { name: 'wrist-bot' },
      el('link', { name: 'base' }), link('l1'), link('l2'),
      jnt('j1', 'l1'), jnt('j2', 'l2'),
      el('transmission', { name: 'wrist' },
        txt('type', 'transmission_interface/DifferentialTransmission'),
        el('joint', { name: 'j1' }, txt('role', 'joint1'), txt('mechanicalReduction', '1')),
        el('joint', { name: 'j2' }, txt('role', 'joint2'), txt('mechanicalReduction', '1')),
        el('actuator', { name: 'a1' }, txt('role', 'actuator1'), txt('mechanicalReduction', '2')),
        el('actuator', { name: 'a2' }, txt('role', 'actuator2'), txt('mechanicalReduction', '2'))
      )
    )
  }, { gravity: [0, 0, 0] });
};
const robot = makeDiffRobot();
const state = getUrdfTransmissionState(robot, 'wrist', [16, 4]);
assert.deepEqual([state.joints[0].effort, state.joints[1].effort], [16, 4]);
assert.deepEqual([state.actuators[0].effort, state.actuators[1].effort], [5, 3]);
console.log(JSON.stringify(state.actuators.map((a) => a.effort)));
```
**Out[2]=**
```text
[5,3]
```

### Properties and Relations

Joint and actuator mechanical powers match because `actuators` is mapped with the `"physical"` convention.

**In[3]:=**
```ts
const el = (nodeName, attrs = {}, ...childNodes) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const txt = (nodeName, textContent) => ({ ...el(nodeName), textContent });
const makeDiffRobot = () => {
  const link = (name) => el('link', { name },
    el('inertial', {}, el('mass', { value: '1' }), el('inertia', { ixx: '0.5', ixy: '0', ixz: '0', iyy: '0.5', iyz: '0', izz: '0.5' }))
  );
  const jnt = (name, child) => el('joint', { name, type: 'revolute' },
    el('parent', { link: 'base' }), el('child', { link: child }),
    el('axis', { xyz: '0 0 1' }), el('limit', { lower: '-3', upper: '3', effort: '40', velocity: '10' })
  );
  return importUrdf({
    documentElement: el('robot', { name: 'wrist-bot' },
      el('link', { name: 'base' }), link('l1'), link('l2'),
      jnt('j1', 'l1'), jnt('j2', 'l2'),
      el('transmission', { name: 'wrist' },
        txt('type', 'transmission_interface/DifferentialTransmission'),
        el('joint', { name: 'j1' }, txt('role', 'joint1'), txt('mechanicalReduction', '1')),
        el('joint', { name: 'j2' }, txt('role', 'joint2'), txt('mechanicalReduction', '1')),
        el('actuator', { name: 'a1' }, txt('role', 'actuator1'), txt('mechanicalReduction', '2')),
        el('actuator', { name: 'a2' }, txt('role', 'actuator2'), txt('mechanicalReduction', '2'))
      )
    )
  }, { gravity: [0, 0, 0] });
};
const robot = makeDiffRobot();
commandUrdfTransmission(robot, 'wrist', { mode: 'speed', target: [8, 4] });
step(robot.world, 0.1);
const state = getUrdfTransmissionState(robot, 'wrist', [12, 4]);
const pJoint = state.joints[0].speed * state.joints[0].effort + state.joints[1].speed * state.joints[1].effort;
const pAct = state.actuators[0].speed * state.actuators[0].effort + state.actuators[1].speed * state.actuators[1].effort;
assert.ok(Math.abs(pJoint - pAct) < 1e-9);
assert.ok(Math.abs(pJoint - 40) < 1e-4);
console.log(Number(pJoint.toFixed(2)), Number(pAct.toFixed(2)));
```
**Out[3]=**
```text
40 40
```

### Possible Issues

An unknown transmission name throws `RangeError`, and a malformed `jointEfforts` tuple throws `TypeError`.

**In[4]:=**
```ts
const el = (nodeName, attrs = {}, ...childNodes) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const txt = (nodeName, textContent) => ({ ...el(nodeName), textContent });
const makeDiffRobot = () => {
  const link = (name) => el('link', { name },
    el('inertial', {}, el('mass', { value: '1' }), el('inertia', { ixx: '0.5', ixy: '0', ixz: '0', iyy: '0.5', iyz: '0', izz: '0.5' }))
  );
  const jnt = (name, child) => el('joint', { name, type: 'revolute' },
    el('parent', { link: 'base' }), el('child', { link: child }),
    el('axis', { xyz: '0 0 1' }), el('limit', { lower: '-3', upper: '3', effort: '40', velocity: '10' })
  );
  return importUrdf({
    documentElement: el('robot', { name: 'wrist-bot' },
      el('link', { name: 'base' }), link('l1'), link('l2'),
      jnt('j1', 'l1'), jnt('j2', 'l2'),
      el('transmission', { name: 'wrist' },
        txt('type', 'transmission_interface/DifferentialTransmission'),
        el('joint', { name: 'j1' }, txt('role', 'joint1'), txt('mechanicalReduction', '1')),
        el('joint', { name: 'j2' }, txt('role', 'joint2'), txt('mechanicalReduction', '1')),
        el('actuator', { name: 'a1' }, txt('role', 'actuator1'), txt('mechanicalReduction', '2')),
        el('actuator', { name: 'a2' }, txt('role', 'actuator2'), txt('mechanicalReduction', '2'))
      )
    )
  }, { gravity: [0, 0, 0] });
};
const robot = makeDiffRobot();
const errs = [];
for (const fn of [
  () => getUrdfTransmissionState(robot, 'unknown'),
  () => getUrdfTransmissionState(robot, 'wrist', [1])
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'TypeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","TypeError"]
```

## See Also

See [`commandUrdfTransmission`](commandUrdfTransmission.md) to drive coupled transmissions, [`getUrdfActuatorCoordinate`](getUrdfActuatorCoordinate.md) to read one actuator, and [`coupledTransmissionToActuators`](coupledTransmissionToActuators.md) for the pure transform.

[`commandUrdfTransmission`](commandUrdfTransmission.md) · [`getUrdfActuatorCoordinate`](getUrdfActuatorCoordinate.md) · [`coupledTransmissionToActuators`](coupledTransmissionToActuators.md) · [`getJointReaction`](../joints/getJointReaction.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-coupled.ts#L149`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/urdf-coupled.ts#L149)

<!-- END GENERATED -->
