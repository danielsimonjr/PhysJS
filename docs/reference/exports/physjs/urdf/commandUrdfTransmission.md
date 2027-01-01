[PhysJS Reference](../../index.md) / [URDF](index.md) / commandUrdfTransmission

# commandUrdfTransmission

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/urdf-coupled.ts:180`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/urdf-coupled.ts#L180)

**Usage**

```ts
commandUrdfTransmission(robot, name, command?)
```

`commandUrdfTransmission(robot, name, command?)` atomically commands both joints of a coupled URDF transmission (`DifferentialTransmission` or `FourBarLinkageTransmission`) in actuator role order `[actuator1, actuator2]`, or releases both drives when `command` is omitted.

## Import

```ts
import { commandUrdfTransmission } from '@danielsimonjr/physjs';
```

## Details

- Returns `[accepted1, accepted2]` in actuator units (actuator speeds for `"speed"` and `"position"` modes, or actuator efforts for `"effort"` mode), or `undefined` when releasing both drives.
- Transforms the requested actuator pair `[target1, target2]` to joint space via `coupledTransmissionToJoints` (`"physical"` convention), stages both joints with `prepareUrdfMotor` and a shared `PendingLoads` buffer, and commits both only if validation succeeds—so invalid commands or disabled bodies leave the world unmodified.
- In `"effort"` mode, computes a single common scale factor `scale <= 1` across both joints' effort caps (`min(maxJointEffort[i], ratings.effort)`) and optional actuator-side `maxEffort[i]`, scaling both joint torques uniformly so clipping preserves the differential or four-bar torque split.
- In `"speed"` and `"position"` modes each joint is clamped separately to its velocity rating, so clipping can change the ratio between the two actuators. `maxJointEffort` sets each joint motor's effort cap, and each joint needs a finite cap (that value or an effort rating).
- Throws `RangeError` if the transmission is unknown, any joint is missing or attached to a disabled body, or numeric targets/caps/`dt` are invalid; throws `TypeError` for non-object commands, pairs that are not 2-element sequences, invalid `mode`, or unknown keys (for example `dt` outside `"position"` or `maxEffort` outside `"effort"`).

### TypeScript signatures

```ts
function commandUrdfTransmission(robot: UrdfRobot, name: string, command?: UrdfTransmissionCommand): Pair | undefined
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { commandUrdfTransmission, getUrdfTransmissionState, importUrdf, setBodyEnabled, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Command a differential wrist in `speed` mode and verify both joints and actuators reach their coupled targets.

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
const accepted = commandUrdfTransmission(robot, 'wrist', { mode: 'speed', target: [6, 2] });
step(robot.world, 0.1);
const state = getUrdfTransmissionState(robot, 'wrist');
assert.deepEqual(accepted, [6, 2]);
assert.ok(Math.abs(state.joints[0].speed - 2) < 1e-6 && Math.abs(state.joints[1].speed - 1) < 1e-6);
console.log(JSON.stringify(accepted), state.joints.map((j) => Number(j.speed.toFixed(2))).join(','));
```
**Out[1]=**
```text
[6,2] 2,1
```

### Scope

Command in `position` mode over `dt`, then release both joint motors by omitting `command`.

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
const vel = commandUrdfTransmission(robot, 'wrist', { mode: 'position', target: [2, 0], dt: 0.25 });
step(robot.world, 0.25);
const state = getUrdfTransmissionState(robot, 'wrist');
const rel = commandUrdfTransmission(robot, 'wrist');
assert.deepEqual(vel, [8, 0]);
assert.ok(Math.abs(state.joints[0].position - 0.5) < 1e-5 && Math.abs(state.joints[1].position - 0.5) < 1e-5);
assert.equal(rel, undefined);
console.log(JSON.stringify(vel), state.joints.map((j) => Number(j.position.toFixed(2))).join(','), rel);
```
**Out[2]=**
```text
[8,0] 0.5,0.5 undefined
```

### Properties and Relations

In `effort` mode, exceeding one actuator or joint cap scales both torques together so the `2:1` actuator ratio is preserved.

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
const applied = commandUrdfTransmission(robot, 'wrist', {
  mode: 'effort',
  target: [10, 5],
  maxEffort: [6, 10]
});
assert.deepEqual(applied, [6, 3]);
console.log(JSON.stringify(applied));
```
**Out[3]=**
```text
[6,3]
```

### Possible Issues

Disabled bodies, unknown keys (such as `maxEffort` in `speed` mode), or invalid mode strings throw without partial side effects.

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
  () => commandUrdfTransmission(robot, 'wrist', { mode: 'speed', target: [1, 1], maxEffort: [5, 5] }),
  () => commandUrdfTransmission(robot, 'wrist', { mode: 'bad', target: [1, 1] })
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
setBodyEnabled(robot.world, robot.bodies.get('l2'), false);
try {
  commandUrdfTransmission(robot, 'wrist', { mode: 'speed', target: [1, 1] });
} catch (e) {
  errs.push(e.name);
}
assert.deepEqual(errs, ['TypeError', 'TypeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["TypeError","TypeError","RangeError"]
```

## See Also

See [`getUrdfTransmissionState`](getUrdfTransmissionState.md) to inspect live coupled state, [`commandUrdfActuator`](commandUrdfActuator.md) for single-actuator transmissions, and [`coupledTransmissionToJoints`](coupledTransmissionToJoints.md) for the pure mapping.

[`getUrdfTransmissionState`](getUrdfTransmissionState.md) · [`commandUrdfActuator`](commandUrdfActuator.md) · [`coupledTransmissionToJoints`](coupledTransmissionToJoints.md) · [`coupledTransmissionToActuators`](coupledTransmissionToActuators.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-coupled.ts#L180`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/urdf-coupled.ts#L180)

<!-- END GENERATED -->
