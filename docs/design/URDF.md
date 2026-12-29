# URDF rigid-link import

`importUrdf` accepts a parsed XML document and returns a loaded 3D scenario. The [pendulum example](../../examples/arm.urdf) has a stationary base, a hinge and a box-shaped arm. Run the following code in a browser with the example available at the indicated path.

```ts
import { importUrdf, step, urdfLinkPose, serializeScenario } from '@danielsimonjr/physjs';

const response = await fetch('/examples/arm.urdf');
const doc = new DOMParser().parseFromString(await response.text(), 'application/xml');
const robot = importUrdf(doc);
for (let i = 0; i < 60; i++) step(robot.world, 1 / 120);
console.log(urdfLinkPose(robot, 'arm'));
const initialYaml = serializeScenario(robot.scenario, 'yaml');
```

XML parsing belongs to the caller. In other environments provide a compatible document with `documentElement` and element nodes implementing `nodeType`, `nodeName`, `childNodes` and `getAttribute`. Configure the parser to reject external entities. PhysJS loads no external resources.

## Coordinate and inertia conventions

- Link names become instance and body keys. Joint names become joint keys. The importer resolves a single connected tree independently of element order. Each joint starts at zero displacement.
- Lengths are metres, masses are kilograms and angles are radians. The importer retains authored coordinates. Gravity defaults to MathTS standard gravity along negative Z. Override with `{ gravity: [gx, gy, gz] }`.
- Origins use XYZ translation and fixed-axis roll, pitch and yaw. Joint axes are specified in the joint frame. The default axis is local +X.
- The root is static by default. Pass `{ fixedBase: false }` for a floating base. Each dynamic link needs positive mass and a valid positive-definite symmetric inertia tensor about its centre of mass. MathTS diagonalizes the tensor, and the importer transforms each collider and joint into the corresponding principal frame.
- Use `urdfLinkPose(robot, name)` to recover the authored frame from the current principal body pose. The returned position is in world coordinates and its rotation is a wxyz quaternion. `robot.linkFrames` holds the fixed local offsets for rendering. PhysJS derives no mass from imported collision geometry.

## Coverage

| URDF input | PhysJS representation |
| --- | --- |
| Fixed | Fixed joint |
| Revolute | Hinge with required lower and upper stops strictly inside ±π |
| Continuous | Hinge without angular stops |
| Prismatic | Slider with required lower and upper stops |
| Box, sphere | Native solid collider |
| Capsule extension | Native capsule aligned with the authored local Z axis |
| Cylinder | Circular cylinder by default. Set `cylinderSides` to request an inscribed polygonal hull. |

Velocity and effort ratings, when present, appear in `robot.ratings` for controllers. The passive solver enforces the position stops. Applications must enforce actuator speed and effort commands. The scenario export contains physics state and joint descriptors. Retain the separate frame and actuator maps for URDF-specific lookup.

Visuals and materials are ignored. Unsupported constructs such as mesh collision geometry, planar and floating joint elements, mimic joints, joint dynamics, transmissions and simulator-specific extensions raise errors. The importer does not expand Xacro or load a controller.
