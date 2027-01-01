[PhysJS Reference](../../index.md) / [URDF](index.md) / commandUrdfActuator

# commandUrdfActuator

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/urdf-transmission.ts:102`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/urdf-transmission.ts#L102)

**Usage**

```ts
commandUrdfActuator(robot, actuator, command?)
```

`commandUrdfActuator(robot, actuator, command?)` commands a single-actuator URDF `SimpleTransmission` in actuator units (`speed`, `position`, or `effort`) and returns the limited actuator speed or effort, or releases the motor when `command` is omitted.

## Import

```ts
import { commandUrdfActuator } from '@danielsimonjr/physjs';
```

## Details

- Maps actuator targets to joint units via `SimpleTransmission`: `position -> target / n + offset`, `speed -> target / n`, `effort -> target * n`. Optional `maxEffort` (in actuator units) scales to joint units by `Math.abs(n)` before combining with the joint's XML `<limit effort>`.
- Delegates to `driveUrdfMotor(robot, tx.joint, ..., n)`, which enforces the joint's XML velocity and effort ratings and converts the accepted joint output back to actuator units (`jointSpeed * n` for `speed`/`position`, `jointEffort / n` for `effort`).
- Rejects paired actuators (from `DifferentialTransmission` or `FourBarLinkageTransmission`) with `RangeError("paired actuators require commandUrdfTransmission")`; use `commandUrdfTransmission` for those.
- Throws `RangeError` for unknown actuators, non-finite targets, negative `maxEffort`, non-positive `dt`, or `speed`/`position` with neither a joint effort rating nor `maxEffort`; throws `TypeError` for non-object commands, unknown keys, or invalid `mode`.

### TypeScript signatures

```ts
function commandUrdfActuator(robot: UrdfRobot, actuator: string, command?: UrdfMotorCommand): number | undefined
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { commandUrdfActuator, getJointCoordinate, getUrdfActuatorCoordinate, importUrdf, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Command a 5:1 geared actuator in `speed` mode and verify joint speed is `1/5` of the actuator speed.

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
const robot = makeRobot('5', '0');
const accepted = commandUrdfActuator(robot, 'm1', { mode: 'speed', target: 15 });
step(robot.world, 0.1);
const j = getJointCoordinate(robot.world, robot.joints.get('j1'));
const a = getUrdfActuatorCoordinate(robot, 'm1');
assert.equal(accepted, 15);
assert.ok(Math.abs(j.speed - 3) < 1e-6);
assert.ok(Math.abs(a.speed - 15) < 1e-6);
console.log(accepted, Number(j.speed.toFixed(4)), Number(a.speed.toFixed(4)));
```
**Out[1]=**
```text
15 3 15
```

### Scope

Command an actuator in `position` mode (including transmission offset) and release the motor by omitting `command`.

**In[2]:=**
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
const actSpeed = commandUrdfActuator(robot, 'm1', { mode: 'position', target: 2, dt: 0.25 });
step(robot.world, 0.25);
const a = getUrdfActuatorCoordinate(robot, 'm1');
const rel = commandUrdfActuator(robot, 'm1');
assert.equal(actSpeed, 10);
assert.ok(Math.abs(a.position - 2) < 1e-5);
assert.equal(rel, undefined);
console.log(actSpeed, Number(a.position.toFixed(4)), rel);
```
**Out[2]=**
```text
10 2 undefined
```

### Properties and Relations

In `effort` mode, actuator effort `20 N m` through `n = 5` asks for `100 N m` at the joint. The `50 N m` joint rating caps it, so the accepted actuator effort is `jointEffortLimit / |n| = 10 N m`.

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
const robot = makeRobot('5', '0');
const applied = commandUrdfActuator(robot, 'm1', { mode: 'effort', target: 20 });
step(robot.world, 0.1);
const j = getJointCoordinate(robot.world, robot.joints.get('j1'));
assert.equal(applied, 10);
assert.ok(Math.abs(j.speed - 25) < 1e-5);
console.log(applied, Number(j.speed.toFixed(4)));
```
**Out[3]=**
```text
10 25
```

### Possible Issues

Unknown actuator names, invalid mode strings, and negative `maxEffort` throw immediately.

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
const errs = [];
for (const fn of [
  () => commandUrdfActuator(robot, 'missing', { mode: 'speed', target: 1 }),
  () => commandUrdfActuator(robot, 'm1', { mode: 'torque', target: 1 }),
  () => commandUrdfActuator(robot, 'm1', { mode: 'effort', target: 1, maxEffort: -2 })
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'TypeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","TypeError","RangeError"]
```

## See Also

See [`getUrdfActuatorCoordinate`](getUrdfActuatorCoordinate.md) to read actuator state, [`commandUrdfMotor`](commandUrdfMotor.md) to command joints directly, and [`commandUrdfTransmission`](commandUrdfTransmission.md) for coupled transmissions.

[`getUrdfActuatorCoordinate`](getUrdfActuatorCoordinate.md) · [`commandUrdfMotor`](commandUrdfMotor.md) · [`commandUrdfTransmission`](commandUrdfTransmission.md) · [`transmissionToJoint`](transmissionToJoint.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-transmission.ts#L102`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/urdf-transmission.ts#L102)

<!-- END GENERATED -->
