---
'@danielsimonjr/physjs': minor
---

Add GNSS satellite signal simulation (`createWalkerConstellation`, `propagateSatelliteEcef`, `readGnssSignal` with Keplerian ephemeris, raycast occlusion/NLOS, ionosphere, troposphere, multipath, DOP metrics and 4-state WLS fix) and local magnetic interference (`worldMagneticAnomalyField`, `applyMagneticInterference`, `compensateMagnetometer` covering hard/soft iron, world and body-attached magnetic dipoles, and vehicle currents), integrated into `readMagnetometer`, `readGeomagneticField` and `createSensorManager`.
