[PhysJS Reference](../../index.md) / [Multibody](index.md) / createUrdfMultibodyScene

# createUrdfMultibodyScene

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/integration.ts:81`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/multibody/integration.ts#L81)

**Usage**

```ts
createUrdfMultibodyScene(robot)
```

`createUrdfMultibodyScene(robot)` builds a fresh collision-ready `MultibodyScene` (`{ multibody, world, bodies, root }`) from an imported `UrdfRobot`, placing every moving link as a `kinematic-position` proxy body carrying its URDF collision geometry without duplicating maximal-coordinate joints.

## Import

```ts
import { createUrdfMultibodyScene } from '@danielsimonjr/physjs';
```

## Details

- Calls `multibodyFromUrdf(robot)` and creates a fresh scenario world from `robot.scenario.assets` where dynamic links become `kinematic-position` bodies positioned at `forwardKinematics(multibody)`.
- `root` is the base link's `BodyHandle`. `bodies` maps link IDs to their proxies, including links on fixed joints, and omits a static root. A floating base appears in both `root` and `bodies`.

### TypeScript signatures

```ts
function createUrdfMultibodyScene(robot: UrdfRobot): { multibody: Multibody; world: World; bodies: Map<string, BodyHandle>; root: BodyHandle; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createUrdfMultibodyScene, getBodyType, importUrdf, stepMultibodyScene } from '@danielsimonjr/physjs';
```

### Basic Examples

Create a reduced-coordinate URDF scene and step it forward under gravity.

**In[1]:=**
```ts
const el = (nodeName, attrs = {}, ...childNodes) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const urdfDoc = {
  documentElement: el('robot', { name: 'arm' },
    el('link', { name: 'base' }),
    el('link', { name: 'link1' },
      el('inertial', {},
        el('origin', { xyz: '0.5 0 0' }),
        el('mass', { value: '2' }),
        el('inertia', { ixx: '0.2', ixy: '0', ixz: '0', iyy: '0.5', iyz: '0', izz: '0.5' })
      ),
      el('collision', {}, el('geometry', {}, el('box', { size: '1 0.1 0.1' })))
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
const robot = importUrdf(urdfDoc);
const scene = createUrdfMultibodyScene(robot);
assert.equal(scene.world.joints.byHandle.size, 0);
assert.equal(getBodyType(scene.world, scene.bodies.get('link1')), 'kinematic-position');
stepMultibodyScene(scene, 0.02);
assert.ok(scene.multibody.time === 0.02);
console.log(scene.world.joints.byHandle.size, scene.multibody.time);
```
**Out[1]=**
```text
0 0.02
```

### Scope

Static base links are kept in `scene.root` and excluded from `scene.bodies`, while floating bases appear in both.

**In[2]:=**
```ts
const el = (nodeName, attrs = {}, ...childNodes) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const urdfDoc = {
  documentElement: el('robot', { name: 'arm' },
    el('link', { name: 'base' }),
    el('link', { name: 'link1' },
      el('inertial', {},
        el('origin', { xyz: '0.5 0 0' }),
        el('mass', { value: '2' }),
        el('inertia', { ixx: '0.2', ixy: '0', ixz: '0', iyy: '0.5', iyz: '0', izz: '0.5' })
      ),
      el('collision', {}, el('geometry', {}, el('box', { size: '1 0.1 0.1' })))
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
const robot = importUrdf(urdfDoc);
const scene = createUrdfMultibodyScene(robot);
assert.equal(scene.bodies.has('base'), false);
assert.equal(scene.bodies.has('link1'), true);
assert.equal(getBodyType(scene.world, scene.root), 'static');
console.log(scene.bodies.has('base'), scene.bodies.has('link1'), getBodyType(scene.world, scene.root));
```
**Out[2]=**
```text
false true static
```

### Properties and Relations

Preserves all URDF collision shapes on the kinematic proxy bodies in `scene.world`.

**In[3]:=**
```ts
const el = (nodeName, attrs = {}, ...childNodes) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const urdfDoc = {
  documentElement: el('robot', { name: 'arm' },
    el('link', { name: 'base' }),
    el('link', { name: 'link1' },
      el('inertial', {},
        el('origin', { xyz: '0.5 0 0' }),
        el('mass', { value: '2' }),
        el('inertia', { ixx: '0.2', ixy: '0', ixz: '0', iyy: '0.5', iyz: '0', izz: '0.5' })
      ),
      el('collision', {}, el('geometry', {}, el('box', { size: '1 0.1 0.1' })))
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
const robot = importUrdf(urdfDoc);
const scene = createUrdfMultibodyScene(robot);
assert.equal(scene.world.colliders.byHandle.size, 1);
console.log(scene.world.colliders.byHandle.size);
```
**Out[3]=**
```text
1
```

### Possible Issues

URDFs with unsupported reduced joint types (like `planar`) throw `RangeError` via `multibodyFromUrdf`.

**In[4]:=**
```ts
const el = (nodeName, attrs = {}, ...childNodes) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const urdfDoc = {
  documentElement: el('robot', { name: 'arm' },
    el('link', { name: 'base' }),
    el('link', { name: 'link1' },
      el('inertial', {},
        el('origin', { xyz: '0.5 0 0' }),
        el('mass', { value: '2' }),
        el('inertia', { ixx: '0.2', ixy: '0', ixz: '0', iyy: '0.5', iyz: '0', izz: '0.5' })
      ),
      el('collision', {}, el('geometry', {}, el('box', { size: '1 0.1 0.1' })))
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
const badDoc = {
  documentElement: el('robot', { name: 'p' },
    el('link', { name: 'base' }),
    el('link', { name: 'a' }, el('inertial', {}, el('mass', { value: '1' }), el('inertia', { ixx: '0.1', ixy: '0', ixz: '0', iyy: '0.1', iyz: '0', izz: '0.1' }))),
    el('joint', { name: 'j', type: 'planar' }, el('parent', { link: 'base' }), el('child', { link: 'a' }))
  )
};
const robot = importUrdf(badDoc);
let errName = '';
try { createUrdfMultibodyScene(robot); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`multibodyFromUrdf`](multibodyFromUrdf.md), [`stepMultibodyScene`](stepMultibodyScene.md), and [`createMultibodyScene`](createMultibodyScene.md).

[`multibodyFromUrdf`](multibodyFromUrdf.md) · [`stepMultibodyScene`](stepMultibodyScene.md) · [`createMultibodyScene`](createMultibodyScene.md) · [`importUrdf`](../urdf/importUrdf.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/integration.ts#L81`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/multibody/integration.ts#L81)

<!-- END GENERATED -->
