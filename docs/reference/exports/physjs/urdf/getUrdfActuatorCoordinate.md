[PhysJS Reference](../../index.md) / [URDF](index.md) / getUrdfActuatorCoordinate

# getUrdfActuatorCoordinate

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/urdf-transmission.ts:84`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/urdf-transmission.ts#L84)

**Usage**

```ts
getUrdfActuatorCoordinate(robot, actuator)
```

`getUrdfActuatorCoordinate(robot, actuator)` reads the live `{ position, speed }` of a named URDF actuator in actuator units, supporting both `SimpleTransmission` and coupled (`DifferentialTransmission` / `FourBarLinkageTransmission`) actuators.

## Import

```ts
import { getUrdfActuatorCoordinate } from '@danielsimonjr/physjs';
```

## Details

- For a `SimpleTransmission` actuator in `robot.transmissions`, reads `getJointCoordinate(robot.world, handle)` on the bound joint and transforms it with `transmissionToActuator` (`position = (q - offset) * reduction`, `speed = qdot * reduction`).
- For an actuator belonging to a paired transmission in `robot.coupledTransmissions`, delegates to `getUrdfTransmissionState(robot, tx.name).actuators[index]` and returns its `{ position, speed }`.
- Throws `RangeError` if `actuator` is not bound to any simple or coupled transmission on `robot`, or if the underlying joint is missing.

### TypeScript signatures

```ts
function getUrdfActuatorCoordinate(robot: UrdfRobot, actuator: string): { position: number; speed: number; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { commandUrdfActuator, commandUrdfTransmission, getJointCoordinate, getUrdfActuatorCoordinate, importUrdf, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Read a `SimpleTransmission` actuator coordinate before and after driving the motor.

**In[1]:=**
```ts
const el = (nodeName, attrs = {}, ...childNodes) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const txt = (nodeName, textContent) => ({ ...el(nodeName), textContent });
const makeRobot = (reduction = '5', offset = '0.1') => importUrdf({
  documentElement: el('robot', { name: 'tx-arm' },
    el('link', { name: 'base' }),
    el('link', { name: 'arm' },
      el('inertial', {},
        el('mass', { value: '1' }),
        el('inertia', { ixx: '0.2', ixy: '0', ixz: '0', iyy: '0.2', iyz: '0', izz: '0.2' })
      )
    ),
    el('joint', { name: 'j1', type: 'revolute' },
      el('parent', { link: 'base' }),
      el('child', { link: 'arm' }),
      el('axis', { xyz: '0 0 1' }),
      el('limit', { lower: '-3', upper: '3', effort: '50', velocity: '4' })
    ),
    el('transmission', { name: 't1' },
      txt('type', 'transmission_interface/SimpleTransmission'),
      el('joint', { name: 'j1' }, txt('offset', offset)),
      el('actuator', { name: 'm1' }, txt('mechanicalReduction', reduction))
    )
  )
}, { gravity: [0, 0, 0] });
const robot = makeRobot('5', '0.1');
const initial = getUrdfActuatorCoordinate(robot, 'm1');
commandUrdfActuator(robot, 'm1', { mode: 'speed', target: 10 });
step(robot.world, 0.1);
const after = getUrdfActuatorCoordinate(robot, 'm1');
assert.ok(Math.abs(initial.position - (-0.5)) < 1e-12);
assert.ok(Math.abs(after.speed - 10) < 1e-6);
assert.ok(Math.abs(after.position - 0.5) < 1e-6);
console.log(Number(initial.position.toFixed(4)), Number(after.position.toFixed(4)), Number(after.speed.toFixed(4)));
```
**Out[1]=**
```text
-0.5 0.5 10
```

### Scope

Also reads individual actuators that belong to a coupled differential transmission.

**In[2]:=**
```ts
const el = (nodeName, attrs = {}, ...childNodes) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const txt = (nodeName, textContent) => ({ ...el(nodeName), textContent });
const link = (name) => el('link', { name },
  el('inertial', {}, el('mass', { value: '1' }), el('inertia', { ixx: '0.2', ixy: '0', ixz: '0', iyy: '0.2', iyz: '0', izz: '0.2' }))
);
const jnt = (name, child) => el('joint', { name, type: 'revolute' },
  el('parent', { link: 'base' }), el('child', { link: child }),
  el('axis', { xyz: '0 0 1' }), el('limit', { lower: '-3', upper: '3', effort: '50', velocity: '10' })
);
const robot = importUrdf({
  documentElement: el('robot', { name: 'diff' },
    el('link', { name: 'base' }), link('l1'), link('l2'),
    jnt('j1', 'l1'), jnt('j2', 'l2'),
    el('transmission', { name: 'wrist' },
      txt('type', 'transmission_interface/DifferentialTransmission'),
      el('joint', { name: 'j1' }, txt('role', 'joint1'), txt('mechanicalReduction', '2')),
      el('joint', { name: 'j2' }, txt('role', 'joint2'), txt('mechanicalReduction', '2')),
      el('actuator', { name: 'a1' }, txt('role', 'actuator1'), txt('mechanicalReduction', '3')),
      el('actuator', { name: 'a2' }, txt('role', 'actuator2'), txt('mechanicalReduction', '3'))
    )
  )
}, { gravity: [0, 0, 0] });
commandUrdfTransmission(robot, 'wrist', { mode: 'speed', target: [6, 6] });
step(robot.world, 0.1);
const a1 = getUrdfActuatorCoordinate(robot, 'a1');
const a2 = getUrdfActuatorCoordinate(robot, 'a2');
assert.ok(Math.abs(a1.speed - 6) < 1e-6 && Math.abs(a2.speed - 6) < 1e-6);
console.log(Number(a1.speed.toFixed(4)), Number(a2.speed.toFixed(4)));
```
**Out[2]=**
```text
6 6
```

### Properties and Relations

For a `SimpleTransmission` with reduction `n = 5` and offset `0.1`, actuator speed equals `n * jointSpeed` and position equals `(jointPos - offset) * n`.

**In[3]:=**
```ts
const el = (nodeName, attrs = {}, ...childNodes) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const txt = (nodeName, textContent) => ({ ...el(nodeName), textContent });
const makeRobot = (reduction = '5', offset = '0.1') => importUrdf({
  documentElement: el('robot', { name: 'tx-arm' },
    el('link', { name: 'base' }),
    el('link', { name: 'arm' },
      el('inertial', {},
        el('mass', { value: '1' }),
        el('inertia', { ixx: '0.2', ixy: '0', ixz: '0', iyy: '0.2', iyz: '0', izz: '0.2' })
      )
    ),
    el('joint', { name: 'j1', type: 'revolute' },
      el('parent', { link: 'base' }),
      el('child', { link: 'arm' }),
      el('axis', { xyz: '0 0 1' }),
      el('limit', { lower: '-3', upper: '3', effort: '50', velocity: '4' })
    ),
    el('transmission', { name: 't1' },
      txt('type', 'transmission_interface/SimpleTransmission'),
      el('joint', { name: 'j1' }, txt('offset', offset)),
      el('actuator', { name: 'm1' }, txt('mechanicalReduction', reduction))
    )
  )
}, { gravity: [0, 0, 0] });
const robot = makeRobot('5', '0.1');
commandUrdfActuator(robot, 'm1', { mode: 'speed', target: 10 });
step(robot.world, 0.1);
const joint = getJointCoordinate(robot.world, robot.joints.get('j1'));
const act = getUrdfActuatorCoordinate(robot, 'm1');
assert.ok(Math.abs(act.speed - joint.speed * 5) < 1e-9);
assert.ok(Math.abs(act.position - (joint.position - 0.1) * 5) < 1e-9);
assert.ok(Math.abs(joint.position - 0.2) < 1e-6 && Math.abs(act.position - 0.5) < 1e-6);
console.log(Number(joint.position.toFixed(4)), Number(act.position.toFixed(4)));
```
**Out[3]=**
```text
0.2 0.5
```

### Possible Issues

Passing an unknown actuator name throws `RangeError`.

**In[4]:=**
```ts
const el = (nodeName, attrs = {}, ...childNodes) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const txt = (nodeName, textContent) => ({ ...el(nodeName), textContent });
const makeRobot = (reduction = '5', offset = '0.1') => importUrdf({
  documentElement: el('robot', { name: 'tx-arm' },
    el('link', { name: 'base' }),
    el('link', { name: 'arm' },
      el('inertial', {},
        el('mass', { value: '1' }),
        el('inertia', { ixx: '0.2', ixy: '0', ixz: '0', iyy: '0.2', iyz: '0', izz: '0.2' })
      )
    ),
    el('joint', { name: 'j1', type: 'revolute' },
      el('parent', { link: 'base' }),
      el('child', { link: 'arm' }),
      el('axis', { xyz: '0 0 1' }),
      el('limit', { lower: '-3', upper: '3', effort: '50', velocity: '4' })
    ),
    el('transmission', { name: 't1' },
      txt('type', 'transmission_interface/SimpleTransmission'),
      el('joint', { name: 'j1' }, txt('offset', offset)),
      el('actuator', { name: 'm1' }, txt('mechanicalReduction', reduction))
    )
  )
}, { gravity: [0, 0, 0] });
const robot = makeRobot();
let errName = '';
try {
  getUrdfActuatorCoordinate(robot, 'unknown_motor');
} catch (e) {
  errName = e.name;
}
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`commandUrdfActuator`](commandUrdfActuator.md) to drive a simple actuator, [`getUrdfTransmissionState`](getUrdfTransmissionState.md) for coupled transmission state, and [`transmissionToActuator`](transmissionToActuator.md) for the pure formula.

[`commandUrdfActuator`](commandUrdfActuator.md) · [`getUrdfTransmissionState`](getUrdfTransmissionState.md) · [`transmissionToActuator`](transmissionToActuator.md) · [`getJointCoordinate`](../joints/getJointCoordinate.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-transmission.ts#L84`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/urdf-transmission.ts#L84)

<!-- END GENERATED -->
