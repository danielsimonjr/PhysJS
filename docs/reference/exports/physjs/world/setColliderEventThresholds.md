[PhysJS Reference](../../index.md) / [World](index.md) / setColliderEventThresholds

# setColliderEventThresholds

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:127`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L127)

**Usage**

```ts
setColliderEventThresholds(world, handle, settings)
```

`setColliderEventThresholds(world, handle, settings)` replaces the `hitSpeedThreshold` (m/s) and `contactForceThreshold` (N) contact thresholds stored on one live collider with the pair given in `settings`, without waking a body or changing its `activeEvents` flags.

## Import

```ts
import { setColliderEventThresholds } from '@danielsimonjr/physjs';
```

## Details

- `settings` accepts only two fields: `hitSpeedThreshold` in metres per second (m/s) and `contactForceThreshold` in newtons (N). Each is optional, must be a finite number >= 0, and is stored on the collider record for `getCollider` to read back.
- The call replaces the whole pair: a field omitted from `settings` is cleared from the record, so `{}` removes both thresholds. Nothing else changes — the shape, material, `activeEvents` and other settings are retained, no body is woken, and no contact geometry or impulse cache is invalidated.
- `hit` events fire when a contact point's approach speed exceeds the smaller of the two colliders' `hitSpeedThreshold` (an unset threshold means opt-out, `Infinity`). At most one `hit` report is queued per pair per step, for the point with the largest approach speed, and only when the solver produces a positive normal impulse on it.
- `contactForce` reports fire when the summed contact force exceeds the smaller of the two colliders' force thresholds. A collider without an `activeEvents` subscription contributes its stored threshold, defaulting to opt-out (`Infinity`); a collider subscribed with `CONTACT_FORCE_EVENTS` that omits the threshold defaults to `0`, reporting every step.
- Validation throws before any write, so the collider and the world checksum are unchanged by a failed call. Errors: `TypeError` for a non-object `settings`, a non-number value or an unknown field; `RangeError` for a negative or non-finite value.
- A stale or foreign handle throws `RangeError: collider handle N is not live in this world`. A voxel-block collider throws `RangeError: edit the parent voxel grid instead of its packed collider`.
- Sensor pairs report `sensorBegin` only, so the thresholds are inert on them — no impulse is solved. Declaring `hitSpeedThreshold` / `contactForceThreshold` in the `addCollider` descriptor is equivalent to patching them afterwards; `setActiveEvents` manages the subscription masks behind the force-threshold defaults.

### TypeScript signatures

```ts
function setColliderEventThresholds(world: World, handle: ColliderHandle, settings: ContactEventThresholds): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, checksum, createWorld, drainEvents, getCollider, removeBody, setColliderEventThresholds, setSensor, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Set both thresholds on one collider and read them back off the record.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addCollider(world, addBody(world, { type: 'dynamic' }), { shape: { type: 'circle', radius: 0.5 }, density: 1 });
setColliderEventThresholds(world, a, { hitSpeedThreshold: 3, contactForceThreshold: 100 });
console.log(JSON.stringify({ hit: getCollider(world, a)?.hitSpeedThreshold, force: getCollider(world, a)?.contactForceThreshold }));
```
**Out[1]=**
```text
{"hit":3,"force":100}
```

A 4 m/s impact with a 3 m/s hit threshold and a 100 N force threshold reports hit and contactForce.

**In[2]:=**
```ts
const impact = () => {
  const world = createWorld({ dims: 2, gravity: [0, 0] });
  const left = addBody(world, { type: 'dynamic', position: [-0.5, 0], linearVelocity: [2, 0] });
  const right = addBody(world, { type: 'dynamic', position: [0.5, 0], linearVelocity: [-2, 0] });
  const shape = { type: 'circle', radius: 0.5 };
  const a = addCollider(world, left, { shape, density: 1, friction: 0, restitution: 0.75 });
  const b = addCollider(world, right, { shape, density: 1, friction: 0, restitution: 0.75 });
  setColliderEventThresholds(world, a, { hitSpeedThreshold: 3 });
  setColliderEventThresholds(world, b, { contactForceThreshold: 100 });
  step(world, 1 / 60);
  return drainEvents(world);
};
const events = impact();
const hit = events.find((e) => e.type === 'hit');
console.log(JSON.stringify(events.map((e) => e.type)));
console.log('approachSpeed ' + hit.approachSpeed);
```
**Out[2]=**
```text
["contactBegin","hit","contactForce"]
approachSpeed 4
```

### Scope

A second call replaces the whole pair; the omitted field is cleared, not retained.

**In[3]:=**
```ts
const impact = () => {
  const world = createWorld({ dims: 2, gravity: [0, 0] });
  const left = addBody(world, { type: 'dynamic', position: [-0.5, 0], linearVelocity: [2, 0] });
  const right = addBody(world, { type: 'dynamic', position: [0.5, 0], linearVelocity: [-2, 0] });
  const shape = { type: 'circle', radius: 0.5 };
  const b = addCollider(world, right, { shape, density: 1, friction: 0, restitution: 0.75 });
  return { world, b };
};
const { world, b } = impact();
setColliderEventThresholds(world, b, { hitSpeedThreshold: 1, contactForceThreshold: 100 });
setColliderEventThresholds(world, b, { hitSpeedThreshold: 5 });
console.log(JSON.stringify({ hit: getCollider(world, b)?.hitSpeedThreshold, force: getCollider(world, b)?.contactForceThreshold }));
```
**Out[3]=**
```text
{"hit":5}
```

The pair gate is the smaller threshold: a 4 m/s impact passes a 3 m/s gate and fails a 6 m/s one.

**In[4]:=**
```ts
const types = (hitA, hitB) => {
  const world = createWorld({ dims: 2, gravity: [0, 0] });
  const left = addBody(world, { type: 'dynamic', position: [-0.5, 0], linearVelocity: [2, 0] });
  const right = addBody(world, { type: 'dynamic', position: [0.5, 0], linearVelocity: [-2, 0] });
  const shape = { type: 'circle', radius: 0.5 };
  const a = addCollider(world, left, { shape, density: 1, friction: 0, restitution: 0.75 });
  const b = addCollider(world, right, { shape, density: 1, friction: 0, restitution: 0.75 });
  setColliderEventThresholds(world, a, { hitSpeedThreshold: hitA });
  setColliderEventThresholds(world, b, { hitSpeedThreshold: hitB });
  step(world, 1 / 60);
  return drainEvents(world).map((e) => e.type).join(',');
};
console.log('strict min 6 m/s: ' + types(6, 8));
console.log('loose  min 3 m/s: ' + types(3, 8));
```
**Out[4]=**
```text
strict min 6 m/s: contactBegin
loose  min 3 m/s: contactBegin,hit
```

### Properties and Relations

Patching the thresholds after addCollider is equivalent to declaring them in the descriptor.

**In[5]:=**
```ts
const eventsOf = (preset) => {
  const world = createWorld({ dims: 2, gravity: [0, 0] });
  const left = addBody(world, { type: 'dynamic', position: [-0.5, 0], linearVelocity: [2, 0] });
  const right = addBody(world, { type: 'dynamic', position: [0.5, 0], linearVelocity: [-2, 0] });
  const shape = { type: 'circle', radius: 0.5 };
  const a = addCollider(world, left, preset
    ? { shape, density: 1, friction: 0, restitution: 0.75, hitSpeedThreshold: 3, contactForceThreshold: 100 }
    : { shape, density: 1, friction: 0, restitution: 0.75 });
  const b = addCollider(world, right, { shape, density: 1, friction: 0, restitution: 0.75 });
  if (!preset) setColliderEventThresholds(world, a, { hitSpeedThreshold: 3, contactForceThreshold: 100 });
  step(world, 1 / 60);
  return drainEvents(world).map((e) => e.type).join(',');
};
const preset = eventsOf(true);
const patched = eventsOf(false);
console.log('same ' + (preset === patched) + ': ' + preset);
```
**Out[5]=**
```text
same true: contactBegin,hit,contactForce
```

A failed check throws before any write, so the checksum and gated events survive it.

**In[6]:=**
```ts
const impact = () => {
  const world = createWorld({ dims: 2, gravity: [0, 0] });
  const left = addBody(world, { type: 'dynamic', position: [-0.5, 0], linearVelocity: [2, 0] });
  const right = addBody(world, { type: 'dynamic', position: [0.5, 0], linearVelocity: [-2, 0] });
  const shape = { type: 'circle', radius: 0.5 };
  const a = addCollider(world, left, { shape, density: 1, friction: 0, restitution: 0.75 });
  const b = addCollider(world, right, { shape, density: 1, friction: 0, restitution: 0.75 });
  return { world, a, b };
};
const { world, a, b } = impact();
setColliderEventThresholds(world, a, { hitSpeedThreshold: 3, contactForceThreshold: 100 });
const expected = checksum(world);
try {
  setColliderEventThresholds(world, a, { contactForceThreshold: -1 });
} catch (e) {
  console.log('threw ' + e.name);
}
console.log('checksum unchanged ' + (checksum(world) === expected));
step(world, 1 / 60);
console.log(JSON.stringify(drainEvents(world).map((e) => e.type)));
```
**Out[6]=**
```text
threw RangeError
checksum unchanged true
["contactBegin","hit","contactForce"]
```

### Possible Issues

Non-finite, non-numeric, unknown-field and non-object settings each throw before any write.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addCollider(world, addBody(world, { type: 'dynamic' }), { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const attempt = (settings) => {
  try {
    setColliderEventThresholds(world, a, settings);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt({ contactForceThreshold: -1 });
attempt({ hitSpeedThreshold: Infinity });
attempt({ hitSpeedThreshold: 'fast' });
attempt({ restitution: 0.5 });
attempt(2);
console.log(JSON.stringify(getCollider(world, a)?.hitSpeedThreshold));
```
**Out[7]=**
```text
RangeError: contactForceThreshold must be a finite number >= 0; got -1
RangeError: hitSpeedThreshold must be a finite number >= 0; got Infinity
TypeError: hitSpeedThreshold must be a number; got string
TypeError: event thresholds has no field "restitution"; known fields: contactForceThreshold, hitSpeedThreshold
TypeError: event thresholds must be an object; got 2
undefined
```

