[PhysJS Reference](../../index.md) / [URDF](index.md) / urdfLinkPose

# urdfLinkPose

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/urdf.ts:681`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/urdf.ts#L681)

**Usage**

```ts
urdfLinkPose(robot, id)
```

`urdfLinkPose(robot, id)` returns the current world-space pose `{ position, rotation }` of the authored URDF link frame named `id`, resolving both principal inertia frame offsets and massless welded links.

## Import

```ts
import { urdfLinkPose } from '@danielsimonjr/physjs';
```

## Details

- Looks up the owning physical body handle via `robot.bodies.get(robot.linkOwners.get(id) ?? id)` and the authored link offset `robot.linkFrames.get(id)` (the inverse of the owning body's principal inertia transform, composed with any fixed-joint mount offsets for collapsed massless links).
- Composes `{ position: getPosition(world, handle), rotation: getRotation(world, handle) }` with the stored link frame: `position = p_body + rotate(q_body, p_frame)` and `rotation = normalize(q_body * q_frame)`.
- The returned `position` is a 3-element array `[x, y, z]` in metres and `rotation` is a scalar-first unit quaternion `[w, x, y, z]` (`[cos(theta/2), sin(theta/2) * axis]`, radians).
- Throws `RangeError` (`unknown URDF link <id>`) when `id` is not registered in the imported `UrdfRobot`.

### TypeScript signatures

```ts
function urdfLinkPose(robot: UrdfRobot, id: string): UrdfPose
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { getPosition, importUrdf, urdfLinkPose } from '@danielsimonjr/physjs';
```

### Basic Examples

Recover a link's authored origin even when its center of mass is offset from the link origin.

**In[1]:=**
```ts
const el = (nodeName, attrs = {}, ...childNodes) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const doc = {
  documentElement: el('robot', { name: 'offset-arm' },
    el('link', { name: 'base' }),
    el('link', { name: 'arm' },
      el('inertial', {},
        el('origin', { xyz: '0.5 0 0', rpy: '0 0 0' }),
        el('mass', { value: '2' }),
        el('inertia', { ixx: '0.1', ixy: '0', ixz: '0', iyy: '0.2', iyz: '0', izz: '0.2' })
      )
    ),
    el('joint', { name: 'j', type: 'revolute' },
      el('origin', { xyz: '0 0 1' }),
      el('parent', { link: 'base' }),
      el('child', { link: 'arm' }),
      el('limit', { lower: '-1', upper: '1' })
    )
  )
};
const robot = importUrdf(doc);
const com = getPosition(robot.world, robot.bodies.get('arm'));
const authored = urdfLinkPose(robot, 'arm');
assert.deepEqual(com, [0.5, 0, 1]);
assert.deepEqual(authored.position, [0, 0, 1]);
assert.deepEqual(authored.rotation, [1, 0, 0, 0]);
console.log(JSON.stringify(com), JSON.stringify(authored.position));
```
**Out[1]=**
```text
[0.5,0,1] [0,0,1]
```

### Scope

Works for massless child links welded across fixed joints with non-zero translation and yaw rotation.

**In[2]:=**
```ts
const el = (nodeName, attrs = {}, ...childNodes) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const doc = {
  documentElement: el('robot', { name: 'welded' },
    el('link', { name: 'base' }),
    el('link', { name: 'camera' }),
    el('joint', { name: 'cam_mount', type: 'fixed' },
      el('origin', { xyz: '0 0 0.4', rpy: '0 0 ' + (Math.PI / 2) }),
      el('parent', { link: 'base' }),
      el('child', { link: 'camera' })
    )
  )
};
const robot = importUrdf(doc);
const pose = urdfLinkPose(robot, 'camera');
const c = Math.SQRT1_2;
assert.deepEqual(pose.position, [0, 0, 0.4]);
assert.ok(Math.abs(pose.rotation[0] - c) < 1e-12 && Math.abs(pose.rotation[3] - c) < 1e-12);
assert.ok(Math.abs(pose.rotation[1]) < 1e-12 && Math.abs(pose.rotation[2]) < 1e-12);
console.log(JSON.stringify(pose.position), pose.rotation.map((x) => Number(x.toFixed(4))).join(','));
```
**Out[2]=**
```text
[0,0,0.4] 0.7071,0,0,0.7071
```

### Properties and Relations

When `rootPose` rotates the robot 90 degrees about `+Z`, `urdfLinkPose` rotates the child link's local offset accordingly.

**In[3]:=**
```ts
const el = (nodeName, attrs = {}, ...childNodes) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const doc = {
  documentElement: el('robot', { name: 'rot-root' },
    el('link', { name: 'base' }),
    el('link', { name: 'tip' }),
    el('joint', { name: 'fix', type: 'fixed' },
      el('origin', { xyz: '1 0 0' }),
      el('parent', { link: 'base' }),
      el('child', { link: 'tip' })
    )
  )
};
const s = Math.SQRT1_2;
const robot = importUrdf(doc, { rootPose: { position: [0, 0, 0], rotation: [s, 0, 0, s] } });
const pose = urdfLinkPose(robot, 'tip');
assert.ok(Math.abs(pose.position[0]) < 1e-12 && Math.abs(pose.position[1] - 1) < 1e-12 && Math.abs(pose.position[2]) < 1e-12);
console.log(pose.position.map((x) => Number(x.toFixed(4))).join(','));
```
**Out[3]=**
```text
0,1,0
```

### Possible Issues

Querying a link name that does not exist in the robot throws `RangeError`.

**In[4]:=**
```ts
const el = (nodeName, attrs = {}, ...childNodes) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const robot = importUrdf({ documentElement: el('robot', { name: 'r' }, el('link', { name: 'base' })) });
let errName = '';
try {
  urdfLinkPose(robot, 'missing');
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

See [`importUrdf`](importUrdf.md) to load a robot and [`urdfCollisionBounds`](urdfCollisionBounds.md) to query world-space collider bounds.

[`importUrdf`](importUrdf.md) · [`urdfCollisionBounds`](urdfCollisionBounds.md) · [`getPosition`](../world/getPosition.md) · [`getRotation`](../world/getRotation.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf.ts#L681`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/urdf.ts#L681)

<!-- END GENERATED -->
