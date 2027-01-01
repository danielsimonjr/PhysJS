[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2Definition

# ros2Definition

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/mcap.ts:77`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/ros2/mcap.ts#L77)

**Usage**

```ts
ros2Definition(type)
```

`ros2Definition(type)` returns the self-contained ROS 2 `.msg` schema definition string for `type` with all transitive nested message definitions appended after `===...===` `MSG:` separators, suitable for MCAP schema records and Foxglove WebSocket advertisements.

## Import

```ts
import { ros2Definition } from '@danielsimonjr/physjs';
```

## Details

- `type` accepts any supported `Ros2Type` string (such as `'sensor_msgs/msg/Imu'`, `'tf2_msgs/msg/TFMessage'`, `'nav_msgs/msg/Odometry'`, `'geometry_msgs/msg/Twist'`, or `'chrono_ros_interfaces/msg/Body'`). Internally strips `'/msg/'` to `'/'` before looking up the canonical definition table.
- Throws a `RangeError` (`'unsupported ROS 2 type'`) if `type` is not in the built-in ROS 2 message definition table.
- Traverses nested message field types breadth-first, appending each transitive dependency at most once using the standard 80-character `'='` delimiter line followed by `'MSG: <pkg>/<Name>'` and its field lines.
- Quaternion fields in emitted schemas follow the ROS 2 `geometry_msgs/Quaternion` layout (`float64 x`, `float64 y`, `float64 z`, `float64 w`), distinct from PhysJS's internal `[w, x, y, z]` order.

### TypeScript signatures

```ts
function ros2Definition(type: Ros2Type): string
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { ros2Definition } from '@danielsimonjr/physjs';
```

### Basic Examples

Retrieve the self-contained ROS 2 schema for `rosgraph_msgs/msg/Clock`, including its transitive `builtin_interfaces/Time` definition.

**In[1]:=**
```ts
const def = ros2Definition('rosgraph_msgs/msg/Clock');
const sep = '='.repeat(80);
assert.ok(def.startsWith('builtin_interfaces/Time clock\n'));
assert.ok(def.includes(sep + '\nMSG: builtin_interfaces/Time\nint32 sec\nuint32 nanosec\n'));
const sections = def.split(sep).length;
assert.equal(sections, 2);
console.log(sections, def.includes('MSG: builtin_interfaces/Time'));
```
**Out[1]=**
```text
2 true
```

### Scope

Inspect transitive dependencies of `nav_msgs/msg/Odometry`, verifying `geometry_msgs/Quaternion` declares `x`, `y`, `z`, `w` order.

**In[2]:=**
```ts
const def = ros2Definition('nav_msgs/msg/Odometry');
assert.ok(def.includes('MSG: std_msgs/Header'));
assert.ok(def.includes('MSG: geometry_msgs/Quaternion\nfloat64 x\nfloat64 y\nfloat64 z\nfloat64 w'));
assert.ok(def.includes('MSG: builtin_interfaces/Time'));
const msgCount = (def.match(/^MSG: /gm) ?? []).length;
assert.equal(msgCount, 9);
console.log(msgCount, def.includes('MSG: geometry_msgs/Quaternion'));
```
**Out[2]=**
```text
9 true
```

### Properties and Relations

Each nested dependency appears at most once even when referenced by multiple fields (such as `geometry_msgs/Vector3` inside `geometry_msgs/Twist`).

**In[3]:=**
```ts
const def = ros2Definition('geometry_msgs/msg/Twist');
const matches = def.match(/MSG: geometry_msgs\/Vector3/g) ?? [];
assert.equal(matches.length, 1);
console.log(matches.length);
```
**Out[3]=**
```text
1
```

### Possible Issues

Requesting an unsupported or misspelled ROS 2 message type throws a `RangeError`.

**In[4]:=**
```ts
let threw = false;
try {
  ros2Definition('std_msgs/msg/NonExistent');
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

See [`streamRos2Mcap`](streamRos2Mcap.md), [`encodeRos2Mcap`](encodeRos2Mcap.md), [`createRos2Bridge`](createRos2Bridge.md), and [`validateRos2Topic`](validateRos2Topic.md).

[`streamRos2Mcap`](streamRos2Mcap.md) · [`encodeRos2Mcap`](encodeRos2Mcap.md) · [`createRos2Bridge`](createRos2Bridge.md) · [`validateRos2Topic`](validateRos2Topic.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/mcap.ts#L77`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/ros2/mcap.ts#L77)

<!-- END GENERATED -->
