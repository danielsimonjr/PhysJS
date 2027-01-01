[PhysJS Reference](../../index.md) / Core Catalog

# Core Catalog

<!-- BEGIN GENERATED (api-docs-gen) -->

25 public exports in category **Core Catalog**.

| Export | Kind | Description |
| --- | --- | --- |
| [`ActiveCollisionTypes`](ActiveCollisionTypes.md) | const | Rapier-compatible body-type pairs. Combine values with bitwise OR. In Rapier 0.21 ALL excludes FIXED_FIXED. EVERY_PAIR includes it. |
| [`ActiveEvents`](ActiveEvents.md) | const | Rapier-compatible event subscriptions. Either collider can request a report. |
| [`ActiveHooks`](ActiveHooks.md) | const | Subscribe either endpoint to a pair filter before the narrowphase. |
| [`BODY_FIELDS`](BODY_FIELDS.md) | const | Every body field, keyed by name. |
| [`BODY_TYPES`](BODY_TYPES.md) | const | `BODY_TYPES` is the frozen list of the four body types. Each record has a `name` and two flags, `integrates` and `dynamic`, that tell `step` |
| [`BodyTypeName`](BodyTypeName.md) | type | A body type name: one of BODY_TYPES. |
| [`COLLISION_CORES`](COLLISION_CORES.md) | const | Every collision core. |
| [`CollisionCoreName`](CollisionCoreName.md) | type | A collision core name: one of COLLISION_CORES. |
| [`COMBINE_RULES`](COMBINE_RULES.md) | const | Explicit combination rules in ascending precedence when two choices differ. |
| [`CombineRule`](CombineRule.md) | type | Rule for combining the material properties of a contact pair. |
| [`EVENT_TYPES`](EVENT_TYPES.md) | const | Every event type, in the order `step` queues them. |
| [`INTEGRATOR_CATALOG`](INTEGRATOR_CATALOG.md) | const | Every integrator. Semi-implicit Euler updates velocity first, then position with the new velocity; the orientation turns by the exponential  |
| [`IntegratorName`](IntegratorName.md) | type | An integrator name: one of INTEGRATOR_CATALOG. |
| [`JOINT_TYPES`](JOINT_TYPES.md) | const | Every joint type. |
| [`JointAxesMask`](JointAxesMask.md) | const | Bitwise OR selects the locked degrees of freedom in a generic joint. |
| [`JointAxis`](JointAxis.md) | type | Axis identifier for a joint constraint. |
| [`JointEventName`](JointEventName.md) | type | Names of the events about one joint. |
| [`JointTypeName`](JointTypeName.md) | type | A joint type name. |
| [`MATERIAL_FIELDS`](MATERIAL_FIELDS.md) | const | Every material field, keyed by its `ColliderDescriptor` name. |
| [`MaterialFieldName`](MaterialFieldName.md) | type | A material field name. |
| [`QueryFilterFlags`](QueryFilterFlags.md) | const | Rapier-compatible exclusions for scene queries. Combine with bitwise OR. |
| [`SHAPES`](SHAPES.md) | const | *Unverified: no doc comment* |
| [`ShapeType`](ShapeType.md) | type | A shape type name: one of SHAPES. |
| [`SolverFlags`](SolverFlags.md) | const | A zero response keeps the contact for events and omits the solver rows. |
| [`VALUE_RULES`](VALUE_RULES.md) | const | Every ValueRule, keyed by name. |

<!-- END GENERATED -->
