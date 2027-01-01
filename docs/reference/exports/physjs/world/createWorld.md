[PhysJS Reference](../../index.md) / [World](index.md) / createWorld

# createWorld

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/create-world.ts:134`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/create-world.ts#L134)

**Usage**

```ts
createWorld(options)
```

Creates an empty PhysJS simulation world, resolving dimensions, gravity, integrator, and solver settings against package defaults and MathTS standard gravity.

## Import

```ts
import { createWorld } from '@danielsimonjr/physjs';
```

## Details

- Validates option keys strictly and rejects unknown top-level or solver keys.
- Supports 2-D and 3-D worlds (dims: 2 or 3); gravity is stored as a 3-component vector in world coordinates.
- Defaults to the 'semi-implicit-euler' integrator and 'sweep' broadphase unless overridden in options.solver.

### TypeScript signatures

```ts
function createWorld(options: WorldOptions): World
```

## Examples

### Create a 2-D World

Initialize a 2-D world with standard downward gravity and inspect the resolved configuration.

**In[1]:=**
```ts
import { createWorld } from '@danielsimonjr/physjs';

const w = createWorld({ dims: 2, gravity: [0, -9.81] });
({ dims: w.dims, gravity: Array.from(w.gravity), integrator: w.integrator });
```
**Out[1]=**
```text
{"dims":2,"gravity":[0,-9.81,0],"integrator":"semi-implicit-euler"}
```

## See Also

[`addBody`](addBody.md) · [`applyForce`](../dynamics/applyForce.md) · [`WORLD_DEFAULTS`](../core-configuration/WORLD_DEFAULTS.md) · [`World`](../core-types/World.md) · [`WorldOptions`](../core-types/WorldOptions.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/create-world.ts#L134`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/create-world.ts#L134)

<!-- END GENERATED -->
