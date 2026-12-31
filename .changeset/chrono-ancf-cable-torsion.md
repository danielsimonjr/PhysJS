---
'@danielsimonjr/physjs': minor
---

Add optional 7-DOF Saint-Venant torsion to ANCF cables (`shear`, `torsion`, `polarInertia`, `torsionDamp`, `lineTorque`, nodal `twist` and `rotaryInertia`, `dofsPerNode: 6 | 7`, `ancfCablePointTorque`, torsional fields on `ancfCableResponse`/`ancfCableSection`, and optional `twist` targets on `AncfCableFrame`), preserving exact 6-DOF layout and behavior when omitted.
