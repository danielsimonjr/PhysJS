[PhysJS Reference](../../index.md) / [URDF](index.md) / commandUrdfMotor

# commandUrdfMotor

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/urdf-motor.ts:27`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/urdf-motor.ts#L27)

**Usage**

```ts
commandUrdfMotor(robot, name, command?)
```

`commandUrdfMotor(robot, name, command?)` commands a scalar URDF joint (`hinge` or `prismatic`) directly in joint units using `speed`, `position`, or `effort` mode, or releases its joint motor when `command` is omitted.

## Import

```ts
import { commandUrdfMotor } from '@danielsimonjr/physjs';
```

## Details

- Returns the clamped joint speed (rad/s or m/s) for `speed` and `position` commands, the clamped joint effort (N m or N) for `effort` commands, or `undefined` when releasing the drive (`command === undefined`).
- In `speed` mode (`{ mode: "speed", target, maxEffort? }`), the velocity target is clamped to the URDF `<limit velocity>` rating and the motor force/torque limit is `min(ratings.effort, maxEffort)` (joints listed in `robot.chronoMotors` ignore XML `ratings.effort` and `ratings.velocity`). The velocity motor persists across subsequent `step` calls until updated or released.
- In `position` mode (`{ mode: "position", target, dt, maxEffort? }`), `target` is clamped to `joint.limits` when present, converted to a single-step velocity `(desired - currentPosition) / dt`, clamped by velocity rating, and installed on the joint motor. Requires finite `dt > 0`. The installed speed persists, so command again before each further step.
- In `effort` mode (`{ mode: "effort", target, maxEffort? }`), the joint velocity motor is disabled and equal-and-opposite torques (for `hinge`) or forces at `bodyB`'s world anchor (for `prismatic`, conserving angular momentum) are queued along the parent's world joint axis for the next `step` only.
- Validation: unknown or non-scalar joint throws `RangeError`; `speed`/`position` with neither an active effort rating nor `maxEffort` throws `RangeError`; a non-finite `target`, a negative or non-finite `maxEffort`, or an invalid `dt` throws `RangeError`; a non-object command, unknown keys or unsupported `mode` throws `TypeError`.

### TypeScript signatures

```ts
function commandUrdfMotor(robot: UrdfRobot, name: string, command?: UrdfMotorCommand): number | undefined
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { commandUrdfMotor, getJointCoordinate, importUrdf, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Command a revolute URDF joint in `speed` mode and verify rating clamping and angular motion after stepping.

**In[1]:=**
```ts
const el = (nodeName, attrs = {}, ...childNodes) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const doc = {
  documentElement: el('robot', { name: 'motor-arm' },
    el('link', { name: 'base' }),
    el('link', { name: 'arm' },
      el('inertial', {},
        el('mass', { value: '1' }),
        el('inertia', { ixx: '0.1', ixy: '0', ixz: '0', iyy: '0.1', iyz: '0', izz: '0.1' })
      )
    ),
    el('joint', { name: 'j1', type: 'revolute' },
      el('parent', { link: 'base' }),
      el('child', { link: 'arm' }),
      el('axis', { xyz: '0 0 1' }),
      el('limit', { lower: '-3', upper: '3', effort: '50', velocity: '2' })
    )
  )
};
const robot = importUrdf(doc, { gravity: [0, 0, 0] });
const applied = commandUrdfMotor(robot, 'j1', { mode: 'speed', target: 5 });
step(robot.world, 0.1);
const coord = getJointCoordinate(robot.world, robot.joints.get('j1'));
assert.equal(applied, 2);
assert.ok(Math.abs(coord.speed - 2) < 1e-6);
assert.ok(Math.abs(coord.position - 0.2) < 1e-6);
console.log(applied, Number(coord.speed.toFixed(4)), Number(coord.position.toFixed(4)));
```
**Out[1]=**
```text
2 2 0.2
```

### Scope

Use `position` mode to hit a target angle over `dt`, then release the drive by omitting `command`.

**In[2]:=**
```ts
const el = (nodeName, attrs = {}, ...childNodes) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const doc = {
  documentElement: el('robot', { name: 'pos-arm' },
    el('link', { name: 'base' }),
    el('link', { name: 'arm' },
      el('inertial', {},
        el('mass', { value: '1' }),
        el('inertia', { ixx: '0.1', ixy: '0', ixz: '0', iyy: '0.1', iyz: '0', izz: '0.1' })
      )
    ),
    el('joint', { name: 'j1', type: 'revolute' },
      el('parent', { link: 'base' }),
      el('child', { link: 'arm' }),
      el('axis', { xyz: '0 0 1' }),
      el('limit', { lower: '-1', upper: '1', effort: '50', velocity: '10' })
    )
  )
};
const robot = importUrdf(doc, { gravity: [0, 0, 0] });
const cmdSpeed = commandUrdfMotor(robot, 'j1', { mode: 'position', target: 0.5, dt: 0.25 });
step(robot.world, 0.25);
const pos = getJointCoordinate(robot.world, robot.joints.get('j1')).position;
const released = commandUrdfMotor(robot, 'j1');
assert.equal(cmdSpeed, 2);
assert.ok(Math.abs(pos - 0.5) < 1e-5);
assert.equal(released, undefined);
console.log(cmdSpeed, Number(pos.toFixed(4)), released);
```
**Out[2]=**
```text
2 0.5 undefined
```

### Properties and Relations

In `effort` mode, an applied torque `tau` on a hinge with inertia `Izz = 0.5` accelerates by `alpha = tau / Izz` for one step.

**In[3]:=**
```ts
const el = (nodeName, attrs = {}, ...childNodes) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const doc = {
  documentElement: el('robot', { name: 'torq-arm' },
    el('link', { name: 'base' }),
    el('link', { name: 'arm' },
      el('inertial', {},
        el('mass', { value: '1' }),
        el('inertia', { ixx: '0.5', ixy: '0', ixz: '0', iyy: '0.5', iyz: '0', izz: '0.5' })
      )
    ),
    el('joint', { name: 'j1', type: 'continuous' },
      el('parent', { link: 'base' }),
      el('child', { link: 'arm' }),
      el('axis', { xyz: '0 0 1' }),
      el('limit', { effort: '10', velocity: '10' })
    )
  )
};
const robot = importUrdf(doc, { gravity: [0, 0, 0] });
const applied = commandUrdfMotor(robot, 'j1', { mode: 'effort', target: 2, maxEffort: 1.5 });
step(robot.world, 0.1);
const speed1 = getJointCoordinate(robot.world, robot.joints.get('j1')).speed;
step(robot.world, 0.1);
const speed2 = getJointCoordinate(robot.world, robot.joints.get('j1')).speed;
assert.equal(applied, 1.5);
assert.ok(Math.abs(speed1 - 0.3) < 1e-6);
assert.ok(Math.abs(speed2 - speed1) < 1e-6);
console.log(applied, Number(speed1.toFixed(4)), Number(speed2.toFixed(4)));
```
**Out[3]=**
```text
1.5 0.3 0.3
```

### Possible Issues

Missing effort rating for `speed` mode, non-positive `dt` in `position` mode, or unknown joint names throw `RangeError`.

**In[4]:=**
```ts
const el = (nodeName, attrs = {}, ...childNodes) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const doc = {
  documentElement: el('robot', { name: 'unrated' },
    el('link', { name: 'base' }),
    el('link', { name: 'arm' },
      el('inertial', {},
        el('mass', { value: '1' }),
        el('inertia', { ixx: '0.1', ixy: '0', ixz: '0', iyy: '0.1', iyz: '0', izz: '0.1' })
      )
    ),
    el('joint', { name: 'j1', type: 'continuous' },
      el('parent', { link: 'base' }),
      el('child', { link: 'arm' }),
      el('axis', { xyz: '0 0 1' })
    )
  )
};
const robot = importUrdf(doc);
const errs = [];
for (const fn of [
  () => commandUrdfMotor(robot, 'j1', { mode: 'speed', target: 1 }),
  () => commandUrdfMotor(robot, 'j1', { mode: 'position', target: 1, dt: 0, maxEffort: 5 }),
  () => commandUrdfMotor(robot, 'nope', { mode: 'effort', target: 1 })
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError","RangeError"]
```

## See Also

See [`commandUrdfActuator`](commandUrdfActuator.md) to command through a `SimpleTransmission`, [`commandUrdfTransmission`](commandUrdfTransmission.md) for coupled transmissions, and [`importUrdf`](importUrdf.md) to load URDF robots.

[`commandUrdfActuator`](commandUrdfActuator.md) · [`commandUrdfTransmission`](commandUrdfTransmission.md) · [`getJointCoordinate`](../joints/getJointCoordinate.md) · [`importUrdf`](importUrdf.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-motor.ts#L27`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/urdf-motor.ts#L27)

<!-- END GENERATED -->
