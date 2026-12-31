---
'@danielsimonjr/physjs': minor
---

Generalize thermal conduction (`createThermal` / `createSparseThermal`) to 10-node quadratic tetrahedra (`tet10`), 8-node and 20-node hexahedra (`hex8`, `hex20`), and 1D axial `truss` elements with positive-definite HRZ lumping, consistent capacity matrices, and `tri6`/`quad4`/`quad8`/end-cap boundaries; generalize thermoelasticity (`thermalExpansionLoad`, `thermoelasticStress`, `solveThermoelastic`, `stepThermoelastic`) across all of those element families, add Gough–Joule dissipation (`thermoelasticDissipation`) and Aitken-accelerated two-way coupling, and add `thermoelastic` / `sparse-thermoelastic` continuum scenario factories.
