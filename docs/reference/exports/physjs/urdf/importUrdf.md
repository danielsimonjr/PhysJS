[PhysJS Reference](../../index.md) / [URDF](index.md) / importUrdf

# importUrdf

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/urdf.ts:432`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/urdf.ts#L432)

**Usage**

```ts
importUrdf(document, options?)
```

`importUrdf(document, options?)` parses a structural XML DOM tree whose `documentElement` is a URDF `<robot>` element and constructs a loaded 3-D physics scenario (`UrdfRobot`) containing bodies, colliders, joints, mimic constraints, and optional ROS Control transmissions.

## Import

```ts
import { importUrdf } from '@danielsimonjr/physjs';
```

## Details

- Expects `{ documentElement: UrdfNode | null }` with `documentElement.nodeName === "robot"` and a non-empty `name` attribute. Supported `<robot>` children are `<link>`, `<joint>`, `<material>`, and `<transmission>`; unsupported tags or duplicate link/joint names throw `TypeError`.
- By default `fixedBase` is `true` (root link is static) and `gravity` defaults to `[0, 0, -g]` using standard gravity along `-Z`. Setting `fixedBase: false` creates a dynamic root and requires an `<inertial>` element on the root link. Every non-root link that owns a physical body also requires `<inertial>` (otherwise `TypeError`).`rootPose` accepts `{ position: [x, y, z], rotation: [w, x, y, z] }` where `rotation` is a scalar-first unit quaternion (normalized on load; zero or non-finite norms throw `RangeError`).
- URDF `<origin xyz="..." rpy="..."/>` elements convert `[roll, pitch, yaw]` (radians) into scalar-first `[w, x, y, z]` quaternions via `quaternionFromEuler`. Dynamic `<inertial>` tensors are diagonalized via `eigSym3` into principal frames; `linkFrames` stores each authored link frame relative to its owning body's principal frame. Massless `<link>` children attached by `fixed` joints (no `<inertial>` or zero mass and zero inertia tensor) weld onto their nearest physical ancestor recorded in `linkOwners`.
- Supported collision geometries are `box`, `sphere`, `cylinder`, `capsule`, and `mesh` (which requires `options.resolveMesh`; cylinders and capsules are rotated by `pi/2` radians about `+X` to align URDF `+Z` length with PhysJS `+Y` height). Supported joint types are `fixed`, `floating`, `planar` (`planarMode: "planar"` locks `LinX | AngY | AngZ` with `continuousAxis: "AngX"`, or `"pointPlane"` locks `LinX` on the child frame), `revolute`, `continuous`, and `prismatic`.
- Parses ROS `SimpleTransmission` elements into `robot.transmissions` (keyed by actuator name) and `DifferentialTransmission` / `FourBarLinkageTransmission` elements into `robot.coupledTransmissions` (keyed by transmission name), plus `<mimic>` graphs (with optional `mimicBacklash`) and `chronoMotors` overrides.

### TypeScript signatures

```ts
function importUrdf(document: { readonly documentElement: UrdfNode | null; }, options?: UrdfOptions): UrdfRobot
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { getMass, importUrdf, step, urdfLinkPose } from '@danielsimonjr/physjs';
```

### Basic Examples

Import a two-link revolute arm with a static base and verify body mass and authored link pose.

**In[1]:=**
```ts
const el = (nodeName, attrs = {}, ...childNodes) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const doc = {
  documentElement: el('robot', { name: 'arm' },
    el('link', { name: 'base' }),
    el('link', { name: 'link1' },
      el('inertial', {},
        el('origin', { xyz: '0.5 0 0' }),
        el('mass', { value: '2' }),
        el('inertia', { ixx: '0.2', ixy: '0', ixz: '0', iyy: '0.5', iyz: '0', izz: '0.5' })
      )
    ),
    el('joint', { name: 'j1', type: 'revolute' },
      el('origin', { xyz: '0 0 1' }),
      el('parent', { link: 'base' }),
      el('child', { link: 'link1' }),
      el('axis', { xyz: '0 1 0' }),
      el('limit', { lower: '-1.5', upper: '1.5', effort: '20', velocity: '4' })
    )
  )
};
const robot = importUrdf(doc);
const m = getMass(robot.world, robot.bodies.get('link1'));
const pose = urdfLinkPose(robot, 'link1');
assert.equal(robot.name, 'arm');
assert.equal(robot.root, 'base');
assert.equal(m, 2);
assert.deepEqual(pose.position, [0, 0, 1]);
console.log(robot.name, m, JSON.stringify(pose.position));
```
**Out[1]=**
```text
arm 2 [0,0,1]
```

### Scope

Massless fixed children weld into their parent physical body, and `rootPose` places the robot in world coordinates.

**In[2]:=**
```ts
const el = (nodeName, attrs = {}, ...childNodes) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const doc = {
  documentElement: el('robot', { name: 'sensor-rig' },
    el('link', { name: 'base' }),
    el('link', { name: 'imu' }),
    el('joint', { name: 'mount', type: 'fixed' },
      el('origin', { xyz: '0.25 0 0.5' }),
      el('parent', { link: 'base' }),
      el('child', { link: 'imu' })
    )
  )
};
const robot = importUrdf(doc, { rootPose: { position: [1, 2, 0], rotation: [1, 0, 0, 0] } });
const owner = robot.linkOwners.get('imu');
const pose = urdfLinkPose(robot, 'imu');
assert.equal(owner, 'base');
assert.equal(robot.bodies.size, 1);
assert.deepEqual(pose.position, [1.25, 2, 0.5]);
console.log(owner, robot.bodies.size, JSON.stringify(pose.position));
```
**Out[2]=**
```text
base 1 [1.25,2,0.5]
```

### Properties and Relations

With `fixedBase: false` and default `-Z` standard gravity (`-9.80665 m/s^2`), an unconstrained root falls freely along `-Z`.

**In[3]:=**
```ts
const el = (nodeName, attrs = {}, ...childNodes) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const doc = {
  documentElement: el('robot', { name: 'drop' },
    el('link', { name: 'body' },
      el('inertial', {},
        el('mass', { value: '1' }),
        el('inertia', { ixx: '0.1', ixy: '0', ixz: '0', iyy: '0.1', iyz: '0', izz: '0.1' })
      )
    )
  )
};
const robot = importUrdf(doc, { fixedBase: false });
step(robot.world, 0.1);
const z = urdfLinkPose(robot, 'body').position[2];
assert.ok(Math.abs(z + 0.0981) < 1e-4);
console.log(z < 0, Number(z.toFixed(4)));
```
**Out[3]=**
```text
true -0.0981
```

### Possible Issues

A floating base without `<inertial>`, an unknown option key, or a non-robot root throws immediately.

**In[4]:=**
```ts
const el = (nodeName, attrs = {}, ...childNodes) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const noInertial = { documentElement: el('robot', { name: 'bad' }, el('link', { name: 'base' })) };
const errs = [];
for (const fn of [
  () => importUrdf({ documentElement: el('model', { name: 'x' }) }),
  () => importUrdf(noInertial, { fixedBase: false }),
  () => importUrdf(noInertial, { unknownFlag: true })
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['TypeError', 'TypeError', 'TypeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["TypeError","TypeError","TypeError"]
```

## See Also

See [`urdfLinkPose`](urdfLinkPose.md) and [`urdfCollisionBounds`](urdfCollisionBounds.md) to inspect imported robots, [`commandUrdfMotor`](commandUrdfMotor.md) to drive joints, and [`multibodyFromUrdf`](../multibody/multibodyFromUrdf.md) for reduced-coordinate multibody import.

[`urdfLinkPose`](urdfLinkPose.md) · [`urdfCollisionBounds`](urdfCollisionBounds.md) · [`commandUrdfMotor`](commandUrdfMotor.md) · [`commandUrdfActuator`](commandUrdfActuator.md) · [`multibodyFromUrdf`](../multibody/multibodyFromUrdf.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf.ts#L432`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/urdf.ts#L432)

<!-- END GENERATED -->