A sensor pair solves no impulse, so the thresholds are inert on it; a removed collider's handle is not live.

**In[8]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const left = addBody(world, { type: 'dynamic', position: [-0.5, 0, 0], linearVelocity: [2, 0, 0] });
const right = addBody(world, { type: 'dynamic', position: [0.5, 0, 0], linearVelocity: [-2, 0, 0] });
const shape = { type: 'sphere', radius: 0.5 };
const a = addCollider(world, left, { shape, density: 1, friction: 0, restitution: 0.75, hitSpeedThreshold: 2.5 });
const b = addCollider(world, right, { shape, density: 1, friction: 0, restitution: 0.75, contactForceThreshold: 100 });
setSensor(world, b, true);
step(world, 1 / 60);
console.log('sensor pair ' + drainEvents(world).map((e) => e.type).join(','));
removeBody(world, left);
try {
  setColliderEventThresholds(world, a, { hitSpeedThreshold: 1 });
} catch (e) {
  console.log(e.name);
}
```
**Out[8]=**
```text
sensor pair sensorBegin
RangeError
```

## See Also

Thresholds pair with the subscription masks in [`setActiveEvents`](setActiveEvents.md), the descriptor fields of [`addCollider`](addCollider.md), and the reports drained by [`drainEvents`](drainEvents.md).

[`setActiveEvents`](setActiveEvents.md) · [`addCollider`](addCollider.md) · [`drainEvents`](drainEvents.md) · [`getCollider`](getCollider.md) · [`setSensor`](setSensor.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L127`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L127)

<!-- END GENERATED -->
