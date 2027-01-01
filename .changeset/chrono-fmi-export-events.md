---
'@danielsimonjr/physjs': minor
---

Add event-bearing FMI 3.0 Model Exchange export (`exportFmi3ModelExchange`) with `<EventIndicator>` XML generation, `getEventIndicators`, `updateDiscreteStates`, and `completedIntegratorStep`, supporting rigid contacts with restitution, Zeno arrest, resting contact, and Coulomb sticking/sliding/rolling friction, 2D/3D axis locks, bilateral rigid joints (`fixed`, `revolute`, `hinge`, `prismatic`, `cylindrical`, `spherical`, `distance`, `rope`, `spring`, `planar`, `pointOnLine`, `pointOnPlane`, `universal`, `screw`, `filter`), joint limits/stops, reduced multibody scalar link `limits`, and atomic discrete-mode FMU state snapshots.
