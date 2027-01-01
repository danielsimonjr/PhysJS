[PhysJS Reference](../../index.md) / PID Control

# PID Control

<!-- BEGIN GENERATED (api-docs-gen) -->

11 public exports in category **PID Control**.

| Export | Kind | Description |
| --- | --- | --- |
| [`applyPidCorrection`](applyPidCorrection.md) | function | `applyPidCorrection(world, controller, target, dt)` computes the PID velocity correction for `controller.body`, updates `controller.integral |
| [`createPidController`](createPidController.md) | function | `createPidController(world, body, options)` creates a world-frame pose and velocity PID controller bound to dynamic body `body` in `world`. |
| [`PidAxis`](PidAxis.md) | type | Axes available to the PID controller. |
| [`PidController`](PidController.md) | interface | Controller state including accumulated errors. |
| [`pidCorrection`](pidCorrection.md) | function | `pidCorrection(world, controller, target, dt)` samples the world-frame pose and velocity error of `controller.body`, updates `controller.int |
| [`PidGains`](PidGains.md) | interface | Proportional, integral and derivative gains. |
| [`PidOptions`](PidOptions.md) | interface | Configuration of the PID controller. |
| [`PidTarget`](PidTarget.md) | interface | Desired state for feedback control. |
| [`resetPidIntegrals`](resetPidIntegrals.md) | function | `resetPidIntegrals(controller, selected?)` zeroes the accumulated integral errors in `controller.integral` for the `selected` axes, or for a |
| [`setPidAxes`](setPidAxes.md) | function | `setPidAxes(controller, enabled)` replaces `controller.axes` in place with a validated copy of the active PID axis list. |
| [`setPidGains`](setPidGains.md) | function | `setPidGains(controller, settings, selected?)` replaces the PID gains and optional caps on the `selected` axes of `controller` (or all axes  |

<!-- END GENERATED -->
