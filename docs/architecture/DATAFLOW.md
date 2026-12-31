# Data flow

## One call to step

[step.ts](../../functions/src/world/step.ts) coordinates detection, constraint solving and publication of results.
The sequence below follows a synchronous step without extra island substeps.

```mermaid
sequenceDiagram
  participant App as Caller
  participant Step as stepWithPhases
  participant Contact as Contact detection
  participant Solver as Constraint solver
  App->>Step: step(world, dt, hooks)
  Step->>Contact: plan and evaluate contacts
  Contact-->>Step: manifolds
  Step->>Step: start targets, apply springs, update velocity
  Step->>Solver: prepareConstraints
  Solver-->>Step: batch
  Step->>Solver: solveRows(batch)
  Step->>Step: finish integration and advance time
  Step-->>App: postSolve and profile callbacks when supplied
```

1. The [contact planner](../../functions/src/collision/contacts.ts) prepares candidate tests.
2. The step applies the optional filter to detected manifolds.
3. The velocity phase runs after target setup and spring loads.
4. The step updates touching pairs and prepares constraints for the solver.
5. The solver corrects velocities before the position phase runs.
6. The finish phase updates targets, hinge angles and sleep state.
7. The step clears accumulators for enabled bodies and advances `world.time` and `world.steps`.
8. The reporting function delivers requested results.

## When a body requests extra iterations

The [island scheduler](../../functions/src/world/island-step.ts) groups dynamic bodies connected by contacts or joints.
A shared static support does not connect two groups.
Each group takes one substep plus the largest `additionalSolverIterations` value in the group.
For example, two connected bodies with values of 1 and 3 both take four substeps.

The coordinator runs groups with the same rate together on a private copy of the world.
After the solve, the coordinator copies the result to the caller's world before delivering the reports.

## Events between steps

[updateTouching](../../functions/src/world/events.ts) compares the current touching pairs with the previous set.
A point with nonnegative depth counts as touching.
A point inside only the contact margin does not count.
Sensors produce sensor events. Other pairs produce contact events.
Calling `drainEvents(world)` removes the queued entries and returns them to the caller.

## Which sensor reading do you need?

[Sensor observations](../../functions/src/world/observations.ts) distinguish the last detection pass from the current poses.
Use `getSensorOverlaps(world, sensor)` to read the visitors from the last pass.
After moving a body, use `querySensorOverlaps(world, sensor, filter)` to test the new poses.
Supply the same filter as the step to keep the same application exclusions.

## Save and restore

[Snapshot writing](../../functions/src/world/snapshot.ts) encodes the header before the state.
Restore checks the header against the destination world and rejects trailing bytes.
After decoding, restore clears the old targets and locks before applying the saved fields.
For portable initial conditions, use [the scenario format](../design/SCENARIOS.md).

## Verification

| Claim | Value | Source |
| --- | ---: | --- |
| totalFunctions | generated | dependency-graph.json |
| totalTypeOnlyImports | generated | dependency-graph.json |
