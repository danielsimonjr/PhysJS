---
'@danielsimonjr/physjs': minor
'@danielsimonjr/physjs-core': minor
---

Add per-collider Chrono Smooth Contact (SMC) material properties (`youngModulus`, `poissonRatio`, `adhesion`) and world SMC options (`contactForceModel: 'hertz' | 'hooke' | 'flores'`, `tangentialDisplacementModel: 'none' | 'oneStep' | 'multiStep'`, `adhesionModel: 'constant' | 'dmt'`, `characteristicImpactVelocity`, `characteristicRadius`) with Hertz/Hooke/Flores normal laws, Tsuji/Flores viscoelastic damping, constant/DMT adhesion, and persistent Mindlin tangential elastic stick-slip history.
