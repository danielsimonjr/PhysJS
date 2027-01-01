[PhysJS Reference](../../index.md) / Continuum

# Continuum

<!-- BEGIN GENERATED (api-docs-gen) -->

782 public exports in category **Continuum**.

| Export | Kind | Description |
| --- | --- | --- |
| [`AdaptiveMethod`](AdaptiveMethod.md) | type | Integration method for an adaptive step. |
| [`AdaptiveModel`](AdaptiveModel.md) | type | Model that supports adaptive time steps. |
| [`AdaptiveStepError`](AdaptiveStepError.md) | class | `new AdaptiveStepError(report, cause?)` is the error that `stepAdaptive` throws when it cannot cover the time interval within its limits. It |
| [`AdaptiveStepOptions`](AdaptiveStepOptions.md) | interface | Error and step controls for adaptive integration. |
| [`AdaptiveStepReport`](AdaptiveStepReport.md) | interface | Outcome of an adaptive integration step. |
| [`addSoftBody`](addSoftBody.md) | function | Validate the complete lattice before inserting any particle into the world. |
| [`addSoftBodyForce`](addSoftBodyForce.md) | function | Add a persistent force in N, either total over mobile mass or per mobile particle. |
| [`addSoftCluster`](addSoftCluster.md) | function | A cluster adds no mass. Shape matching is optional. Different clusters can share particles. |
| [`addSoftClusterJoint`](addSoftClusterJoint.md) | function | Attach a cluster to a rigid body or a second cluster. |
| [`addSoftClusterMesh`](addSoftClusterMesh.md) | function | Bind in cluster-local rest coordinates. Direct bindings use parent particle IDs. |
| [`addSoftClusterProxy`](addSoftClusterProxy.md) | function | Add a massless world handle for the cluster. Advance its lattice with the soft stepper. |
| [`addSoftParticleForce`](addSoftParticleForce.md) | function | Add a persistent force in N to a free particle. |
| [`AncfBeam`](AncfBeam.md) | interface | *Unverified: no doc comment* |
| [`AncfBeamDefinition`](AncfBeamDefinition.md) | type | *Unverified: no doc comment* |
| [`AncfBeamElement`](AncfBeamElement.md) | interface | *Unverified: no doc comment* |
| [`AncfBeamInput`](AncfBeamInput.md) | type | *Unverified: no doc comment* |
| [`AncfBeamLayer`](AncfBeamLayer.md) | type | Material, density and thickness in metres for one perfectly bonded ply. |
| [`ancfBeamLayerPoint`](ancfBeamLayerPoint.md) | function | Query a layer by zero-based index from the negative Z face. The local zeta ranges from -1 at its lower face to 1 at its upper face. |
| [`AncfBeamLayerState`](AncfBeamLayerState.md) | interface | *Unverified: no doc comment* |
| [`AncfBeamMember`](AncfBeamMember.md) | interface | Constitutive aliases refer to the layer at the section center. |
| [`ancfBeamModes`](ancfBeamModes.md) | function | Undamped normal modes about the current configuration. |
| [`ancfBeamMoment`](ancfBeamMoment.md) | function | Moment about the current node position from the generalized gradient loads. Pass model.reaction to read a support moment. |
| [`AncfBeamNode`](AncfBeamNode.md) | interface | Position and three initial material gradients, all in world axes. |
| [`AncfBeamOptions`](AncfBeamOptions.md) | interface | *Unverified: no doc comment* |
| [`AncfBeamOrthotropy`](AncfBeamOrthotropy.md) | interface | Nine engineering constants. Moduli are in Pa. Under uniaxial stress in direction i, poisson_ij is minus the strain in j divided by that in i |
| [`ancfBeamPoint`](ancfBeamPoint.md) | function | Position and material tensors at fraction t in [0,1] and normalized transverse coordinates eta and zeta in [-1,1]. Stress is second Piola in |
| [`ancfBeamPointLoad`](ancfBeamPointLoad.md) | function | Generalized load from a concentrated world force on the reference material point, including its lever arm about the centerline. |
| [`ancfBeamResponse`](ancfBeamResponse.md) | function | Compute energies, internal force and independent position and rate derivatives. |
| [`ancfBeamSection`](ancfBeamSection.md) | function | World section force and moment on a positive-X cut about the current centerline. Integrates full point stresses in each layer. |
| [`AncfBrick`](AncfBrick.md) | type | *Unverified: no doc comment* |
| [`AncfBrickBoundary`](AncfBrickBoundary.md) | interface | *Unverified: no doc comment* |
| [`AncfBrickCell`](AncfBrickCell.md) | interface | *Unverified: no doc comment* |
| [`AncfBrickElement`](AncfBrickElement.md) | type | *Unverified: no doc comment* |
| [`ancfBrickFace`](ancfBrickFace.md) | function | Index in elements, followerPressure and the contact and surface load lists. An interior interface has no exposed face and returns undefined. |
| [`AncfBrickNode`](AncfBrickNode.md) | type | *Unverified: no doc comment* |
| [`AncfBrickOptions`](AncfBrickOptions.md) | interface | *Unverified: no doc comment* |
| [`ancfBrickPoint`](ancfBrickPoint.md) | function | Query a 3843 volume point in normalized coordinates in [-1,1]³. referenceJacobian is the reference volume per unit normalized volume. |
| [`ancfBrickPointLoad`](ancfBrickPointLoad.md) | function | Apply a world force and optional spatial couple by virtual translation and half the spatial curl at a material point in the current configur |
| [`AncfCable`](AncfCable.md) | interface | Cubic cable with consistent inertia. State vectors have six entries per node (position xyz, slope xyz), or seven (plus twist angle) when tor |
| [`AncfCableBinding`](AncfCableBinding.md) | interface | *Unverified: no doc comment* |
| [`AncfCableCandidate`](AncfCableCandidate.md) | interface | *Unverified: no doc comment* |
| [`AncfCableContact`](AncfCableContact.md) | interface | Penalty parameters for a cable with a circular collision envelope. |
| [`AncfCableContactMode`](AncfCableContactMode.md) | type | *Unverified: no doc comment* |
| [`AncfCableContactPoint`](AncfCableContactPoint.md) | interface | *Unverified: no doc comment* |
| [`AncfCableContactReport`](AncfCableContactReport.md) | interface | *Unverified: no doc comment* |
| [`AncfCableContactSide`](AncfCableContactSide.md) | interface | *Unverified: no doc comment* |
| [`AncfCableCoupling`](AncfCableCoupling.md) | interface | *Unverified: no doc comment* |
| [`AncfCableCouplingOptions`](AncfCableCouplingOptions.md) | interface | *Unverified: no doc comment* |
| [`AncfCableCouplingReport`](AncfCableCouplingReport.md) | interface | *Unverified: no doc comment* |
| [`AncfCableDiscovery`](AncfCableDiscovery.md) | interface | *Unverified: no doc comment* |
| [`AncfCableElement`](AncfCableElement.md) | interface | *Unverified: no doc comment* |
| [`AncfCableFrame`](AncfCableFrame.md) | interface | Absolute attachment targets. Any subset of position, direction and twist (7-DOF) may be specified. Parallelism leaves the magnitude of the m |
| [`AncfCableFrameBinding`](AncfCableFrameBinding.md) | interface | Bind components in the original authored body frame. Omitted coordinates are captured from the current pose of the node and the rigid body. |
| [`AncfCableFrameReaction`](AncfCableFrameReaction.md) | interface | Loads exerted on the cable, in world coordinates. |
| [`ancfCableFrameReactions`](ancfCableFrameReactions.md) | function | Read reactions after a successful equilibrium solve or step, in frame order. |
| [`AncfCableGuide`](AncfCableGuide.md) | type | A line permits motion along its axis. A plane permits motion perpendicular to its normal. Both pass through the frame's position. |
| [`AncfCableHinge`](AncfCableHinge.md) | interface | A group of coincident nodes. The first receives any position support. Other nodes have the same position and independent slopes. |
| [`AncfCableHingeReaction`](AncfCableHingeReaction.md) | interface | One link from a hinge's first node to another branch. Forces on the two branches are in N, in world axes. |
| [`ancfCableHingeReactions`](ancfCableHingeReactions.md) | function | Read one row per branch pair after a converged step or static solve. The joint has no intrinsic moment and permits independent rotations. |
| [`AncfCableLineContact`](AncfCableLineContact.md) | interface | Distributed line contact. Stiffness and damping are per metre of unstretched length. Explicit pairs use point coefficients. |
| [`AncfCableLineOptions`](AncfCableLineOptions.md) | interface | Integrate twice with half weights. Each source interval has two Gauss stations. Topology is always based on the complete network. |
| [`AncfCableLineReport`](AncfCableLineReport.md) | interface | *Unverified: no doc comment* |
| [`AncfCableLinkReaction`](AncfCableLinkReaction.md) | interface | *Unverified: no doc comment* |
| [`AncfCableNode`](AncfCableNode.md) | interface | One six- or seven-coordinate ANCF node. Adjacent elements share their material slope (and twist in 7-DOF mode). |
| [`AncfCableOptions`](AncfCableOptions.md) | interface | *Unverified: no doc comment* |
| [`AncfCablePair`](AncfCablePair.md) | interface | One nearest crossing between two nonadjacent sets of element indices. |
| [`AncfCablePairPoint`](AncfCablePairPoint.md) | interface | *Unverified: no doc comment* |
| [`AncfCablePairReport`](AncfCablePairReport.md) | interface | *Unverified: no doc comment* |
| [`ancfCablePointLoad`](ancfCablePointLoad.md) | function | Generalized nodal load doing the work of a world point force at fraction t. |
| [`ancfCablePointTorque`](ancfCablePointTorque.md) | function | Generalized nodal load doing the work of an axial point torque (N m) at fraction t on a 7-DOF torsional cable. |
| [`AncfCableReference`](AncfCableReference.md) | type | The straight reference supports prestrain. Initial strain is objective. The Chrono force offset is fixed in world axes and intended for comp |
| [`ancfCableResponse`](ancfCableResponse.md) | function | Evaluate internal forces, energy and independent position and velocity tangents without updating the model. Excludes global mass damping. |
| [`ancfCableSection`](ancfCableSection.md) | function | Section state at fraction t of the element's material length, from node A to B. |
| [`AncfCableSelfContact`](AncfCableSelfContact.md) | interface | *Unverified: no doc comment* |
| [`AncfCableSphere`](AncfCableSphere.md) | interface | One contact per sphere against its nearest selected span, including shared nodes. |
| [`AncfCableSpring`](AncfCableSpring.md) | interface | *Unverified: no doc comment* |
| [`ancfCableSpringForces`](ancfCableSpringForces.md) | function | Evaluate just the spring loads and energy at the current position and velocity, without mutating the cable. |
| [`AncfCableSpringPoint`](AncfCableSpringPoint.md) | type | A node, a material fraction along a span, or a stationary world point. |
| [`AncfCableSpringResult`](AncfCableSpringResult.md) | interface | Signed tension is positive in extension, negative in compression. Point loads act on the endpoints in world coordinates. |
| [`AncfLayeredBeamElement`](AncfLayeredBeamElement.md) | interface | Plies stack along reference Z. Height is the sum of their thicknesses. |
| [`AncfOrthotropicBeamElement`](AncfOrthotropicBeamElement.md) | interface | Orthotropic alternative to the isotropic Young modulus and Poisson ratio. |
| [`AncfQuadraticBeamNode`](AncfQuadraticBeamNode.md) | interface | Nine coordinates: position followed by the Y and Z directors. The centerline tangent is interpolated from the three positions. |
| [`AncfQuadraticBeamOptions`](AncfQuadraticBeamOptions.md) | interface | *Unverified: no doc comment* |
| [`AncfShell`](AncfShell.md) | interface | *Unverified: no doc comment* |
| [`AncfShell3423Node`](AncfShell3423Node.md) | interface | *Unverified: no doc comment* |
| [`AncfShell3423Options`](AncfShell3423Options.md) | interface | *Unverified: no doc comment* |
| [`AncfShell3833Node`](AncfShell3833Node.md) | interface | Position, thickness gradient and second thickness derivative in world axes. |
| [`AncfShell3833Options`](AncfShell3833Options.md) | interface | *Unverified: no doc comment* |
| [`AncfShellBinding`](AncfShellBinding.md) | interface | *Unverified: no doc comment* |
| [`AncfShellBodyImpulse`](AncfShellBodyImpulse.md) | interface | *Unverified: no doc comment* |
| [`AncfShellContactPoint`](AncfShellContactPoint.md) | interface | *Unverified: no doc comment* |
| [`ancfShellContactResponse`](ancfShellContactResponse.md) | function | Combined shell and probe contact load. Passing a time step enables friction and damping and differentiates with dv = du/dt. |
| [`AncfShellCoupling`](AncfShellCoupling.md) | interface | *Unverified: no doc comment* |
| [`AncfShellCouplingOptions`](AncfShellCouplingOptions.md) | interface | *Unverified: no doc comment* |
| [`AncfShellCouplingReport`](AncfShellCouplingReport.md) | interface | *Unverified: no doc comment* |
| [`AncfShellElement`](AncfShellElement.md) | interface | *Unverified: no doc comment* |
| [`AncfShellGeometry`](AncfShellGeometry.md) | type | *Unverified: no doc comment* |
| [`AncfShellImpactError`](AncfShellImpactError.md) | class | `new AncfShellImpactError(reason, accepted, rejected, elapsed, cause?)` is the error that `stepAdaptiveCoupledAncfShell` throws when it cann |
| [`AncfShellImpactEvent`](AncfShellImpactEvent.md) | interface | *Unverified: no doc comment* |
| [`AncfShellImpactOptions`](AncfShellImpactOptions.md) | interface | Fixed-step coupling settings plus bounds for adaptive impact localization. |
| [`AncfShellImpactReport`](AncfShellImpactReport.md) | interface | *Unverified: no doc comment* |
| [`AncfShellInput`](AncfShellInput.md) | type | *Unverified: no doc comment* |
| [`AncfShellLayer`](AncfShellLayer.md) | type | Isotropic or orthotropic three-dimensional elastic ply. |
| [`ancfShellLayerPoint`](ancfShellLayerPoint.md) | function | Evaluate a specific ply at its own normalized thickness coordinate. |
| [`AncfShellLoadOrder`](AncfShellLoadOrder.md) | type | *Unverified: no doc comment* |
| [`ancfShellLoadResponse`](ancfShellLoadResponse.md) | function | Additional nodal forces from pressure, traction and couples, plus d(force)/du. |
| [`ancfShellModes`](ancfShellModes.md) | function | Undamped structural modes. Contact and follower-load derivatives are excluded. |
| [`ancfShellMoment`](ancfShellMoment.md) | function | Sum moments of the conjugate derivative forces about a node. |
| [`AncfShellNode`](AncfShellNode.md) | interface | Position followed by three dimensionless material derivatives, all in world axes. |
| [`AncfShellOptions`](AncfShellOptions.md) | interface | *Unverified: no doc comment* |
| [`AncfShellPanel`](AncfShellPanel.md) | interface | *Unverified: no doc comment* |
| [`AncfShellPatches`](AncfShellPatches.md) | type | *Unverified: no doc comment* |
| [`AncfShellPatchImpulse`](AncfShellPatchImpulse.md) | interface | *Unverified: no doc comment* |
| [`ancfShellPoint`](ancfShellPoint.md) | function | Evaluate a material point. Coordinates range from −1 to +1 across the entire element. At an interface the positive-Z ply supplies the stress |
| [`ancfShellPointLoad`](ancfShellPointLoad.md) | function | Work-conjugate generalized load from a concentrated world force at a material point. |
| [`ancfShellResponse`](ancfShellResponse.md) | function | Generalized resistance, position and velocity tangents and energies. |
| [`ancfShellResultant`](ancfShellResultant.md) | function | Reduce a generalized load to a world force and moment about a point. Defaults to support reactions at the current pose about the world origi |
| [`AncfShellSphere`](AncfShellSphere.md) | interface | *Unverified: no doc comment* |
| [`AncfShellSphereContact`](AncfShellSphereContact.md) | interface | *Unverified: no doc comment* |
| [`ancfShellStrainModes`](ancfShellStrainModes.md) | function | Five condensed enhanced strain coefficients and rates in a 3423 layer. |
| [`AncfShellSurfaceLoad`](AncfShellSurfaceLoad.md) | interface | Surface values are constant over the element or bilinear from its four corners. |
| [`ancfShellTiedPoint`](ancfShellTiedPoint.md) | function | Assumed natural strain and its elastic stress before enhancement, at a normalized whole-panel point in the requested 3423 material. Use ancf |
| [`appliedElectrostaticCharge`](appliedElectrostaticCharge.md) | function | External nodal charges in C before adding electrode reactions. |
| [`applySoftBodyImpulse`](applySoftBodyImpulse.md) | function | Apply a total impulse in N s, divided by mobile mass fraction. |
| [`applySoftClusterAngularImpulse`](applySoftClusterAngularImpulse.md) | function | Change orbital angular momentum in N m s without changing linear momentum. |
| [`applySoftClusterForce`](applySoftClusterForce.md) | function | Queue a world force in N for the next step, optionally at a world point. |
| [`applySoftClusterImpulse`](applySoftClusterImpulse.md) | function | Apply a world impulse in N s at a world point, defaulting to the mobile center. |
| [`applySoftClusterTorque`](applySoftClusterTorque.md) | function | Queue a world torque in N m for the next step. |
| [`applySoftImpulseAtPoint`](applySoftImpulseAtPoint.md) | function | Per-particle impulse in N s with linear distance falloff. A nonpositive radius is unbounded. |
| [`applySoftParticleImpulse`](applySoftParticleImpulse.md) | function | Apply an impulse in N s to a single free particle. |
| [`applySoftRadialImpulse`](applySoftRadialImpulse.md) | function | Radial impulse in N s. Negative magnitudes attract. A particle at the center receives none. |
| [`applySoftSkinForce`](applySoftSkinForce.md) | function | Distribute a point force in N by the transpose of the embedding map. |
| [`applySoftSkinImpulse`](applySoftSkinImpulse.md) | function | Distribute an instantaneous impulse in N s. The returned pinned share goes to supports. |
| [`applySoftVelocityChange`](applySoftVelocityChange.md) | function | Give each mobile particle the same change of velocity in m/s. |
| [`attachSoftParticle`](attachSoftParticle.md) | function | Bind a free particle at its current world position. The rigid body receives the reaction. |
| [`BeamBushingData`](BeamBushingData.md) | interface | Immutable local bushing law and its two attachment offsets. |
| [`BeamDampingStation`](BeamDampingStation.md) | interface | *Unverified: no doc comment* |
| [`BeamElement`](BeamElement.md) | interface | Beam connection. Top-level properties describe the start section. |
| [`BeamProfile`](BeamProfile.md) | interface | Reference section data and six independent elastic modes. |
| [`BeamSectionProperties`](BeamSectionProperties.md) | interface | Material, geometry and sectional centers at a beam station. |
| [`BeamSectionResult`](BeamSectionResult.md) | interface | Interpolated section at a normalized reference coordinate. All vectors except the world position are in the member axes. |
| [`BeamShear`](BeamShear.md) | interface | Both directions use the local Y,Z translation order. |
| [`BeamSliderData`](BeamSliderData.md) | interface | Sliding support data. Target and previous positions are in reference world axes. Multipliers are in the Y and Z directions of each outlet (N |
| [`BeamSpline`](BeamSpline.md) | interface | An open clamped B-spline through the element's control net. |
| [`bindSoftSkin`](bindSoftSkin.md) | function | Bind a mesh once in rest coordinates. The mesh stores no world-space vertex cache. |
| [`BoundCableFrame`](BoundCableFrame.md) | interface | *Unverified: no doc comment* |
| [`chronoHexaEASForces`](chronoHexaEASForces.md) | function | Compare the eight local resistance vectors with the raw Project Chrono 10 EAS convention at an imposed configuration. Pass the nominal axis  |
| [`closestAncfCable`](closestAncfCable.md) | function | Find the global nearest centerline point on the chosen cubic spans. |
| [`closestAncfCablePair`](closestAncfCablePair.md) | function | Nearest pair of centerline locations on two selected sets of spans. |
| [`closestAncfShell`](closestAncfShell.md) | function | Closest position on the configured contact surface without its swept radius. With no contact configuration, use the physical element midsurf |
| [`CohesiveInterface`](CohesiveInterface.md) | interface | Pair the upper face of one panel with the lower face of another. |
| [`CohesiveLaw`](CohesiveLaw.md) | interface | Resolved tensile envelope. Derived openings are in metres. |
| [`CohesivePoint`](CohesivePoint.md) | interface | State at a point on a cohesive interface. |
| [`CohesiveResponse`](CohesiveResponse.md) | interface | Computed response of a cohesive interface. |
| [`Continuum`](Continuum.md) | type | Supported continuum model instances. |
| [`ContinuumScenario`](ContinuumScenario.md) | type | Input description for a continuum model. |
| [`CorotationalStress`](CorotationalStress.md) | interface | Stress and strain diagnostics in the unrotated axes. |
| [`CosseratBeam`](CosseratBeam.md) | interface | Cosserat member, linear at one point unless a spline is requested. |
| [`CosseratDamping`](CosseratDamping.md) | interface | Material damping on strain and curvature rates in the section frame. |
| [`cosseratDampingResponse`](cosseratDampingResponse.md) | function | Evaluate linear and stiffness-proportional material damping at a single section with diagonal or coupled elastic rigidities. |
| [`CosseratDampingResponse`](CosseratDampingResponse-interface-2.md) | interface | Local viscous response per reference length. |
| [`CosseratFiber`](CosseratFiber.md) | interface | *Unverified: no doc comment* |
| [`CosseratFiberLaw`](CosseratFiberLaw.md) | interface | *Unverified: no doc comment* |
| [`CosseratFiberMaterial`](CosseratFiberMaterial.md) | interface | Local material, stresses and hardening slopes in Pa. Shear stays elastic. |
| [`cosseratFiberProperties`](cosseratFiberProperties.md) | function | Section data for a spatial member with the specified uniform mass density. Use the same mesh for elasticity and mass by spreading the return |
| [`CosseratFiberResponse`](CosseratFiberResponse.md) | interface | *Unverified: no doc comment* |
| [`CosseratFiberSection`](CosseratFiberSection.md) | interface | Mesh in the local Y,Z plane, with vertex coordinates in metres. |
| [`cosseratFiberSectionResponse`](cosseratFiberSectionResponse.md) | function | Update one independent section. Reuse its response only with the same cross section, triangle ordering, quadrature rule and materials. |
| [`CosseratHistory`](CosseratHistory.md) | interface | Signed and accumulated plastic history. Six generalized components for a resultant law or one axial component per integration fiber. |
| [`CosseratMatrix`](CosseratMatrix.md) | type | Symmetric positive definite 6 by 6 section rigidity, in the order axial, shear Y, shear Z, twist, bending Y and bending Z. |
| [`CosseratPlasticity`](CosseratPlasticity.md) | interface | Independent resultant yields, ordered N, Vy, Vz, T, My, Mz. |
| [`CosseratResponse`](CosseratResponse.md) | interface | Section response. Energies and dissipation are per undeformed length. |
| [`cosseratSectionResponse`](cosseratSectionResponse.md) | function | Update an independent section. Pass the previous response as history to continue a path. |
| [`coupleFluid`](coupleFluid.md) | function | Resolve discrete no-penetration contact between fluid particles and rigid colliders. Momentum exchange uses the rigid body's full point velo |
| [`coupleGranular`](coupleGranular.md) | function | Two-way contact coupling between granular DEM particles and rigid-body colliders. Exchanges equal-and-opposite normal, Coulomb friction and  |
| [`createAncfBeam`](createAncfBeam.md) | function | Create a dense Hermite or quadratic ANCF beam. |
| [`createAncfBrick`](createAncfBrick.md) | function | Prepare a dense fully parameterized volume mesh with automatically exposed faces. |
| [`createAncfCable`](createAncfCable.md) | function | Construct a dense nonlinear ANCF cable. |
| [`createAncfCableCoupling`](createAncfCableCoupling.md) | function | Capture each configured probe's current center in its body's authored frame. |
| [`createAncfCableFrameCoupling`](createAncfCableFrameCoupling.md) | function | Bind cable nodes to original body frames and optionally drive contact probes in the same reaction iteration. |
| [`createAncfShell`](createAncfShell.md) | function | Prepare a dense ANCF shell with consistent translational and gradient inertia. |
| [`createAncfShellCoupling`](createAncfShellCoupling.md) | function | Bind each listed massless probe by its current center. Several probes may share one body. The rigid world supplies their mass and inertia. |
| [`createContinuum`](createContinuum.md) | function | Construct the model selected by the scenario. |
| [`createElectrostatic`](createElectrostatic.md) | function | Assemble an electrostatic problem with dense group matrices. |
| [`createFinitePlastic`](createFinitePlastic.md) | function | Initialize the solid and the plastic history of its elements. |
| [`createFluid`](createFluid.md) | function | Validate the fluid options and initialize the particle state. |
| [`createFluidCoupling`](createFluidCoupling.md) | function | Compile local marker coordinates. A single body may carry multiple patches. |
| [`createFluidMarkers`](createFluidMarkers.md) | function | Generate Cartesian samples without requiring a world or a GPU. |
| [`createFrame`](createFrame.md) | function | Assemble a three-dimensional, small-displacement frame with a consistent mass matrix. |
| [`createGranular`](createGranular.md) | function | Validate the granular model and initialize the particles. |
| [`createPeridynamics`](createPeridynamics.md) | function | Three-dimensional prototype microelastic brittle material with constant influence. Silling & Askari, Computers & Structures 83 (2005), doi:1 |
| [`createPlanarBeam`](createPlanarBeam.md) | function | Initialize a planar beam from its nodes and members. |
| [`createPlastic`](createPlastic.md) | function | Initialize the dense model and its constitutive history. |
| [`createShell`](createShell.md) | function | Linear flat shell. Two-by-two Gauss integration of membrane, bending and tied shear. |
| [`createShellCoupling`](createShellCoupling.md) | function | Capture sphere probe positions and orientations relative to their bodies. |
| [`createSolid`](createSolid.md) | function | Initialize the dense solid model from its material and mesh. |
| [`createSparseAncfBeam`](createSparseAncfBeam.md) | function | Sparse version with a reduced Newton system. |
| [`createSparseAncfBrick`](createSparseAncfBrick.md) | function | Prepare a sparse 3843 mesh using consistent inertia. |
| [`createSparseAncfCable`](createSparseAncfCable.md) | function | Construct a cable whose inertia and force derivatives use sparse storage. |
| [`createSparseAncfShell`](createSparseAncfShell.md) | function | Prepare a sparse ANCF shell. |
| [`createSparseElectrostatic`](createSparseElectrostatic.md) | function | Assemble an electrostatic problem directly into CSR. |
| [`createSparseFinitePlastic`](createSparseFinitePlastic.md) | function | Initialize a sparse model for finite plastic deformation. |
| [`createSparsePlanarBeam`](createSparsePlanarBeam.md) | function | Initialize a planar frame with sparse tangent assembly. |
| [`createSparsePlastic`](createSparsePlastic.md) | function | Initialize the sparse model and its constitutive history. |
| [`createSparseSolid`](createSparseSolid.md) | function | Initialize the sparse solid model from its material and mesh. |
| [`createSparseSpatialBeam`](createSparseSpatialBeam.md) | function | Initialize the nodes and elements of a sparse spatial beam. |
| [`createSparseSpatialShell`](createSparseSpatialShell.md) | function | Initialize a sparse spatial shell from mesh and material data. |
| [`createSparseStructure`](createSparseStructure.md) | function | Assemble trusses, tetrahedra and bricks directly into a compressed sparse row matrix. |
| [`createSparseThermal`](createSparseThermal.md) | function | Assemble capacity and conductance directly into CSR matrices. |
| [`createSparseThermoelastic`](createSparseThermoelastic.md) | function | Construct a validated sparse coupled thermoelastic model. |
| [`createSparseTriangleShell`](createSparseTriangleShell.md) | function | Build a sparse rotation-free triangular shell. |
| [`createSparseWagnerFrame`](createSparseWagnerFrame.md) | function | *Unverified: no doc comment* |
| [`createSparseWarpingFrame`](createSparseWarpingFrame.md) | function | *Unverified: no doc comment* |
| [`createSpatialBeam`](createSpatialBeam.md) | function | Build the spatial beam and its nodal state. |
| [`createSpatialShell`](createSpatialShell.md) | function | Build the spatial shell and its nodal state. |
| [`createStructure`](createStructure.md) | function | Assemble the small-strain dense stiffness matrix and inertia once. |
| [`createThermal`](createThermal.md) | function | Assemble dense capacity and conductance matrices. |
| [`createThermoelastic`](createThermoelastic.md) | function | Construct a validated dense coupled thermoelastic model. |
| [`createTriangleShell`](createTriangleShell.md) | function | Build a dense rotation-free triangular shell. |
| [`createWagnerFrame`](createWagnerFrame.md) | function | `createWagnerFrame(options)` creates a beam frame that includes warping of the sections and the coupling between twist and axial stretch (th |
| [`createWarpingFrame`](createWarpingFrame.md) | function | *Unverified: no doc comment* |
| [`createWasmSoftStepper`](createWasmSoftStepper.md) | function | Compile the AssemblyScript integrator once and reuse it for coupled steps. |
| [`createWebGPUCoupledFluidStepper`](createWebGPUCoupledFluidStepper.md) | function | Compile an asynchronous two-way SPH stepper. The device computes marker reactions and fluid motion, the supplied synchronous stepper advance |
| [`createWebGPUParticleStepper`](createWebGPUParticleStepper.md) | function | Compile once per application-owned device. All substeps execute on WebGPU with a single final readback. The original state is updated only o |
| [`cutSoftBody`](cutSoftBody.md) | function | Cut across existing edges in world space. Blade endpoints count. Edges touching only at a particle or lying in the blade plane are left inta |
| [`detachSoftParticle`](detachSoftParticle.md) | function | Detach a particle and report whether the body changed. |
| [`DirectSkinOptions`](DirectSkinOptions.md) | interface | Settings for a direct skin binding. |
| [`discoverAncfCablePairs`](discoverAncfCablePairs.md) | function | Query current bounds, or swept bounds from the accepted displacement to a trial displacement, using the model's automatic contact settings. |
| [`DistributedInertia`](DistributedInertia.md) | interface | *Unverified: no doc comment* |
| [`DruckerPragerOptions`](DruckerPragerOptions.md) | interface | *Unverified: no doc comment* |
| [`DruckerPragerResponse`](DruckerPragerResponse.md) | interface | *Unverified: no doc comment* |
| [`EffectiveGranularContact`](EffectiveGranularContact.md) | interface | Effective pair material parameters between two grains, or a grain and a rigid wall (`b === undefined`). |
| [`electrodeCapacitance`](electrodeCapacitance.md) | function | Maxwell capacitance matrix in F for the driven electrodes, with all floating electrode charges and external sources held fixed. Leaves the f |
| [`Electrostatic`](Electrostatic.md) | interface | Constrained finite-element system. Only the source and drive arrays should be edited between solves. |
| [`ElectrostaticElectrode`](ElectrostaticElectrode.md) | type | Ideal equipotential group. Specify voltage (V), or total conductor charge (C) for a floating group. |
| [`ElectrostaticElement`](ElectrostaticElement.md) | type | Linear dielectric. Supply either absolute permittivity in F/m or relative permittivity. A tensor is symmetric positive definite and expresse |
| [`electrostaticForces`](electrostaticForces.md) | function | Nodal configurational loads (N) for a deformation of the dielectric mesh. Hold world-axis dielectric properties and externally assembled nod |
| [`ElectrostaticNode`](ElectrostaticNode.md) | interface | Dielectric mesh vertex. Charges are in C and positions in m. |
| [`ElectrostaticOptions`](ElectrostaticOptions.md) | interface | Static dielectric Poisson problem. Unspecified exterior faces are insulating. |
| [`ElectrostaticReport`](ElectrostaticReport.md) | interface | Physical charge balance and conductor readings for a static field solution. |
| [`electrostaticResponse`](electrostaticResponse.md) | function | Constant electric field E (V/m), displacement D (C/m²) and stored energy (J). |
| [`ElectrostaticSurface`](ElectrostaticSurface.md) | interface | Prescribed free surface charge on one exterior face. |
| [`elementStress`](elementStress.md) | function | Recover small strain and Cauchy stress (Pa) in element order at each parametric center. |
| [`ElementStress`](ElementStress-type-2.md) | type | Stress result for a structural element. |
| [`FinitePlastic`](FinitePlastic.md) | interface | Solid with finite plastic deformation and element history. |
| [`FinitePlasticElementResponse`](FinitePlasticElementResponse.md) | interface | Trial response at the center and all quadrature points of a brick or ten-node cell. |
| [`FinitePlasticForceVolume`](FinitePlasticForceVolume.md) | type | Weight P ∇N by reference volume (default) or current volume. The latter reproduces Chrono's ANCF Hencky brick forces and is nonconservative. |
| [`FinitePlasticHistory`](FinitePlasticHistory.md) | interface | History at the center and, for bricks and ten-node cells, all quadrature points. |
| [`FinitePlasticOptions`](FinitePlasticOptions.md) | interface | Inputs for a solid model with finite plastic deformation. |
| [`FinitePlasticPointHistory`](FinitePlasticPointHistory.md) | interface | Plastic metric and internal state retained between load steps. |
| [`FinitePlasticPointResponse`](FinitePlasticPointResponse.md) | interface | Trial response and updated history of one material point. |
| [`finitePlasticResponse`](finitePlasticResponse.md) | function | Trial response from the last accepted state. This call never commits history. |
| [`FinitePlasticResponse`](FinitePlasticResponse-interface-2.md) | interface | Energy and assembled response of a finite plasticity model. |
| [`Fluid`](Fluid.md) | interface | Particle state for the fluid simulation. |
| [`FluidBoundary`](FluidBoundary.md) | interface | Attach a no-slip boundary to a body's original frame, before automatic recentering. |
| [`FluidBoundaryLoad`](FluidBoundaryLoad.md) | interface | Marker reactions on each rigid boundary at the start of a step. |
| [`FluidBounds`](FluidBounds.md) | interface | Spatial limits for fluid particles. |
| [`FluidCoupling`](FluidCoupling.md) | interface | A coupled world and one fluid domain. Acceleration estimates persist across steps. |
| [`FluidCouplingReport`](FluidCouplingReport.md) | interface | Pressure and velocity here refer to extrapolated marker values before integration. |
| [`FluidMarkerShape`](FluidMarkerShape.md) | type | Samples in the local frame of an SPH boundary. Plates face +Z, cylinders run along Z. |
| [`FluidOptions`](FluidOptions.md) | interface | Initial state and controls for a fluid model. |
| [`fluidTimeStep`](fluidTimeStep.md) | function | Acoustic and viscous timestep estimate. Strong external forces may require a shorter step. |
| [`FpmBeamElement`](FpmBeamElement.md) | interface | Two-node elastic beam with independent constitutive coupling at each end. |
| [`FpmBeamSection`](FpmBeamSection.md) | interface | Fully populated matrix (FPM) section data at a beam endpoint. |
| [`FpmFrameElement`](FpmFrameElement.md) | interface | Directional material damping in the local section axes. |
| [`FpmPlasticLaw`](FpmPlasticLaw.md) | interface | *Unverified: no doc comment* |
| [`FpmPlasticStation`](FpmPlasticStation.md) | interface | Trial return at a material station, before any global state transfer. |
| [`fpmShapeFunctions`](fpmShapeFunctions.md) | function | Local 6x12 section displacement and strain operators at t in [0,1], and interpolated 6x6 constitutive matrices. FPM members only. Apply shap |
| [`FpmSpatialElement`](FpmSpatialElement.md) | interface | FPM beam with optional distributed mass in the rotating section frames. |
| [`FpmWarpingElement`](FpmWarpingElement.md) | interface | General reference-line stiffness and inertia with a normalized, independent sectorial mode. Supply endWarping to taper that mode. |
| [`fractureSoftCell`](fractureSoftCell.md) | function | Request one tensile fracture at an intact simplex between steps. A missing tensile direction or feasible shared face leaves the mesh intact. |
| [`Frame`](Frame.md) | interface | Assembled frame system and its current state. |
| [`FrameBeamElement`](FrameBeamElement.md) | interface | Conventional frame member with a consistent kinetic interpolation. |
| [`frameEnergy`](frameEnergy.md) | function | Return kinetic and elastic energy for the current frame. |
| [`frameForces`](frameForces.md) | function | Local elastic end forces and moments minus equivalent distributed self-weight loads. |
| [`FrameInput`](FrameInput.md) | interface | Mixed conventional and fully populated sections, including directional damping. |
| [`frameModes`](frameModes.md) | function | Compute the vibration modes of the free frame coordinates. |
| [`FrameNode`](FrameNode.md) | interface | Node of a structural frame. |
| [`FrameOptions`](FrameOptions.md) | interface | Geometry, loads and constraints of a frame. |
| [`frameSection`](frameSection.md) | function | Sample the interpolated displacement, rotation, strains and elastic section forces. Use frameForces for reactions including self-weight. |
| [`getPendingSoftTears`](getPendingSoftTears.md) | function | Read a copy. Null means no requests are pending. |
| [`getSoftClusterJointControl`](getSoftClusterJointControl.md) | function | Immutable active settings. Joints without an actuated axis return an empty object. |
| [`getSoftClusterJointState`](getSoftClusterJointState.md) | function | Read an independent copy alongside a world snapshot. |
| [`getSoftClusterProxy`](getSoftClusterProxy.md) | function | The world handle for attaching ordinary colliders and joints, if present. |
| [`getSoftClusterShapeMatching`](getSoftClusterShapeMatching.md) | function | Read the coefficients of the local shape target. |
| [`grainMaterial`](grainMaterial.md) | function | Return the material parameters of grain `i`. |
| [`Granular`](Granular.md) | interface | State of a granular particle system. |
| [`GranularBoundaryLoad`](GranularBoundaryLoad.md) | interface | Reaction force and torque applied to a rigid body over a coupled granular step. |
| [`GranularCohesionModel`](GranularCohesionModel.md) | type | Adhesive pull-off model for granular DEM interactions. |
| [`GranularContactModel`](GranularContactModel.md) | type | Normal contact law for granular DEM interactions. |
| [`GranularCouplingOptions`](GranularCouplingOptions.md) | interface | Options for two-way rigid-body granular DEM coupling. |
| [`GranularCouplingReport`](GranularCouplingReport.md) | interface | Summary of a synchronized granular-rigid coupled step. |
| [`GranularMaterial`](GranularMaterial.md) | interface | Material parameters for a granular species or default granular phase. |
| [`granularNormalForce`](granularNormalForce.md) | function | Evaluate normal repulsive + adhesive forces (N) for a granular contact. `penetration > 0` indicates overlap; `-cohesionRange < penetration < |
| [`GranularOptions`](GranularOptions.md) | interface | Initial conditions and controls for granular particles. |
| [`granularResistanceTorque`](granularResistanceTorque.md) | function | Evaluate rolling and spinning resistance torque (N m) opposing `relativeSpin` (capped by the one-step stopping torque for `inverseInertia`). |
| [`granularTimeStep`](granularTimeStep.md) | function | Conservative explicit time step estimate (s) for a granular system. |
| [`hexaCurvature`](hexaCurvature.md) | function | Live views into the three curvature vectors, each containing the world xyz components of a local second derivative (1/m), its rate, and the  |
| [`HexaCurvature`](HexaCurvature-interface-2.md) | interface | Optional constraints and generalized loads on a brick's three local second derivatives, in rr, ss, tt order with world xyz components. |
| [`HexaElement`](HexaElement.md) | interface | Eight-node trilinear brick. Use the four corners of the lower face counterclockwise as seen from the upper face, then their upper partners. |
| [`hexaFaceForces`](hexaFaceForces.md) | function | Integrate a pressure (positive inward) or global traction vector over a reference face with 3×3 Gauss points (5×5 for quadratic bricks). Fac |
| [`HexaGeometry`](HexaGeometry.md) | interface | Reference geometry and integration rule of a hexahedron. |
| [`HexaPlasticHistory`](HexaPlasticHistory.md) | interface | *Unverified: no doc comment* |
| [`HexaPlasticResponse`](HexaPlasticResponse.md) | interface | *Unverified: no doc comment* |
| [`hexaPoint`](hexaPoint.md) | function | Interpolate at natural coordinates (r,s,t) in [−1,1]³. |
| [`HexaStrainResult`](HexaStrainResult.md) | interface | Dimensionless mode parameters and the local symmetric tensor added to the small strain or Green–Lagrange strain at the requested point. |
| [`HexaStrainRule`](HexaStrainRule.md) | type | Keep the enhancement in fixed reference axes (patch-consistent) or rotate the material axes with the local tangent frame as in Chrono 10. |
| [`hexaStressAt`](hexaStressAt.md) | function | Small strain and stress at hexahedral coordinates (r,s,t) in [−1,1]³. |
| [`hexaVolume`](hexaVolume.md) | function | Exact current volume in m³ on an orientation-preserving brick map. |
| [`isSoftBodyEnabled`](isSoftBodyEnabled.md) | function | Check the shared particle activation state. Partial disabling is unsupported. |
| [`isSoftBodySleeping`](isSoftBodySleeping.md) | function | True only when every mobile particle is asleep. |
| [`isSoftClusterJointLive`](isSoftClusterJointLive.md) | function | Check the registration and endpoints of a cluster joint. |
| [`isSoftClusterLive`](isSoftClusterLive.md) | function | Check that the cluster and its particle selection remain valid. |
| [`isSoftParticleDamaged`](isSoftParticleDamaged.md) | function | Whether an accepted tear damaged this particle or its source. |
| [`isSoftParticleOnSurface`](isSoftParticleOnSurface.md) | function | Whether the particle belongs to a current boundary facet. |
| [`isSoftVolumePreservationEnabled`](isSoftVolumePreservationEnabled.md) | function | Read the current global area or volume preservation mode. |
| [`isUniformHookeGranular`](isUniformHookeGranular.md) | function | Whether the granular system uses only uniform Hooke parameters supported by the WebGPU kernel. |
| [`LayeredShellElement`](LayeredShellElement.md) | interface | Shell element with a stack of material layers. |
| [`loadContinuum`](loadContinuum.md) | function | Parse a JSON or YAML scenario and construct the model. |
| [`LumpedInertia`](LumpedInertia.md) | interface | *Unverified: no doc comment* |
| [`mooneyRivlin`](mooneyRivlin.md) | function | Convert C10, C01 and bulk modulus in Pa to element fields for material: 'mooney-rivlin'. The default bulk modulus follows Chrono 10. |
| [`MooneyRivlinMaterial`](MooneyRivlinMaterial.md) | interface | Mooney–Rivlin material coefficients in Pa. |
| [`MooneyRivlinResponse`](MooneyRivlinResponse.md) | interface | Point quantities for the material metric, including any enhanced strain. |
| [`pairGranularMaterial`](pairGranularMaterial.md) | function | Combine two granular materials (or one granular material against a rigid surface). |
| [`ParticleDevice`](ParticleDevice.md) | interface | Device contract for the WebGPU particle stepper. |
| [`PeridynamicBond`](PeridynamicBond.md) | interface | Interaction between two peridynamic nodes. |
| [`PeridynamicNode`](PeridynamicNode.md) | interface | Node of a nonlocal bond model. |
| [`peridynamicResponse`](peridynamicResponse.md) | function | Current internal forces in N and energy in J, holding damage fixed. |
| [`Peridynamics`](Peridynamics.md) | interface | State of the peridynamic bond network. |
| [`PeridynamicsOptions`](PeridynamicsOptions.md) | interface | Parameters and initial geometry for the bond network. |
| [`peridynamicTimeStep`](peridynamicTimeStep.md) | function | Conservative linearized velocity Verlet step from a bound on the largest frequency. |
| [`PlanarBeam`](PlanarBeam.md) | interface | Assembled planar beam model. |
| [`PlanarBeamElement`](PlanarBeamElement.md) | interface | Connection and section data for a planar member. |
| [`PlanarBeamNode`](PlanarBeamNode.md) | interface | Node of a beam in the plane. |
| [`PlanarBeamOptions`](PlanarBeamOptions.md) | interface | Geometry, loads and controls for a planar beam. |
| [`planarBeamResponse`](planarBeamResponse.md) | function | Evaluate the current response of a planar beam. |
| [`PlanarBeamResponse`](PlanarBeamResponse-interface-2.md) | interface | Response of the planar beam at the current state. |
| [`PlanarBeamResult`](PlanarBeamResult.md) | interface | Result of a planar beam calculation. |
| [`Plastic`](Plastic.md) | interface | Dense structural model with plastic history. |
| [`PlasticElementResponse`](PlasticElementResponse.md) | type | Plastic response of one element. Bricks and quadratic tetrahedra also report each integration point. |
| [`PlasticHistory`](PlasticHistory.md) | type | Internal variables retained between plastic load steps. |
| [`PlasticMaterial`](PlasticMaterial.md) | interface | Constitutive parameters for plastic deformation. |
| [`PlasticNode`](PlasticNode.md) | interface | Mesh node for a plasticity model. |
| [`PlasticOptions`](PlasticOptions.md) | interface | Material and mesh inputs for a plasticity calculation. |
| [`plasticResponse`](plasticResponse.md) | function | Trial stress, strain, energy and tangent without advancing history. |
| [`PlasticResponse`](PlasticResponse-interface-2.md) | interface | Assembled response of the dense plasticity model. |
| [`projectSoftSkin`](projectSoftSkin.md) | function | Nearest point on the surviving skin, including its host weights and velocity. |
| [`QuadraticTetraElement`](QuadraticTetraElement.md) | interface | Ten-node isoparametric tetrahedron. Use A, B, C, D, AB, BC, CA, AD, BD, CD. |
| [`raycastSoftSkin`](raycastSoftSkin.md) | function | Closest double-sided surface crossing. A ray from inside returns the exit. |
| [`refineSoftSurface`](refineSoftSurface.md) | function | Uniformly refine segments or triangles with welded seams and stable material IDs. |
| [`ReissnerReferenceFrame`](ReissnerReferenceFrame.md) | interface | Undeformed Reissner material basis and physical shape gradients. The corner order follows the element's node list. |
| [`ReissnerResponse`](ReissnerResponse.md) | interface | Six-field resultants and strains resolved in the interpolated material triad. U and V are the reference X and Y derivatives. Vector componen |
| [`removeSoftBody`](removeSoftBody.md) | function | Remove every particle, its collider and any attached joints. |
| [`removeSoftCluster`](removeSoftCluster.md) | function | Membership is a view. Removing it leaves motion, pins and attachments intact. |
| [`removeSoftClusterJoint`](removeSoftClusterJoint.md) | function | Unregister the joint and report whether the joint was active. |
| [`removeSoftClusterMesh`](removeSoftClusterMesh.md) | function | Release a mesh slot and report whether the mesh was present. |
| [`removeSoftClusterProxy`](removeSoftClusterProxy.md) | function | Remove an owned handle with all attachments. Named scenario instances stay in the world. |
| [`resetSoftForces`](resetSoftForces.md) | function | Clear the persistent force on free particles, leaving torque and one-step loads intact. |
| [`resetSoftPlasticity`](resetSoftPlasticity.md) | function | Restore the original rest geometry of the constraints. |
| [`ResolvedGranularMaterial`](ResolvedGranularMaterial.md) | interface | Resolved per-species material parameters. |
| [`ResolvedPlasticMaterial`](ResolvedPlasticMaterial.md) | type | *Unverified: no doc comment* |
| [`restoreAncfCableCoupling`](restoreAncfCableCoupling.md) | function | Restore a trusted local checkpoint atomically on a compatible World and reference cable. Switching dense/sparse storage is supported. |
| [`restoreAncfShellCoupling`](restoreAncfShellCoupling.md) | function | Restore a trusted local snapshot into a compatible World and ANCF shell. Return the restored bindings, preserving offsets exactly across res |
| [`restoreSoftClusterJointState`](restoreSoftClusterJointState.md) | function | Restore a matching world, soft body and controls before restoring this history. Omit cache to discard the warm start while retaining winding |
| [`restoreSpatialBeam`](restoreSpatialBeam.md) | function | Restore a same-reference checkpoint atomically, allowing dense/sparse transfer. |
| [`sampleAncfCablePairs`](sampleAncfCablePairs.md) | function | Inspect both sides of active cable contact without assembling structural terms, a tangent or a sweep. A positive contactStep enables instant |
| [`sampleSoftSkin`](sampleSoftSkin.md) | function | Evaluate an element material point, combining shared host particle weights. |
| [`SectorialTaper`](SectorialTaper.md) | interface | Linear variation of mode amplitude and properties relative to unit amplitude. |
| [`separateSoftPieces`](separateSoftPieces.md) | function | Transfer disconnected components to independent owners between steps. Keep the heaviest component on the original object, breaking ties by l |
| [`serializeContinuum`](serializeContinuum.md) | function | Encode a continuum scenario for storage. |
| [`setAncfCableFrames`](setAncfCableFrames.md) | function | Replace all frame targets atomically. Passing [] releases the constraints. |
| [`setPendingSoftTears`](setPendingSoftTears.md) | function | Replace a body's next-step requests. Pass null to cancel them. |
| [`setSoftBodyAdditionalPgsIterations`](setSoftBodyAdditionalPgsIterations.md) | function | Update the lattice's extra velocity iterations. Rapier 0.21.0 rebuilds island budgets after the next step. Use immediate to take effect befo |
| [`setSoftBodyEnabled`](setSoftBodyEnabled.md) | function | Pause or resume all particles as a unit. Velocities and queued tears survive the change. |
| [`setSoftClusterJointLimits`](setSoftClusterJointLimits.md) | function | Replace the two stops for subsequent steps. Omit the bounds to remove both. |
| [`setSoftClusterJointMotor`](setSoftClusterJointMotor.md) | function | Replace the motor for subsequent steps. Omit the command to disengage. |
| [`setSoftClusterMaterial`](setSoftClusterMaterial.md) | function | Apply a persistent edit to the included cells and edges. Later patches replace only the supplied properties. Removing the cluster keeps the  |
| [`setSoftClusterMeshEnabled`](setSoftClusterMeshEnabled.md) | function | Enable or disable a live cluster mesh. |
| [`setSoftClusterPinned`](setSoftClusterPinned.md) | function | Pin or release the particles in the cluster. |
| [`setSoftClusterShapeMatching`](setSoftClusterShapeMatching.md) | function | Enable a local shape target, or remove that constraint with false. |
| [`setSoftClusterTarget`](setSoftClusterTarget.md) | function | Target a pinned group in one step, rotating its rest shape about its center of mass. |
| [`setSoftEdgeHertz`](setSoftEdgeHertz.md) | function | Override a single structural or bending spring, for example a cloth warp. |
| [`setSoftEdgeProperties`](setSoftEdgeProperties.md) | function | Patch one live spring without changing its deformation history. Null resets all overrides, including the strength multiplier. |
| [`setSoftElasticity`](setSoftElasticity.md) | function | Enable or replace the finite-element solve. False restores the original edge and cell springs. |
| [`setSoftMaterial`](setSoftMaterial.md) | function | Replace selected material parameters without discarding edge history. |
| [`setSoftPinned`](setSoftPinned.md) | function | Pin or release a particle by index. |
| [`setSoftShapeMatching`](setSoftShapeMatching.md) | function | Change whole-body shape matching without resetting the rest pose. |
| [`setSoftTarget`](setSoftTarget.md) | function | A pinned particle moves over the next step and then holds its new position. |
| [`setSoftVolumeFactor`](setSoftVolumeFactor.md) | function | Set the target volume factor after validation. |
| [`setSoftVolumePreservation`](setSoftVolumePreservation.md) | function | Toggle the global constraint without losing a stored target. |
| [`setSpatialBeamSlider`](setSpatialBeamSlider.md) | function | Move an outlet along a straight reference path over the next solve or step. |
| [`setSpatialBeamWrench`](setSpatialBeamWrench.md) | function | Set the load target, optionally moving a point to another material coordinate. |
| [`setSpatialShellSurfaceScale`](setSpatialShellSurfaceScale.md) | function | Change one surface multiplier at the next static or dynamic solve. |
| [`setWagnerFrameLoads`](setWagnerFrameLoads.md) | function | *Unverified: no doc comment* |
| [`setWarpingFrameLoads`](setWarpingFrameLoads.md) | function | Replace one member’s line loads, retaining self-weight, nodal loads and motion. Omitted load fields revert to zero. Pass {} to release. |
| [`Shell`](Shell.md) | interface | Assembled shell model. |
| [`ShellBinding`](ShellBinding.md) | interface | An existing massless, fully fixed sphere node carried by a rigid body. |
| [`ShellBodyLoad`](ShellBodyLoad.md) | interface | *Unverified: no doc comment* |
| [`ShellContactPoint`](ShellContactPoint.md) | interface | A load-bearing sample in the two-pass shell contact integral. |
| [`ShellContactResponse`](ShellContactResponse.md) | interface | *Unverified: no doc comment* |
| [`ShellContactShear`](ShellContactShear.md) | interface | Frictional contribution at one two-sided contact station. |
| [`ShellCoupling`](ShellCoupling.md) | interface | Fixed offsets are measured in the authored body frame when bound. |
| [`ShellCouplingOptions`](ShellCouplingOptions.md) | interface | *Unverified: no doc comment* |
| [`ShellCouplingReport`](ShellCouplingReport.md) | interface | *Unverified: no doc comment* |
| [`ShellElement`](ShellElement.md) | interface | Connectivity and material data for a shell element. |
| [`shellEnergy`](shellEnergy.md) | function | Current kinetic and elastic energy in J. |
| [`ShellHillYield`](ShellHillYield.md) | interface | Dimensionless Hill 1948 plane-stress coefficients in the material axes. |
| [`ShellHydrostaticLoad`](ShellHydrostaticLoad.md) | interface | Still fluid pressure vanishes at the plane through point normal to gravity. |
| [`ShellLayer`](ShellLayer.md) | interface | Orthotropic plane-stress ply, with through-thickness direction 3. |
| [`ShellLayerFace`](ShellLayerFace.md) | interface | Face of a layer in a shell section. |
| [`ShellLayerResponse`](ShellLayerResponse.md) | interface | Computed response at a shell layer. |
| [`ShellNode`](ShellNode.md) | interface | Node of a shell mesh. |
| [`ShellOptions`](ShellOptions.md) | interface | Geometry and loading of the shell model. |
| [`ShellPlasticity`](ShellPlasticity.md) | interface | Associated in-plane plasticity of one spatial-shell ply. |
| [`ShellPlasticPoint`](ShellPlasticPoint.md) | interface | Material state at a depth in a plastic ply. Strain triples use engineering shear. |
| [`shellResponse`](shellResponse.md) | function | Local section resultants at natural coordinates r,s in [-1, 1], defaulting to the center. |
| [`ShellResponse`](ShellResponse-interface-2.md) | interface | Shell response at the current displacement. |
| [`ShellSelfContact`](ShellSelfContact.md) | interface | Automatic two-sided contact across nonincident panels of a shell model. |
| [`ShellSliding`](ShellSliding.md) | interface | Finite sliding contact after complete local decohesion. |
| [`ShellSlidingPoint`](ShellSlidingPoint.md) | interface | Projection and dry friction at a released upper material point. |
| [`ShellSphere`](ShellSphere.md) | interface | A sphere or capsule centered at a dedicated spatial node. The node supplies mass, support and loads. A sphere defaults to inertia 2mR²/5. |
| [`ShellSphereContact`](ShellSphereContact.md) | interface | Rigid sphere or capsule to shell contact. Stiffnesses and dashpots are per probe, in N-based units in place of Pa-based surface coefficients |
| [`ShellSpherePoint`](ShellSpherePoint.md) | interface | Force on a probe at a single closest point on a panel. |
| [`ShellSphereResponse`](ShellSphereResponse.md) | interface | *Unverified: no doc comment* |
| [`snapshotAncfCableCoupling`](snapshotAncfCableCoupling.md) | function | Whole rigid state, captured constraints, current probes and cable state. Last-contact diagnostics are recomputed by the next accepted step. |
| [`snapshotAncfShellCoupling`](snapshotAncfShellCoupling.md) | function | Exact local snapshot including rigid caches, pending targets, immutable binding offsets, probe spin, support reactions and distributed loads |
| [`softBlade`](softBlade.md) | function | Signed distance up to a constant factor and finite segment intersection. |
| [`SoftBody`](SoftBody.md) | interface | Geometry and material state reside here. Motion resides in the world's particle bodies. |
| [`SoftBodyOptions`](SoftBodyOptions.md) | interface | Particle and constraint inputs for a soft body. |
| [`SoftCell`](SoftCell.md) | interface | Volume element of a soft mesh. |
| [`softCellPlasticDeformation`](softCellPlasticDeformation.md) | function | Permanent deformation gradient from the authored cell to its relaxed frame. Returns a copy. |
| [`softCellResponse`](softCellResponse.md) | function | Elastic nodal forces, energy and first Piola stress. For the stable law, stress is Kirchhoff and strain is half the left Cauchy-Green increm |
| [`SoftCellSplit`](SoftCellSplit.md) | interface | An opening along element boundaries. Particle and edge indices before the cut stay valid. |
| [`softCloth`](softCloth.md) | function | Structural warp, weft, both diagonals, plus second-neighbour bending springs. |
| [`softClothAnisotropic`](softClothAnisotropic.md) | function | Give warp (du), weft (dv) and both diagonal directions distinct spring coefficients. The material still controls the bending links. |
| [`softClothTube`](softClothTube.md) | function | Open cloth tube, indexed ring first, then angle. The supplied axis is the displacement from the centre of the first ring to the last. |
| [`SoftCluster`](SoftCluster.md) | interface | Selection of particles from one soft body. |
| [`SoftClusterAxisReaction`](SoftClusterAxisReaction.md) | interface | Motion and reaction along the free axis of a cluster joint. |
| [`softClusterFrame`](softClusterFrame.md) | function | Pose and instantaneous velocity of the best-fitting cluster frame. A collapsed or underdetermined rotation yields null angular quantities. |
| [`SoftClusterJoint`](SoftClusterJoint.md) | interface | Connection from a soft cluster to a rigid body or another cluster. |
| [`SoftClusterJointOptions`](SoftClusterJointOptions.md) | type | Anchor, joint type and axis controls for a soft cluster joint. |
| [`SoftClusterJointReaction`](SoftClusterJointReaction.md) | interface | Reactions at the two ends of a soft cluster joint. |
| [`SoftClusterJointSide`](SoftClusterJointSide.md) | interface | Geometry and response at one end of a cluster joint. |
| [`SoftClusterJointState`](SoftClusterJointState.md) | interface | History external to the world, in addition to the live motor and limits. |
| [`SoftClusterMaterial`](SoftClusterMaterial.md) | interface | Regional material edits affect only elements wholly inside the selection. |
| [`SoftClusterMesh`](SoftClusterMesh.md) | interface | Collision mesh in a slot of a soft cluster. |
| [`softClusterMeshes`](softClusterMeshes.md) | function | Meshes in stable slot order, including disabled and removed (null) slots. |
| [`SoftClusterMeshOptions`](SoftClusterMeshOptions.md) | interface | Controls for collision and self contact on a cluster mesh. |
| [`softClusterMotion`](softClusterMotion.md) | function | Instantaneous motion and world inertia of unpinned particles. Returns null for a fully pinned group. |
| [`softClusterReaction`](softClusterReaction.md) | function | Resultant collision impulse and moment about a world point, including support reactions. |
| [`softClusterState`](softClusterState.md) | function | Read the current mass and motion of a particle cluster. |
| [`SoftDeformableContact`](SoftDeformableContact.md) | interface | Contact geometry and impulse for a pair of deformable surfaces. |
| [`softDisk`](softDisk.md) | function | Closed 2D ring. The enclosed area is held by one global constraint. |
| [`SoftEdge`](SoftEdge.md) | interface | Connection with a rest length between soft particles. |
| [`SoftEdgeOverride`](SoftEdgeOverride.md) | interface | Apply coefficients to a spring by its zero-based index after deduplication. |
| [`softEdgePlasticStrain`](softEdgePlasticStrain.md) | function | Signed relative permanent change of a spring's authored length. |
| [`SoftElasticity`](SoftElasticity.md) | interface | Implicit isotropic elasticity on triangles and tetrahedra. |
| [`SoftElasticReport`](SoftElasticReport.md) | interface | Results of the last coupled finite-element sweep. |
| [`SoftFractureOptions`](SoftFractureOptions.md) | interface | *Unverified: no doc comment* |
| [`softGrid`](softGrid.md) | function | Filled rectangle or cuboid. Counts specify particles along each axis. |
| [`SoftMaterial`](SoftMaterial.md) | interface | Material controls for a soft body. |
| [`SoftMesh`](SoftMesh.md) | interface | Particle positions and connectivity of a soft body. |
| [`SoftOverlapContact`](SoftOverlapContact.md) | interface | Geometry and correction data for two overlapping soft components. |
| [`SoftOverlapSide`](SoftOverlapSide.md) | interface | Soft body and component on one side of an overlap. |
| [`SoftPiece`](SoftPiece.md) | interface | Each index array maps a new local index to the index before separation. |
| [`softPieces`](softPieces.md) | function | Structural components as particle indices. Cuts preserve all original handles and masses. |
| [`SoftRecoveryOptions`](SoftRecoveryOptions.md) | interface | Controls for overlap correction and self contact during recovery. |
| [`SoftRecoveryReport`](SoftRecoveryReport.md) | interface | Results of overlap recovery for a soft body step. |
| [`SoftRigidOverlapContact`](SoftRigidOverlapContact.md) | interface | Overlap between a soft component and a rigid collider. A skin-only pressure row has zero measure and depth. Its point is the center of the p |
| [`softRope`](softRope.md) | function | Generate a rope between two endpoints with the given particle count. |
| [`SoftRopeFractureOptions`](SoftRopeFractureOptions.md) | interface | Limits for material-preserving tears of open strands. |
| [`SoftRopeSplit`](SoftRopeSplit.md) | interface | Indices in a strand before and after splitting one of its nodes. |
| [`SoftSkin`](SoftSkin.md) | interface | Surface mesh binding for a deformable body. |
| [`SoftSkinBuffers`](SoftSkinBuffers.md) | interface | Buffers for the deformed skin geometry. |
| [`SoftSkinHit`](SoftSkinHit.md) | interface | Intersection with a soft skin. |
| [`SoftSkinOptions`](SoftSkinOptions.md) | interface | Settings that bind a surface mesh to a soft body. |
| [`SoftSkinPoint`](SoftSkinPoint.md) | interface | Sample on a deforming skin. |
| [`SoftSkinProjection`](SoftSkinProjection.md) | interface | Point projected onto a deformable skin. |
| [`softSkinVertex`](softSkinVertex.md) | function | Read the binding of an indexed skin vertex. |
| [`softSphere`](softSphere.md) | function | Closed, volume-preserving icosphere. Each level quarters every face, sharing projected midpoints across adjacent triangles. |
| [`SoftSpring`](SoftSpring.md) | interface | Coefficients for a single yarn direction, in Hz and dimensionless units. |
| [`softState`](softState.md) | function | Read a copy suitable for rendering or quantitative diagnostics. |
| [`SoftStepOptions`](SoftStepOptions.md) | interface | Controls for a soft body time step. |
| [`SoftStepReport`](SoftStepReport.md) | interface | Measurements returned by the soft body step. |
| [`SoftSurfaceContact`](SoftSurfaceContact.md) | interface | Surface point with contact information. |
| [`SoftSurfaceContactOptions`](SoftSurfaceContactOptions.md) | interface | Input controls for contact with a soft surface. |
| [`SoftSurfaceLocation`](SoftSurfaceLocation.md) | interface | Body, face and particle coordinates of a point on a soft surface. |
| [`SoftTear`](SoftTear.md) | interface | Description of a tear in a soft mesh. |
| [`SoftTearRequest`](SoftTearRequest.md) | interface | Mark structural strand edges or solid cells for the next accepted soft step. |
| [`softTriMesh`](softTriMesh.md) | function | Build structural edges and bending hinges of a triangular surface. Boundary edges get a spring only. More than two incident triangles make t |
| [`Solid`](Solid.md) | interface | A total Lagrangian mesh. Displacements and loads are measured in world axes. |
| [`SolidCorotation`](SolidCorotation.md) | type | Rotation at each integration point (default), or the Chrono 10 element frame. |
| [`SolidElementResponse`](SolidElementResponse.md) | type | Local response at the parametric center of one solid element. |
| [`SolidMaterial`](SolidMaterial.md) | type | Constitutive parameters for solid elements. |
| [`solidModes`](solidModes.md) | function | Undamped modes of the exact tangent, or frozen frame stiffness for the Chrono 10 convention. |
| [`SolidOptions`](SolidOptions.md) | interface | Mesh and material inputs for a solid. |
| [`solidResponse`](solidResponse.md) | function | Evaluate energy, stresses, residual forces and tangent without modifying the mesh. |
| [`SolidResponse`](SolidResponse-interface-2.md) | interface | Response of the dense solid model. |
| [`SolidSolveResult`](SolidSolveResult.md) | interface | Result of a solid equilibrium calculation. |
| [`SolidSolverOptions`](SolidSolverOptions.md) | interface | Controls for the solid equilibrium solver. |
| [`solidStressAt`](solidStressAt.md) | function | Stress and deformation at the barycentric coordinates of B,C,D for a tetrahedron or at natural coordinates (r,s,t) in [−1,1]³ for a brick. |
| [`SolidTangentOptions`](SolidTangentOptions.md) | interface | Request the symmetric rotated linear stiffness for comparison or modal analysis. |
| [`solveAncfBeam`](solveAncfBeam.md) | function | Incremental static equilibrium. |
| [`solveAncfCable`](solveAncfCable.md) | function | Incremental static equilibrium of a cubic cable. |
| [`solveAncfShell`](solveAncfShell.md) | function | Incremental static equilibrium. |
| [`solveElectrostatic`](solveElectrostatic.md) | function | Solve the constrained static Poisson equations by dense Cholesky. |
| [`solveFinitePlastic`](solveFinitePlastic.md) | function | Solve for equilibrium with finite plastic deformation. |
| [`solveFrame`](solveFrame.md) | function | Solve for the static response of the frame. |
| [`solvePlanarBeam`](solvePlanarBeam.md) | function | Increment forces, moments and imposed support motion from their last accepted values. |
| [`solvePlastic`](solvePlastic.md) | function | Ramp from the last converged loads and supports to the current targets. |
| [`solveShell`](solveShell.md) | function | Hold fixed components at their current offsets and solve static shell equilibrium. |
| [`solveSolid`](solveSolid.md) | function | Solve finite-deformation equilibrium using Newton load stepping, then zero the velocities. |
| [`solveSparseAncfBeam`](solveSparseAncfBeam.md) | function | Sparse LU static equilibrium. |
| [`solveSparseAncfCable`](solveSparseAncfCable.md) | function | Incremental equilibrium using reduced sparse Jacobians. |
| [`solveSparseAncfShell`](solveSparseAncfShell.md) | function | Incremental static equilibrium with sparse LU. |
| [`solveSparseElectrostatic`](solveSparseElectrostatic.md) | function | Solve the sparse Poisson equations with charge tolerances in C. |
| [`solveSparseFinitePlastic`](solveSparseFinitePlastic.md) | function | Solve for equilibrium with a sparse plastic tangent matrix. |
| [`solveSparsePlanarBeam`](solveSparsePlanarBeam.md) | function | Static load increments with a reduced sparse tangent and pivoted LU. |
| [`solveSparsePlastic`](solveSparsePlastic.md) | function | Ramp loads and support targets from the previous accepted state using sparse tangents. |
| [`solveSparseSolid`](solveSparseSolid.md) | function | Find the equilibrium of a sparse solid. |
| [`solveSparseSpatialBeam`](solveSparseSpatialBeam.md) | function | Solve for equilibrium of a sparse spatial beam. |
| [`solveSparseSpatialShell`](solveSparseSpatialShell.md) | function | Solve for equilibrium of a sparse spatial shell. |
| [`solveSparseStatic`](solveSparseStatic.md) | function | Solve sparse static equilibrium and clear velocities after convergence. |
| [`solveSparseThermal`](solveSparseThermal.md) | function | Solve steady heat conduction by preconditioned conjugate gradients. |
| [`solveSparseTriangleShell`](solveSparseTriangleShell.md) | function | Assemble and factor the reduced sparse Newton system for each correction. |
| [`solveSparseWagnerFrame`](solveSparseWagnerFrame.md) | function | *Unverified: no doc comment* |
| [`solveSparseWarpingFrame`](solveSparseWarpingFrame.md) | function | *Unverified: no doc comment* |
| [`solveSpatialBeam`](solveSpatialBeam.md) | function | Solve the spatial beam equilibrium equations. |
| [`solveSpatialShell`](solveSpatialShell.md) | function | Solve for the equilibrium of a spatial shell. |
| [`solveStatic`](solveStatic.md) | function | Solve K u = f on free axes. Reject mechanisms without a unique equilibrium. |
| [`solveThermal`](solveThermal.md) | function | Solve steady heat conduction without changing time. Clears nodal rates. |
| [`solveThermoelastic`](solveThermoelastic.md) | function | Structural equilibrium at the current temperature with external and expansion loads. |
| [`solveTriangleShell`](solveTriangleShell.md) | function | Ramp loads and support displacements from their last accepted values. |
| [`solveWagnerFrame`](solveWagnerFrame.md) | function | Equilibrium with optional load increments from the last accepted load. |
| [`solveWarpingFrame`](solveWarpingFrame.md) | function | *Unverified: no doc comment* |
| [`SparseAncfBeam`](SparseAncfBeam.md) | interface | *Unverified: no doc comment* |
| [`sparseAncfBeamModes`](sparseAncfBeamModes.md) | function | Lowest undamped modes of a stable ANCF beam with sparse operators. |
| [`sparseAncfBeamResponse`](sparseAncfBeamResponse.md) | function | Return the complete response with CSR tangent and material damping. |
| [`SparseAncfBrick`](SparseAncfBrick.md) | type | *Unverified: no doc comment* |
| [`SparseAncfCable`](SparseAncfCable.md) | interface | *Unverified: no doc comment* |
| [`sparseAncfCableResponse`](sparseAncfCableResponse.md) | function | Sparse equivalent with all coordinates, including constrained ones, in CSR. |
| [`SparseAncfShell`](SparseAncfShell.md) | interface | *Unverified: no doc comment* |
| [`sparseAncfShellContactResponse`](sparseAncfShellContactResponse.md) | function | Combined shell and probe contact load and its sparse derivative. |
| [`sparseAncfShellLoadResponse`](sparseAncfShellLoadResponse.md) | function | Distributed shell load and its generally nonsymmetric CSR derivative. |
| [`sparseAncfShellModes`](sparseAncfShellModes.md) | function | Lowest undamped structural modes. Contact and follower-load derivatives are excluded. |
| [`sparseAncfShellResponse`](sparseAncfShellResponse.md) | function | Equivalent sparse response with CSR tangents. |
| [`SparseElectrostatic`](SparseElectrostatic.md) | interface | CSR dielectric system. |
| [`SparseFinitePlastic`](SparseFinitePlastic.md) | interface | Finite plasticity model with a sparse tangent matrix. |
| [`sparseFinitePlasticResponse`](sparseFinitePlasticResponse.md) | function | Assemble the element response and sparse tangent matrix. |
| [`SparseFinitePlasticResponse`](SparseFinitePlasticResponse-interface-2.md) | interface | Assembled plastic response with a sparse tangent matrix. |
| [`SparseFinitePlasticSolveResult`](SparseFinitePlasticSolveResult.md) | type | *Unverified: no doc comment* |
| [`SparseFinitePlasticSolverOptions`](SparseFinitePlasticSolverOptions.md) | type | Sparse LU for non-associated flow or current-volume weighting. MINRES otherwise. |
| [`SparseModeError`](SparseModeError.md) | class | Failure of the sparse vibration mode solver. |
| [`SparseModeOptions`](SparseModeOptions.md) | interface | Controls for the sparse vibration mode solver. |
| [`SparseModeReport`](SparseModeReport.md) | interface | Convergence information for the sparse mode calculation. |
| [`SparsePlanarBeam`](SparsePlanarBeam.md) | interface | *Unverified: no doc comment* |
| [`sparsePlanarBeamResponse`](sparsePlanarBeamResponse.md) | function | Evaluate member loads, strain energy and the sparse tangent at a displacement. |
| [`SparsePlanarBeamResponse`](SparsePlanarBeamResponse-interface-2.md) | interface | *Unverified: no doc comment* |
| [`SparsePlanarBeamSolveResult`](SparsePlanarBeamSolveResult.md) | type | *Unverified: no doc comment* |
| [`SparsePlanarBeamSolverOptions`](SparsePlanarBeamSolverOptions.md) | type | *Unverified: no doc comment* |
| [`SparsePlastic`](SparsePlastic.md) | interface | Sparse structural model with plastic history. |
| [`sparsePlasticResponse`](sparsePlasticResponse.md) | function | Trial return mapping and full CSR tangent without advancing plastic history. |
| [`SparsePlasticResponse`](SparsePlasticResponse-interface-2.md) | interface | Assembled response of the sparse plasticity model. |
| [`SparsePlasticSolveResult`](SparsePlasticSolveResult.md) | type | *Unverified: no doc comment* |
| [`SparsePlasticSolverOptions`](SparsePlasticSolverOptions.md) | type | Associated reference-volume flow uses MINRES. Non-associated flow and current-volume forces use sparse LU ordering and refinement controls. |
| [`SparseSolid`](SparseSolid.md) | interface | Solid model with sparse system matrices. |
| [`sparseSolidModes`](sparseSolidModes.md) | function | Lowest undamped modes. The Chrono 10 convention freezes frame rotation for this symmetric solve. |
| [`sparseSolidResponse`](sparseSolidResponse.md) | function | Evaluate the same energy and stress law with a sparse full tangent. |
| [`SparseSolidResponse`](SparseSolidResponse-interface-2.md) | interface | Response of the sparse solid model. |
| [`SparseSolidSolveResult`](SparseSolidSolveResult.md) | interface | Result of a sparse solid calculation. |
| [`SparseSolidSolverOptions`](SparseSolidSolverOptions.md) | interface | Controls for the sparse solid solver. |
| [`SparseSolveError`](SparseSolveError.md) | class | Failure of the sparse linear solver. |
| [`SparseSolveReport`](SparseSolveReport.md) | interface | Convergence information from a sparse solve. |
| [`SparseSolverOptions`](SparseSolverOptions.md) | interface | Iteration controls for a sparse system. |
| [`SparseSpatialBeam`](SparseSpatialBeam.md) | interface | Spatial beam model with a sparse tangent matrix. |
| [`sparseSpatialBeamResponse`](sparseSpatialBeamResponse.md) | function | Assemble the beam response and sparse tangent matrix. |
| [`SparseSpatialBeamResponse`](SparseSpatialBeamResponse-interface-2.md) | interface | Beam response with a sparse tangent matrix. |
| [`SparseSpatialShell`](SparseSpatialShell.md) | interface | Spatial shell model with a sparse tangent matrix. |
| [`sparseSpatialShellResponse`](sparseSpatialShellResponse.md) | function | Assemble the shell response and sparse tangent matrix without advancing history. With plastic plies, query the center or one of the four Gau |
| [`SparseSpatialShellResponse`](SparseSpatialShellResponse-interface-2.md) | interface | Shell response with a sparse tangent matrix. |
| [`sparseSpatialShellSurfaceResponse`](sparseSpatialShellSurfaceResponse.md) | function | Sparse distributed load derivative, excluding uniform element pressure. |
| [`SparseSpatialSolveResult`](SparseSpatialSolveResult.md) | interface | Nonlinear solution and reports from the sparse linear solves. |
| [`SparseSpatialSolverOptions`](SparseSpatialSolverOptions.md) | interface | Nonlinear and linear solver settings for a sparse spatial model. |
| [`SparseSpatialSurfaceResponse`](SparseSpatialSurfaceResponse.md) | interface | *Unverified: no doc comment* |
| [`SparseStructure`](SparseStructure.md) | interface | Sparse structural system and its state. |
| [`sparseStructureModes`](sparseStructureModes.md) | function | Lowest undamped modes of K φ = ω² M φ by locally optimal block preconditioned conjugate gradients. |
| [`SparseThermal`](SparseThermal.md) | interface | CSR heat-conduction system. |
| [`SparseThermoelastic`](SparseThermoelastic.md) | interface | Coupled sparse thermoelastic model. |
| [`SparseTriangleShell`](SparseTriangleShell.md) | interface | *Unverified: no doc comment* |
| [`sparseTriangleShellLoadResponse`](sparseTriangleShellLoadResponse.md) | function | Additional pressures and line loads, with the sparse derivative of their nodal force. |
| [`sparseTriangleShellModes`](sparseTriangleShellModes.md) | function | Lowest modes of the symmetric sparse shell tangent. |
| [`sparseTriangleShellResponse`](sparseTriangleShellResponse.md) | function | Evaluate the same response with a sparse Cartesian tangent. |
| [`SparseTriangleShellResponse`](SparseTriangleShellResponse-interface-2.md) | interface | *Unverified: no doc comment* |
| [`SparseWagnerFrame`](SparseWagnerFrame.md) | interface | Sparse Newton solve and CSR operators. |
| [`sparseWagnerFrameResponse`](sparseWagnerFrameResponse.md) | function | *Unverified: no doc comment* |
| [`SparseWarpingFrame`](SparseWarpingFrame.md) | interface | *Unverified: no doc comment* |
| [`sparseWarpingFrameModes`](sparseWarpingFrameModes.md) | function | The default preconditioner retains the full skyline for narrow frame chains. Explicit preconditioner settings override this choice. |
| [`SpatialBeam`](SpatialBeam.md) | interface | State of a three-dimensional beam model. |
| [`SpatialBeamBushing`](SpatialBeamBushing.md) | interface | Translational XYZ then angular XYZ in the moving attachment axes of node B. |
| [`spatialBeamBushingForces`](spatialBeamBushingForces.md) | function | Read total elastic and viscous bushing loads at a state without advancing it. |
| [`SpatialBeamBushingResult`](SpatialBeamBushingResult.md) | interface | Positive loads are applied to the nodes. World moments are about each node. |
| [`spatialBeamCheckpoint`](spatialBeamCheckpoint.md) | function | Capture the accepted state, including current and previous load targets. |
| [`SpatialBeamCheckpoint`](SpatialBeamCheckpoint-interface-2.md) | interface | JSON-safe state of a spatial beam. Fixed geometry is checked on restore. |
| [`spatialBeamDamping`](spatialBeamDamping.md) | function | Inspect material damping at the current or supplied state without changing the beam. Includes section and bushing dashpots. |
| [`SpatialBeamDamping`](SpatialBeamDamping-interface-2.md) | interface | The instantaneous damping operator in world coordinates, including constrained controls. The mass-proportional term is separate. |
| [`SpatialBeamElement`](SpatialBeamElement.md) | interface | Spatial element with optional finite-rotation midpoint interpolation. |
| [`spatialBeamInertia`](spatialBeamInertia.md) | function | Evaluate the world 6 × 6 inertia, momentum and kinetic energy at one node. Use spatialBeamMass for beams with a distributed inertia. |
| [`SpatialBeamInertia`](SpatialBeamInertia-interface-2.md) | interface | The current nodal inertia and momentum. World components use the same translation-then-rotation order as the spatial load and velocity array |
| [`SpatialBeamInput`](SpatialBeamInput.md) | interface | Mixed conventional, Cosserat and fully populated beam elements. |
| [`spatialBeamMass`](spatialBeamMass.md) | function | Assemble the current inertia operator in world axes. The optional gravity argument is a diagnostic acceleration and defaults to zero. |
| [`SpatialBeamMass`](SpatialBeamMass-interface-2.md) | interface | Instantaneous assembled mass and conjugate momenta in world axes. The gravity vector is the generalized load for the requested acceleration. |
| [`SpatialBeamNode`](SpatialBeamNode.md) | interface | Beam node in three dimensions. |
| [`SpatialBeamOptions`](SpatialBeamOptions.md) | interface | Geometry, loads and solver inputs for a spatial beam. |
| [`spatialBeamResponse`](spatialBeamResponse.md) | function | Evaluate the beam response for the current state. |
| [`SpatialBeamResponse`](SpatialBeamResponse-interface-2.md) | interface | Computed response of a spatial beam. |
| [`spatialBeamRotation`](spatialBeamRotation.md) | function | Read the rotation of a beam node. |
| [`spatialBeamSection`](spatialBeamSection.md) | function | Sample the section relative to its corotating chord. The world position includes the interpolated transverse deflection. Use the member end  |
| [`spatialBeamSlider`](spatialBeamSlider.md) | function | Resolve the accepted support reaction on the current deformed spline. |
| [`SpatialBeamSlider`](SpatialBeamSlider-interface-2.md) | interface | Two frictionless constraints, free to slide through a prescribed or node-mounted outlet. |
| [`SpatialBeamSliderResult`](SpatialBeamSliderResult.md) | interface | *Unverified: no doc comment* |
| [`spatialBeamSplineFrame`](spatialBeamSplineFrame.md) | function | Sample the centerline and orientation without interpolating any plastic histories. |
| [`spatialBeamSplineLoad`](spatialBeamSplineLoad.md) | function | Project a point force and couple (six world components) onto the active controls in member node order. Evaluate at the current pose, without |
| [`spatialBeamWrench`](spatialBeamWrench.md) | function | Project the target or last accepted load on the current configuration. This query leaves the model unchanged. |
| [`SpatialBeamWrench`](SpatialBeamWrench-type-2.md) | type | A moving point wrench, or a uniform load per reference metre. Coordinates run over the entire member in normalized knot space. |
| [`spatialFaceTie`](spatialFaceTie.md) | function | Get the force on the point and the three equivalent forces on its triangle. |
| [`SpatialFaceTie`](SpatialFaceTie-interface-2.md) | interface | Tie a point node to three moving corner nodes. Rotations remain free. |
| [`SpatialFaceTieResult`](SpatialFaceTieResult.md) | interface | *Unverified: no doc comment* |
| [`SpatialFaceTies`](SpatialFaceTies.md) | interface | *Unverified: no doc comment* |
| [`SpatialLinearOptions`](SpatialLinearOptions.md) | interface | Factorization controls for a sparse spatial system. |
| [`SpatialLinearReport`](SpatialLinearReport.md) | interface | Factorization statistics for a sparse linear solve. |
| [`SpatialMember`](SpatialMember.md) | interface | Member connecting spatial nodes. |
| [`SpatialMemberResult`](SpatialMemberResult.md) | interface | Local result for a spatial member. |
| [`SpatialShell`](SpatialShell.md) | interface | State of a three-dimensional shell model. |
| [`SpatialShellElement`](SpatialShellElement.md) | type | Shell connectivity and optional reference geometry through the thickness. |
| [`SpatialShellElementResponse`](SpatialShellElementResponse.md) | interface | Section at the requested point, with all four integration stations for plastic panels. |
| [`SpatialShellLayer`](SpatialShellLayer.md) | interface | A spatial-shell layer may accumulate independent permanent strains. |
| [`SpatialShellLayerResponse`](SpatialShellLayerResponse.md) | interface | In-plane plastic ply measurements include both faces and all interior sites. |
| [`SpatialShellNode`](SpatialShellNode.md) | type | Shell node in three dimensions. |
| [`SpatialShellOptions`](SpatialShellOptions.md) | interface | Mesh and load inputs for a spatial shell. |
| [`spatialShellPressure`](spatialShellPressure.md) | function | Equivalent nodal forces in the current configuration at the requested pressure. |
| [`spatialShellReferenceFrame`](spatialShellReferenceFrame.md) | function | Query the local directions used by the reference Reissner section before applying any layer angles. Coordinates lie in [-1,1]. |
| [`spatialShellResponse`](spatialShellResponse.md) | function | Evaluate the shell response without advancing history. Plastic panels allow the center and the four Gauss stations (r, t = ±1/√3) as query c |
| [`SpatialShellResponse`](SpatialShellResponse-interface-2.md) | interface | Computed response of a spatial shell. |
| [`spatialShellRotation`](spatialShellRotation.md) | function | Read the rotation of a shell node. |
| [`SpatialShellSection`](SpatialShellSection.md) | interface | Section resultants and local material response. |
| [`SpatialShellSurfaceLoad`](SpatialShellSurfaceLoad.md) | interface | A field on one quadrilateral. Use uniform values or one value per corner in the same order as the element's nodes. |
| [`spatialShellSurfaceResponse`](spatialShellSurfaceResponse.md) | function | Distributed fields only, excluding the legacy uniform pressure array. |
| [`SpatialSurfaceResponse`](SpatialSurfaceResponse.md) | interface | *Unverified: no doc comment* |
| [`SpatialSurfaceState`](SpatialSurfaceState.md) | interface | *Unverified: no doc comment* |
| [`SpatialWrenchResult`](SpatialWrenchResult.md) | interface | *Unverified: no doc comment* |
| [`SpatialWrenchState`](SpatialWrenchState.md) | interface | *Unverified: no doc comment* |
| [`SpatialWrenchStation`](SpatialWrenchStation.md) | interface | *Unverified: no doc comment* |
| [`SplineFrame`](SplineFrame.md) | interface | Geometry and basis data at a point of an elastic or plastic span. |
| [`SplineShape`](SplineShape.md) | interface | *Unverified: no doc comment* |
| [`SplineSpan`](SplineSpan.md) | interface | *Unverified: no doc comment* |
| [`SplineStation`](SplineStation.md) | interface | Material state at one Gauss station of a spline span. |
| [`splitSoftCells`](splitSoftCells.md) | function | Separate an intact triangle or tetrahedron mesh along existing faces. The blade must cross the links between cell centres on opposite sides  |
| [`splitSoftRope`](splitSoftRope.md) | function | Split a free interior node of a strand, sharing its mass and velocity between the two ends. Keep the old indices and append the duplicate. B |
| [`stepAdaptive`](stepAdaptive.md) | function | Adapt the time step of a nonlinear structure using step doubling. The complete requested interval commits atomically, including plastic flow |
| [`stepAdaptiveCoupledAncfShell`](stepAdaptiveCoupledAncfShell.md) | function | Advance a complete interval, subdividing missed sweeps, geometric contact transitions, large depth changes and failed implicit trials. The c |
| [`stepAncfBeam`](stepAncfBeam.md) | function | Backward Euler with consistent director inertia. |
| [`stepAncfCable`](stepAncfCable.md) | function | Advance a cable with the full consistent mass matrix and backward Euler. |
| [`stepAncfShell`](stepAncfShell.md) | function | Implicit Euler including rate-dependent material response. |
| [`stepCoupledAncfCable`](stepCoupledAncfCable.md) | function | Advance both models atomically, iterating link and contact loads on dynamic bodies. |
| [`stepCoupledAncfShell`](stepCoupledAncfShell.md) | function | Solve one coupled step. All passes start from the same state and only the converged pair consumes applied loads, targets or solver history. |
| [`stepCoupledFluid`](stepCoupledFluid.md) | function | Advance fluid and rigid bodies once using two-way no-slip boundary forces. Pass a synchronous WASM stepper to integrate the rigid part in As |
| [`stepCoupledGranular`](stepCoupledGranular.md) | function | Advance a coupled rigid-body + granular DEM system synchronously over `dt` using penalty DEM forces and equal-and-opposite rigid impulses. |
| [`stepCoupledShell`](stepCoupledShell.md) | function | Solve world loads and shell motion together over one step. Only a converged pair of trials updates the two states and their clocks. |
| [`stepFinitePlastic`](stepFinitePlastic.md) | function | Advance a finite plasticity model by one time step. |
| [`stepFluid`](stepFluid.md) | function | Advance equal substeps and publish pressure and density at the final positions. |
| [`stepFrame`](stepFrame.md) | function | Reactions are sampled at the midpoint or end of the step, respectively. |
| [`stepGranular`](stepGranular.md) | function | Advance the granular state over the requested substeps. |
| [`stepPeridynamics`](stepPeridynamics.md) | function | Velocity Verlet with split exponential damping and irreversible tensile failure. |
| [`stepPlanarBeam`](stepPlanarBeam.md) | function | Backward Euler with diagonal mass and nodal rotary inertia. |
| [`stepPlastic`](stepPlastic.md) | function | Backward Euler dynamics with rate-independent plastic flow and constant applied loads. |
| [`stepShell`](stepShell.md) | function | Advance a linear shell with consistent translational and rotary mass. |
| [`stepSoftBodies`](stepSoftBodies.md) | function | Advance the whole world once. Include every soft body in this world in the same call. |
| [`stepSolid`](stepSolid.md) | function | Implicit finite-deformation dynamics with constant external load and mass damping. |
| [`stepSparseAncfBeam`](stepSparseAncfBeam.md) | function | Sparse LU backward Euler with consistent director inertia. |
| [`stepSparseAncfCable`](stepSparseAncfCable.md) | function | Sparse implicit cable dynamics. |
| [`stepSparseAncfShell`](stepSparseAncfShell.md) | function | Implicit Euler with sparse LU. |
| [`stepSparseFinitePlastic`](stepSparseFinitePlastic.md) | function | Advance a sparse finite plasticity model by one time step. |
| [`stepSparsePlanarBeam`](stepSparsePlanarBeam.md) | function | Backward Euler with sparse LU and lumped translational and rotary inertia. |
| [`stepSparsePlastic`](stepSparsePlastic.md) | function | Sparse backward Euler dynamics with rate-independent plastic flow. |
| [`stepSparseSolid`](stepSparseSolid.md) | function | Advance a sparse solid by one time step. |
| [`stepSparseSpatialBeam`](stepSparseSpatialBeam.md) | function | Advance a sparse spatial beam by one time step. |
| [`stepSparseSpatialShell`](stepSparseSpatialShell.md) | function | Advance a sparse spatial shell by one time step. |
| [`stepSparseStructure`](stepSparseStructure.md) | function | Implicit dynamics on the reduced sparse system. A rejected solve leaves time and state intact. |
| [`stepSparseThermal`](stepSparseThermal.md) | function | Advance sparse heat conduction by dt seconds. Failed solves leave the state unchanged. |
| [`stepSparseTriangleShell`](stepSparseTriangleShell.md) | function | Implicit Euler with a sparse reduced system. |
| [`stepSparseWagnerFrame`](stepSparseWagnerFrame.md) | function | *Unverified: no doc comment* |
| [`stepSparseWarpingFrame`](stepSparseWarpingFrame.md) | function | *Unverified: no doc comment* |
| [`stepSpatialBeam`](stepSpatialBeam.md) | function | Backward Euler with nodal or distributed inertia and full spatial increments. |
| [`stepSpatialShell`](stepSpatialShell.md) | function | Advance the spatial shell over a time step. |
| [`stepStructure`](stepStructure.md) | function | Advance M u'' + damping M u' + K u = load, assuming constant loading over dt. |
| [`stepThermal`](stepThermal.md) | function | Advance heat conduction by dt seconds. |
| [`stepThermoelastic`](stepThermoelastic.md) | function | Advance coupled thermoelasticity by `dt` seconds. Accepts either a bundled `Thermoelastic` / `SparseThermoelastic` model (reading its stored |
| [`stepTriangleShell`](stepTriangleShell.md) | function | Advance a triangle shell using implicit Euler. |
| [`stepWagnerFrame`](stepWagnerFrame.md) | function | Implicit backward Euler with consistent inertia. |
| [`stepWarpingFrame`](stepWarpingFrame.md) | function | *Unverified: no doc comment* |
| [`StructuralElement`](StructuralElement.md) | type | Element types accepted by the structural model. |
| [`StructuralMode`](StructuralMode.md) | interface | Vibration mode of a constrained structure. |
| [`Structure`](Structure.md) | interface | Dense structural system and its state. |
| [`structureEnergy`](structureEnergy.md) | function | Elastic and kinetic energy in joules. |
| [`StructureIntegrator`](StructureIntegrator.md) | type | Time integration scheme for structural dynamics. |
| [`structureModes`](structureModes.md) | function | Undamped free vibration, ordered by increasing frequency. |
| [`StructureNode`](StructureNode.md) | interface | Node in the structural mesh. |
| [`StructureOptions`](StructureOptions.md) | interface | Geometry, materials and loads for the structure. |
| [`syncSoftClusterProxy`](syncSoftClusterProxy.md) | function | Refresh the query pose after editing particles between steps. |
| [`tearSoftEdges`](tearSoftEdges.md) | function | Remove selected springs, incident cells and facets, and bending links spanning a split. |
| [`TetraElement`](TetraElement.md) | interface | Four-node linear tetrahedron. |
| [`tetraFaceForces`](tetraFaceForces.md) | function | Equivalent nodal forces in element order (xyz triples) on the reference face opposite the given local corner. Positive pressure points inwar |
| [`TetraGeometry`](TetraGeometry.md) | interface | *Unverified: no doc comment* |
| [`TetraPlasticHistory`](TetraPlasticHistory.md) | interface | Plastic strain and hardening at one tetrahedral material point. |
| [`TetraPlasticResponse`](TetraPlasticResponse.md) | interface | Trial stress and history at one tetrahedral material point. |
| [`tetraPoint`](tetraPoint.md) | function | Interpolate the state at (r,s,t), the barycentric coordinates of B,C,D. Weights and reference gradients follow the element connectivity. |
| [`tetraStressAt`](tetraStressAt.md) | function | Small strain and stress at the barycentric coordinates of B,C,D. |
| [`tetraVolume`](tetraVolume.md) | function | Physical volume in m³ for the current or trial displacement, integrating the complete determinant and rejecting folded configurations. |
| [`Thermal`](Thermal.md) | interface | Dense heat-conduction system. Geometry, matrices and topology stay fixed. |
| [`ThermalBoundary`](ThermalBoundary.md) | interface | One exterior face (3/6-node triangle, 4/8-node quad) or 1-node truss end cap. |
| [`ThermalElement`](ThermalElement.md) | type | Tetrahedral, hexahedral or axial bar thermal element. Omitting `type` selects a 4-node tetrahedron. |
| [`thermalEnergy`](thermalEnergy.md) | function | Sensible heat in J relative to the given uniform datum, including point capacities. |
| [`ThermalExpansion`](ThermalExpansion.md) | interface | Isotropic coefficients and stress-free temperatures. Arrays follow element order. |
| [`thermalExpansionLoad`](thermalExpansionLoad.md) | function | Equivalent nodal expansion forces in N. Leaves the structural load vector untouched. |
| [`ThermalHexaElement`](ThermalHexaElement.md) | interface | Eight- or twenty-node brick with constant material properties in the reference configuration. |
| [`ThermalIntegrator`](ThermalIntegrator.md) | type | First-order backward Euler or second-order Crank–Nicolson. |
| [`ThermalNode`](ThermalNode.md) | interface | Temperature in K or °C. Use one scale consistently throughout the simulation; two-way thermoelastic coupling requires `absoluteTemperature`  |
| [`ThermalOptions`](ThermalOptions.md) | interface | Initial and boundary data for linear heat conduction. |
| [`thermalPower`](thermalPower.md) | function | Nodal heat input (W) before storage and temperature constraints. |
| [`ThermalReport`](ThermalReport.md) | interface | Global heat balance. Positive power adds heat to the domain. |
| [`thermalResponse`](thermalResponse.md) | function | Temperature, gradient and Fourier heat flux in the element at parametric coordinates (centroid by default). |
| [`ThermalTetraElement`](ThermalTetraElement.md) | interface | Four- or ten-node tetrahedron with constant material properties in the reference configuration. |
| [`ThermalTrussElement`](ThermalTrussElement.md) | interface | Two-node axial conducting bar. |
| [`Thermoelastic`](Thermoelastic.md) | interface | Coupled dense thermoelastic model. |
| [`ThermoelasticContinuumStress`](ThermoelasticContinuumStress.md) | interface | Total strain, elastic strain and Cauchy stress with local thermal eigenstrain removed for a 3D continuum element. |
| [`thermoelasticDissipation`](thermoelasticDissipation.md) | function | Gough–Joule nodal thermal power in W: q_GJ = -T0 * L^T * v. Extension (positive volumetric/axial strain rate) cools materials with α > 0; co |
| [`thermoelasticElementStress`](thermoelasticElementStress.md) | function | Total strain, elastic strain and stress with local thermal eigenstrain removed across any element family (`truss`, `tetra` order 1/2, or `he |
| [`ThermoelasticElementStress`](ThermoelasticElementStress-type-2.md) | type | Discriminated thermoelastic stress result across truss, tetrahedron and hexahedron elements. |
| [`ThermoelasticOptions`](ThermoelasticOptions.md) | interface | Bundled options for scenario-backed dense or sparse thermoelastic models. |
| [`ThermoelasticStepOptions`](ThermoelasticStepOptions.md) | interface | One-way or two-way (Gough–Joule) thermoelastic step options. |
| [`ThermoelasticStepReport`](ThermoelasticStepReport.md) | interface | Return payload of `stepThermoelastic`. |
| [`thermoelasticStress`](thermoelasticStress.md) | function | Total strain, elastic strain and stress with local thermal eigenstrain removed for a 3D solid element. |
| [`ThermoelasticTrussStress`](ThermoelasticTrussStress.md) | interface | Axial strain, thermal strain, elastic strain, stress and force for a thermoelastic truss bar. |
| [`TimoshenkoMassInterpolation`](TimoshenkoMassInterpolation.md) | interface | Consistent mass interpolation in the measured, aligned Chrono convention. The elastic section fields and their shear parameters remain uncha |
| [`TriangleShell`](TriangleShell.md) | interface | Assembled triangle shell, with Cartesian displacement, velocity and reaction buffers. |
| [`TriangleShellEdgeLoad`](TriangleShellEdgeLoad.md) | interface | N/m at the two ends of a boundary edge, interpolated linearly along it. |
| [`TriangleShellElement`](TriangleShellElement.md) | type | An isotropic face or an ordered layup, from bottom to top. |
| [`TriangleShellFormulation`](TriangleShellFormulation.md) | type | Exact virtual work or the reference-height force approximation in Chrono 10 BST. |
| [`TriangleShellLayer`](TriangleShellLayer.md) | type | Kirchhoff–Love layers have no transverse shear deformation. |
| [`triangleShellLoadResponse`](triangleShellLoadResponse.md) | function | Additional nodal forces from follower pressures and edge loads. The tangent is d(force)/du. Dead pressures, gravity and point loads remain i |
| [`triangleShellModes`](triangleShellModes.md) | function | Undamped modes of an equilibrated variational shell, including geometric stiffness. |
| [`TriangleShellNode`](TriangleShellNode.md) | interface | Three translation coordinates per vertex. |
| [`TriangleShellOptions`](TriangleShellOptions.md) | interface | *Unverified: no doc comment* |
| [`triangleShellResponse`](triangleShellResponse.md) | function | Evaluate section states, elastic energy, resistance and the dense tangent at a trial displacement. |
| [`TriangleShellResponse`](TriangleShellResponse-interface-2.md) | interface | *Unverified: no doc comment* |
| [`TriangleShellResult`](TriangleShellResult.md) | interface | Midplane strain, curvature and laminate resultants in the reference surface axes. |
| [`TriangleShellSlope`](TriangleShellSlope.md) | interface | Fixed tangent plane on a supported edge with optional prescribed rotation. |
| [`TrussElement`](TrussElement.md) | interface | Axial member between two nodes. |
| [`updateSoftSkin`](updateSoftSkin.md) | function | Refresh reusable graphics buffers, with length/area-weighted vertex normals. |
| [`WagnerBeamElement`](WagnerBeamElement.md) | interface | Straight member with restrained warping, optional eccentric, rotated or asymmetric section properties, and nonlinear Wagner stretching. |
| [`WagnerFrame`](WagnerFrame.md) | interface | Dense Newton solve. The constant reference operators stay in CSR storage. |
| [`wagnerFrameEnergy`](wagnerFrameEnergy.md) | function | *Unverified: no doc comment* |
| [`wagnerFrameForces`](wagnerFrameForces.md) | function | Local end forces including Wagner terms and subtracting distributed loads. |
| [`WagnerFrameNode`](WagnerFrameNode.md) | interface | *Unverified: no doc comment* |
| [`WagnerFrameOptions`](WagnerFrameOptions.md) | interface | *Unverified: no doc comment* |
| [`wagnerFrameResponse`](wagnerFrameResponse.md) | function | Internal resultants, strain energy and full tangent in world coordinates. |
| [`wagnerFrameSection`](wagnerFrameSection.md) | function | Material section and statically equilibrated resultants at fractional reference distance t. The sectorial coordinate is in square metres. |
| [`WagnerSectionResult`](WagnerSectionResult.md) | interface | *Unverified: no doc comment* |
| [`wakeSoftBody`](wakeSoftBody.md) | function | Wake the complete selection, including neighbors of a loaded particle. |
| [`WarpingBeamElement`](WarpingBeamElement.md) | interface | Open section with uniform ordinary data. Each center is an offset from the node line along the member's local Y and Z directions. |
| [`WarpingEndSection`](WarpingEndSection.md) | interface | Physical properties at end B of a tapered sectorial mode. |
| [`WarpingFrame`](WarpingFrame.md) | interface | *Unverified: no doc comment* |
| [`warpingFrameEnergy`](warpingFrameEnergy.md) | function | *Unverified: no doc comment* |
| [`warpingFrameForces`](warpingFrameForces.md) | function | Local nodal resultants (force, moment, bimoment) with consistent self-weight and distributed loads removed. |
| [`WarpingFrameInput`](WarpingFrameInput.md) | interface | A warping frame may mix ordinary and fully coupled members. |
| [`warpingFrameModes`](warpingFrameModes.md) | function | *Unverified: no doc comment* |
| [`WarpingFrameNode`](WarpingFrameNode.md) | interface | Seven DOFs per node. The final scalar is twist per reference length. |
| [`WarpingFrameOptions`](WarpingFrameOptions.md) | interface | Linear frame with restrained warping, consistent mass and optional damping. |
| [`warpingFrameSection`](warpingFrameSection.md) | function | Sample a section at fractional distance t. The sectorial coordinate is in m², signed relative to the warping function at A. |
| [`WarpingLineLoads`](WarpingLineLoads.md) | interface | Independent member loads, including signed endpoint densities. |
| [`WarpingSectionResult`](WarpingSectionResult.md) | interface | *Unverified: no doc comment* |
| [`WarpingStation`](WarpingStation.md) | interface | *Unverified: no doc comment* |

<!-- END GENERATED -->
