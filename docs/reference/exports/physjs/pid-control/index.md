[PhysJS Reference](../../index.md) / PID Control

# PID Control

<!-- BEGIN GENERATED (api-docs-gen) -->

11 public exports in category **PID Control**.

| Export | Kind | Description |
| --- | --- | --- |
| [`applyPidCorrection`](applyPidCorrection.md) | function | Sample once, accumulate error and add the correction to the current velocities. |
| [`createPidController`](createPidController.md) | function | One controller per body. Its plain data can be checkpointed alongside the world. |
| [`PidAxis`](PidAxis.md) | type | Axes available to the PID controller. |
| [`PidController`](PidController.md) | interface | Controller state including accumulated errors. |
| [`pidCorrection`](pidCorrection.md) | function | Sample once and accumulate error without changing the body. |
| [`PidGains`](PidGains.md) | interface | Proportional, integral and derivative gains. |
| [`PidOptions`](PidOptions.md) | interface | Configuration of the PID controller. |
| [`PidTarget`](PidTarget.md) | interface | Desired state for feedback control. |
| [`resetPidIntegrals`](resetPidIntegrals.md) | function | Clear accumulated integral errors. |
| [`setPidAxes`](setPidAxes.md) | function | Select the axes that the controller drives. |
| [`setPidGains`](setPidGains.md) | function | Replace gains and caps on the selected axes, preserving the integral. |

<!-- END GENERATED -->
