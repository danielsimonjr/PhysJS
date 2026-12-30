// Compile the public entry points in a consumer without workspace path aliases,
// ambient Node or Bun types, or skipped declaration checks.
import {
  type CharacterOptions,
  type Fmi3LinkPort,
  type RayVehicleOptions,
  type LoadedScenario,
  type BoxSensorEvent,
  type BoxSweepState,
  type ShaftGearSelector,
  createRayVehicle,
  updateRayVehicle,
  stepScenarioReduced,
  setShaftGearbox,
  getShaftEngineState,
  type CharacterPushOptions,
  type BoxContactImpulse,
  type Fmi3ExportOptions,
  type Scenario,
  type MultibodyScene,
  type MultibodyCheckpointOptions,
  type WarpingFrameOptions,
  exportFmi3Scenario,
  createWarpingFrame,
  createSparseWarpingFrame,
  snapshotMultibodyScenes,
  restoreMultibodyScenes,
  type Fmi3Session,
  type HydraulicHoseOptions,
  type HydraulicMachineOptions,
  hydraulicHoseProperties,
  hydraulicMachineResponse,
  chronoFmiFrameValues,
  readChronoFmiMovingFrame,
  fmiBodyFrame,
  setJointCollideConnected,
  type Fmi3IntermediateUpdate,
  fmi3IntermediateReferences,
  getNextBodyOriginPose,
  setKinematicOriginTarget,
  getKinematicMotion,
  type KinematicOriginTarget,
  type Fmi3CoSimulationSettings,
  type ColliderHandle,
  type ColliderPoseEdit,
  type ShapeContact,
  ActiveHooks,
  SolverFlags,
  setActiveHooks,
  setColliderPoses,
  getColliderPose,
  shapeContact,
  type PersistentLoad,
  type BodyMassProperties,
  getBodyMassProperties,
  effectiveMassAtPoint,
  getAdditionalMass,
  setAdditionalMass,
  getPersistentLoad,
  setPersistentLoad,
  addPersistentLoad,
  clearPersistentLoad,
  type TireFourPointOptions,
  type TireTreadOptions,
  sampleTireTread,
  sampleTireFourPoint,
  type Fmi2Instance,
  type Fmi2ModelExchange,
  type Fmi3ModelExchange,
  parseFmi2Description,
  parseFmi3ModelExchangeDescription,
  startFmi2,
  startFmi2ModelExchange,
  startFmi3ModelExchange,
  stepFmiWorld,
  projectPointAndGetFeature,
  projectPointOnShape,
  castRayOnShape,
  getVehicleAntiRollState,
  setVehicleSteering,
  getVehicleSteeringState,
  getTorqueConverterState,
  sparseSpatialShellResponse,
  ancfCableSection,
  createAncfCableCoupling,
  stepCoupledAncfCable,
  solveSparseAncfCable,
  type Fmi3Instance,
  type Fmi3ScheduledExecution,
  parseFmi3ScheduledExecutionDescription,
  startFmi3ScheduledExecution,
  type FmiXmlNode,
  type Fmi3BodyPort,
  type UrdfRobot,
  parseFmi3Description,
  startFmi3,
  stepFmi3World,
  getUrdfTransmissionState,
  ActiveEvents,
  ActiveCollisionTypes,
  setActiveCollisionTypes,
  setActiveEvents,
  solidStressAt,
  type Ros2Socket,
  type CosseratFiberSection,
  type DebugRenderBuffers,
  type SoftSpring,
  type SoftMesh,
  type SoftBody,
  type SoftCluster,
  type SoftClusterMaterial,
  setSoftClusterMaterial,
  softCellPlasticDeformation,
  type BoxContinuousImpact,
  type VehicleMacPhersonOptions,
  type VehiclePitmanOptions,
  createSparseAncfShell,
  ancfShellPoint,
  ancfShellResultant,
  type SoftElasticity,
  type SoftElasticReport,
  type BoxContactEvent,
  type VehicleThreeLinkAxleOptions,
  triangleShellLoadResponse,
  softCellResponse,
  setSoftElasticity,
  type SoftRopeSplit,
  type BoxHitEvent,
  type TriangleShellOptions,
  type VehicleLeafAxleOptions,
  createTriangleShell,
  mooneyRivlin,
  splitSoftRope,
  splitSoftCells,
  type SoftCellSplit,
  stepShaftDriveline,
  type ShaftDrivelineOptions,
  sampleTireSinglePoint,
  type AncfShellSphereContact,
  setSoftMaterial,
  type BoxQueryBindings,
  softClothAnisotropic,
  softSphere,
  createBoxQueryIndex,
  visitRayHits,
  loadFialaTireJson,
  type Pac02TirOptions,
  loadPac02Tir,
  debugRender,
  exportFmi3ModelExchange,
  cosseratFiberProperties,
  type TMsimpleEstimateOptions,
  estimateTMsimpleTire,
  type BoxShapeSlots,
  type Ros2ViperJoints,
  type BoxIslandState,
  type BoxBodyEvent,
  type BoxSleepEvent,
  ros2GetState,
  readRos2State,
  applyRos2ViperDriver,
  ros2ViperState,
  type Vehicle,
  type VehicleSuspensionState,
  type VehicleWishboneOptions,
  type ShellContactResponse,
  type ShellPlasticPoint,
  type ShellPlasticity,
  createRos2Bridge,
  createRos2VelocityController,
  ros2Clock,
  sampleShapeMotion,
  getVehicleSuspensionState,
  tetraPoint,
  tetraStressAt,
  createSimplexCache,
  shapeDistance,
  type ShapeMotion,
  type MotionTangents,
  type MotionTrajectory,
  type MotionWaypoint,
  applyShellTire,
  stepShellTires,
  createShellCoupling,
  stepCoupledShell,
  type SimplexCache,
  sampleTireEnvelope,
  type TireEnvelopeContact,
  type TireEnvelopeOptions,
  createFluidCoupling,
  createWebGPUCoupledFluidStepper,
  stepCoupledFluid,
  type Fluid,
  type FluidBoundary,
  type FluidCoupling,
  type FluidCouplingReport,
  type ParticleDevice,
  addBody,
  addCollider,
  setColliderMass,
  getBodyMassFrame,
  getBodyOriginPose,
  getColliderPlacement,
  setBodyOriginPose,
  type ColliderMassProperties,
  addJoint,
  addClutch,
  setClutch,
  getClutchState,
  type ClutchDescriptor,
  type ClutchState,
  type DruckerPragerOptions,
  type DruckerPragerResponse,
  type PlasticMaterial,
  sparsePlasticResponse,
  addPlanetary,
  getPlanetaryState,
  type PlanetaryDescriptor,
  type PlanetaryState,
  loadContinuum,
  solveSparsePlanarBeam,
  sparsePlanarBeamResponse,
  type SparsePlanarBeamSolveResult,
  stepAdaptive,
  stepWithReports,
  getBodyContacts,
  type RigidStepReport,
  commandUrdfMotor,
  importUrdf,
  parseUrdfStl,
  type UrdfNode,
  urdfLinkPose,
  applyScenarioHydraulic,
  createWasmStepper,
  decomposePolygon,
  getTrackBogieState,
  getBoxBodyPose,
  setBodySolverOptions,
  type HydraulicState,
  type MultibodyCableGuide,
  type SoftRigidOverlapContact,
  type TrackBogie,
  type World,
  createWasmSoftStepper,
  createWorld,
  getTransmissionState,
  getScenarioSoftClusterMesh,
  type ScenarioSoftCluster,
  type SoftClusterMesh,
  replayBoxRecording,
  type BoxQuery,
  type BoxMaterialEdit,
  type ChainCornerPolicy,
  type BoxProxyState,
  createContactSimplexCache,
  box3DContactHooks,
  box2DContactHooks,
  box2DJointEvents,
  step,
  type Box3DContactOptions,
  stepContinuous,
  getContactSimplexStats,
  setContactSimplexCaching,
  findContacts,
  type ScenarioVoxelLink,
  type VoxelGridHandle,
  getUniversalJointState,
  linkVoxelSurfaces,
  getVoxelGrid,
  type MultibodyContinuousOptions,
  type SoftDeformableContact,
  isBodyEnabled,
  loadScenario,
  setBodyEnabled,
  soilSample,
  type JointDescriptor,
  type ScenarioSoftSkin,
  type SoftSkin,
  type SoftSurfaceContact,
  type Soil,
  type TrackSuspension,
} from '@danielsimonjr/physjs';
import type {
  BodyHandle,
  CachedImpulse,
  JointHandle,
  PlanetaryRecord,
} from '@danielsimonjr/physjs-core';

export function loadBody(
  world: World,
  body: BodyHandle,
  mass: ColliderMassProperties,
  initial: PersistentLoad
) {
  setAdditionalMass(world, body, mass);
  const properties: BodyMassProperties = getBodyMassProperties(world, body);
  setPersistentLoad(world, body, initial);
  clearPersistentLoad(world, body, 'torque');
  addPersistentLoad(world, body, { force: [1, 0, 0], point: [0, 1, 0] });
  return {
    properties,
    load: getPersistentLoad(world, body),
    extra: getAdditionalMass(world, body),
    response: effectiveMassAtPoint(world, body, [0, 1, 0], [1, 0, 0]),
  };
}

export function roadContacts(world: World, disc: TireFourPointOptions, tire: TireTreadOptions) {
  return {
    disc: sampleTireFourPoint(world, disc),
    tread: sampleTireTread(world, tire),
    hooks: box3DContactHooks(world, { recycleSolids: true, substeps: 4 }),
  };
}

export function rotor() {
  const world = createWorld({ dims: 3 });
  const body: BodyHandle = addBody(world, { type: 'dynamic', mass: 1, enabled: false });
  setBodyEnabled(world, body, !isBodyEnabled(world, body));
  const joint: JointDescriptor = {
    type: 'generic',
    bodyA: addBody(world, { type: 'static' }),
    bodyB: body,
    anchorA: [0, 0, 0],
    axis: [1, 0, 0],
    continuousAxis: 'AngX',
  };
  return { world, joint: addJoint(world, joint) };
}

export function sample(source: string, id: string): SoftSurfaceContact | undefined {
  const scene = loadScenario(source, 'yaml');
  const skin: SoftSkin = scene.softSkins.get(id)!;
  return createWasmSoftStepper()(scene.world, [...scene.softBodies.values()], 0.01, {
    surfaceContacts: { skins: [skin] },
  }).surfaceContacts?.[0];
}

export const setup: ScenarioSoftSkin = {
  id: 'mesh',
  body: 'sample',
  binding: { mode: 'refine', subdivisions: 2 },
};
export const idler: TrackSuspension = { stiffness: 1000, limits: [-0.05, 0.05] };
export const material = (soil: Soil): number | undefined => soilSample(soil, 0, 0)?.materialIndex;
export type LinkCache = CachedImpulse['articulation'];

// Reject accidental loss of handle branding while bundling the declarations.
type Distinct<A, B> = [A] extends [B] ? false : true;
export const branded: Distinct<ReturnType<typeof addJoint>, BodyHandle> = true;

export const terrain: ScenarioVoxelLink = {
  instanceA: 'west',
  gridA: 'ground',
  instanceB: 'east',
  gridB: 'ground',
  shift: [2, 0],
};
export const continuous: MultibodyContinuousOptions = { maxSubsteps: 40 };
export const queries = (data: Uint8Array): readonly BoxQuery[] => replayBoxRecording(data).queries;
export function firstPair(input: string): SoftDeformableContact | undefined {
  const scene = loadScenario(input);
  return createWasmSoftStepper()(scene.world, [...scene.softBodies.values()], 0.01, {
    surfaceContacts: { deformable: true, radius: 0.01 },
  }).deformableContacts?.[0];
}
export function beltSpeed(input: string): number | undefined {
  const scene = loadScenario(input, 'yaml');
  return getTransmissionState(scene.world, scene.joints.get('belt')!)?.speedB;
}

export const patch: ScenarioSoftCluster = {
  id: 'patch',
  body: 'sheet',
  particles: new Uint32Array([0, 1]),
  meshes: [
    {
      id: 'edge',
      binding: { mode: 'direct', particles: [0, 1], indices: [0, 1] },
      selfContacts: true,
    },
  ],
};
export function clusterMesh(source: string): SoftClusterMesh {
  const scene = loadScenario(source);
  createWasmSoftStepper()(scene.world, [...scene.softBodies.values()], 0.01, {
    surfaceContacts: { clusters: [...scene.softClusters.values()], deformable: true },
  });
  return getScenarioSoftClusterMesh(scene, patch.id, 'edge');
}

export function driveRam(source: string, dt: number): HydraulicState {
  const scene = loadScenario(source, 'yaml');
  const actuator = scene.hydraulics.get('ram')!;
  setBodySolverOptions(scene.world, actuator.attachment.bodyB, { additionalSolverIterations: 2 });
  const { next } = applyScenarioHydraulic(scene, 'ram', 0.25, dt);
  createWasmStepper()(scene.world, dt);
  return next;
}

export const bogieAngle = (world: World, pair: TrackBogie): number =>
  getTrackBogieState(world, pair).angle;
export const guide: MultibodyCableGuide = { point: [0, 1, 0] };
export const cut = decomposePolygon(
  [
    [0, 0],
    [1, 0],
    [0, 1],
  ],
  { fixInternalEdges: true }
);
export function rigidOverlap(source: string): SoftRigidOverlapContact | undefined {
  const scene = loadScenario(source);
  return createWasmSoftStepper()(scene.world, [...scene.softBodies.values()], 0.001, {
    surfaceContacts: { recovery: { rigid: true } },
  }).recovery?.rigidOverlaps[0];
}

export function nativePose(bytes: Uint8Array, key: bigint) {
  const frame = replayBoxRecording(bytes, { integrator: 'angular-momentum' });
  const h = frame.bodies.get(key);
  return h === undefined ? undefined : getBoxBodyPose(frame.world, h, frame.bodyFrames);
}

export function loadRobot(documentElement: UrdfNode, meshes: ReadonlyMap<string, Uint8Array>) {
  const robot = importUrdf(
    { documentElement },
    {
      resolveMesh(filename) {
        const bytes = meshes.get(filename);
        if (!bytes) throw new Error('missing mesh');
        return { ...parseUrdfStl(bytes), mode: 'convexHull' };
      },
    }
  );
  for (const name of robot.ratings.keys())
    commandUrdfMotor(robot, name, { mode: 'speed', target: 1, maxEffort: 5 });
  return urdfLinkPose(robot, robot.root);
}

export function observeFrame(world: World) {
  const frame: RigidStepReport = stepWithReports(world, 1 / 60, createWasmStepper());
  return frame.moves.map(({ body, fellAsleep }) => ({
    body,
    fellAsleep,
    contacts: getBodyContacts(world, body),
  }));
}

export function measuredTriangle(properties: ColliderMassProperties) {
  const world = createWorld({ dims: 2 });
  const body = addBody(world, { type: 'dynamic' });
  const handle = addCollider(world, body, {
    shape: {
      type: 'roundedPolygon',
      vertices: [
        [-1, -1],
        [1, -1],
        [0, 2],
      ],
      borderRadius: 0.1,
    },
    massModel: 'firstVertex',
    density: 1,
  });
  setColliderMass(world, handle, properties);
  return world;
}

export function differential(
  world: World,
  carrier: JointHandle,
  left: JointHandle,
  right: JointHandle
) {
  const drive: PlanetaryDescriptor<JointHandle> = {
    id: 'axle',
    ports: [carrier, left, right],
    ratios: [-2, 1, 1],
    mesh: { stiffness: 1000, damping: 1, backlash: 0.02, pitchRadius: 0.1 },
  };
  addPlanetary(world, drive);
  const shaft: PlanetaryRecord | undefined = world.joints.planetaries?.get(drive.id);
  const state: PlanetaryState = getPlanetaryState(world, drive.id);
  return { ports: shaft?.ports, torques: state.torques, energy: state.mesh?.elasticEnergy };
}

export function releaseFrame(yaml: string) {
  const beam = loadContinuum(yaml, 'yaml');
  if (beam.type !== 'sparse-planar-beam') throw Error('Expected a sparse planar beam');
  const report: SparsePlanarBeamSolveResult = solveSparsePlanarBeam(beam, {
    steps: 8,
    linear: { ordering: 'COLAMD' },
  });
  const nonzeros = sparsePlanarBeamResponse(beam).tangent.nnz;
  beam.load.fill(0);
  return { nonzeros, linear: report.linear, release: stepAdaptive(beam, 0.002).accepted };
}

export function relocateLoad() {
  const w = createWorld({ dims: 2 });
  const b = addBody(w, { type: 'dynamic', massFrame: 'automatic' });
  const c = addCollider(w, b, {
    shape: { type: 'circle', radius: 0.25 },
    offset: [1, 2],
    density: 1,
  });
  const pose = getBodyOriginPose(w, b);
  setBodyOriginPose(w, b, [3, 4], pose.rotation);
  return { frame: getBodyMassFrame(w, b), part: getColliderPlacement(w, c) };
}

export function fitBrake(world: World, shaft: JointHandle, modulation: number): ClutchState {
  const brake: ClutchDescriptor<JointHandle> = {
    id: 'brake',
    ports: [shaft, { fixed: true }],
    torqueLimit: [-12, 8],
    thermal: {
      heatCapacity: 20,
      cooling: 40,
      fade: { start: 23, end: 29, minimumFactor: 0.2 },
      wearEnergy: 1600,
    },
  };
  addClutch(world, brake);
  setClutch(world, brake.id, { modulation });
  return getClutchState(world, brake.id);
}

export function inspectYield(yaml: string, law: DruckerPragerOptions) {
  const model = loadContinuum(yaml, 'yaml');
  if (model.type !== 'sparse-plastic') throw Error('Expected a sparse plastic solid');
  const material: PlasticMaterial = {
    yieldStress: 100,
    druckerPrager: { ...law, dilationAngle: 0 },
  };
  const result: DruckerPragerResponse | undefined =
    sparsePlasticResponse(model).elements[0]?.druckerPrager;
  return { material, result };
}

export function measureDistance(
  a: ShapeMotion,
  b: ShapeMotion,
  cache: SimplexCache = createSimplexCache()
) {
  return shapeDistance(a, b, { cache });
}

export function probeWheel(
  world: World,
  wheel: TireEnvelopeOptions
): TireEnvelopeContact | undefined {
  return sampleTireEnvelope(world, wheel);
}

export async function advancePaddle(
  world: World,
  water: Fluid,
  wall: FluidBoundary,
  device?: ParticleDevice
): Promise<FluidCouplingReport> {
  const state: FluidCoupling = createFluidCoupling(world, water, [wall]);
  const advance = device ? await createWebGPUCoupledFluidStepper(device) : stepCoupledFluid;
  return advance(state, 0.001);
}

export async function attachDrive(socket: Ros2Socket, world: World, body: BodyHandle) {
  const drive = createRos2VelocityController(world, body, { timeout: 0.25 });
  const bridge = createRos2Bridge(socket, {
    publish: [{ topic: '/clock', type: 'rosgraph_msgs/msg/Clock' }],
    subscribe: [{ topic: '/cmd_vel', type: 'geometry_msgs/msg/Twist' }],
    onMessage: ({ data }) => drive.receive(data),
    onError: () => drive.stop(),
  });
  await bridge.ready;
  return {
    bridge,
    drive,
    queued: bridge.publish({ topic: '/clock', message: ros2Clock(world.time) }),
  };
}

export function suspensionState(world: World, vehicle: Vehicle): VehicleSuspensionState[] {
  return getVehicleSuspensionState(world, vehicle);
}

export function midpoint(motion: ShapeMotion) {
  return sampleShapeMotion(motion, 0.5);
}

export function probeEdge(yaml: string) {
  const linear = loadContinuum(yaml, 'yaml');
  if (linear.type !== 'sparse-structure') throw Error('Expected a linear structure');
  return {
    point: tetraPoint(linear, 0, [0.5, 0, 0]),
    stress: tetraStressAt(linear, 0, [0.5, 0, 0]),
  };
}

export function driveExternal(
  world: World,
  xml: FmiXmlNode,
  instance: Fmi3Instance,
  port: Fmi3BodyPort
) {
  const session = startFmi3(parseFmi3Description(xml), instance);
  return stepFmi3World(world, 0.01, [{ session, bodies: [port] }]);
}

export function filterCollider(world: World, collider: ReturnType<typeof addCollider>) {
  setActiveCollisionTypes(world, collider, ActiveCollisionTypes.DYNAMIC_FIXED);
  setActiveEvents(world, collider, ActiveEvents.COLLISION_EVENTS);
}

export function readDifferential(robot: UrdfRobot, name: string) {
  return getUrdfTransmissionState(robot, name, [1, 2]);
}

export function sampleCorotation(text: string) {
  const model = loadContinuum(text, 'json');
  if (model.type !== 'sparse-solid') throw Error('Expected a solid');
  return solidStressAt(model, 0, [0.25, 0.25, 0.25]);
}

export function modelExchange(
  xml2: FmiXmlNode,
  xml3: FmiXmlNode,
  world: World,
  component: Fmi2Instance,
  a: Fmi2ModelExchange,
  b: Fmi3ModelExchange
) {
  const cs = startFmi2(parseFmi2Description(xml2), component);
  const first = startFmi2ModelExchange(parseFmi2Description(xml2, 'ModelExchange'), a, {
    maxStep: 0.001,
  });
  const second = startFmi3ModelExchange(parseFmi3ModelExchangeDescription(xml3), b, {
    maxStep: 0.001,
  });
  return stepFmiWorld(
    world,
    0.01,
    [cs, first, second].map((session) => ({ session, bodies: [] }))
  );
}
export function surfaceFeature(world: World, p: number[]) {
  const feature = projectPointAndGetFeature(world, p)?.feature;
  const hit = projectPointOnShape({ shape: { type: 'circle', radius: 1 } }, [0.2, 0.5]);
  return { feature, closest: hit.point, torques: getTorqueConverterState(world, 'fluid').torques };
}
export function shellFace(yaml: string) {
  const shell = loadContinuum(yaml, 'yaml');
  if (shell.type !== 'sparse-spatial-shell') throw Error('expected a sparse shell');
  return sparseSpatialShellResponse(shell).interfaces[0]?.points[0]?.sliding?.panel;
}

export function compareProxyState(
  bytes: Uint8Array,
  edit: BoxMaterialEdit,
  cornerPolicy: ChainCornerPolicy = 'box2d'
): BoxProxyState | undefined {
  const result = replayBoxRecording(bytes, {
    cornerPolicy,
    weldSolver: 'box',
    pairDiscovery: 'proxy',
    materialEdits: [edit],
  });
  return result.proxyHistory.get(1);
}
export function cacheScene(world: World) {
  const simplexCache = createContactSimplexCache();
  setContactSimplexCaching(world, true);
  return { contacts: findContacts(world, { simplexCache }), stats: getContactSimplexStats(world) };
}
export function readPlasticState(yaml: string) {
  const mesh = loadContinuum(yaml, 'yaml');
  if (mesh.type !== 'sparse-finite-plastic') throw Error('unexpected model');
  return { mass: mesh.massMatrix, history: mesh.elements[0]?.quadratic?.integration };
}

export function cornerLoads(world: World, vehicle: Vehicle, geometry: VehicleWishboneOptions) {
  const corner = getVehicleSuspensionState(world, vehicle)[0]?.linkage;
  return {
    damping: geometry.bushing?.damping,
    camber: corner?.camber,
    deflection: corner?.lower.deflection,
  };
}
export function readShellLayer(yaml: string, material: ShellPlasticity) {
  const shell = loadContinuum(yaml, 'yaml');
  if (shell.type !== 'sparse-spatial-shell') throw Error('expected a sparse shell');
  const section = sparseSpatialShellResponse(shell);
  const contact: ShellContactResponse | undefined = section.selfContact;
  const point: ShellPlasticPoint | undefined = section.elements[0]?.layers[0]?.points?.[0];
  return {
    activeStations: contact?.points.length,
    yieldStress: material.yieldStress,
    plasticStrain: point?.plasticStrain,
    loss: section.plasticDissipation,
  };
}

export function readFrontAxle(world: World, vehicle: Vehicle, input: number) {
  setVehicleSteering(world, vehicle, input);
  return {
    torque: getVehicleSteeringState(world, vehicle).pinionTorque,
    assist: getVehicleSteeringState(world, vehicle).column?.assistTorque,
    bar: getVehicleAntiRollState(world, vehicle).front,
  };
}

export function castAtTetrahedron() {
  return castRayOnShape(
    {
      shape: {
        type: 'convexPolyhedron',
        vertices: [
          [0, 0, 0],
          [1, 0, 0],
          [0, 1, 0],
          [0, 0, 1],
        ],
        indices: [
          [0, 2, 1],
          [0, 1, 3],
          [0, 3, 2],
          [1, 2, 3],
        ],
      },
    },
    [0.2, 0.2, 2],
    [0, 0, -3],
    1,
    { features: true, rayConvention: 'rapier' }
  )?.timeOfImpact;
}

export function continuousSearch(world: World, bytes: Uint8Array, options: Box3DContactOptions) {
  const simplexCache = createContactSimplexCache();
  stepContinuous(world, 1 / 120, { simplexCache });
  const stats = simplexCache.stats;
  const { fastRotation } = replayBoxRecording(bytes, { rotationIntegration: 'box', simplexCache });
  return {
    stats,
    fastRotation,
    replay: simplexCache.stats,
    hooks: box3DContactHooks(world, options),
  };
}

export function prescribedProbe(trajectory: MotionTrajectory) {
  return sampleShapeMotion({ shape: { type: 'circle', radius: 0.1 }, trajectory }, 0.25);
}

export function curvedProbe(tangents: MotionTangents) {
  return sampleShapeMotion({ shape: { type: 'sphere', radius: 0.2 }, tangents }, 0.5);
}

export function sampleTireLoads(source: string) {
  const scene = loadScenario(source, 'yaml');
  const tread = scene.shellTires.get('tread');
  if (tread) return applyShellTire(scene.world, tread, 0.0005).force;
}

export function integrateShellProbe(world: World, body: BodyHandle, source: string) {
  const model = loadContinuum(source, 'yaml');
  if (model.type !== 'sparse-spatial-shell') return;
  const probe = model.sphereContact?.spheres[0];
  if (!probe) return;
  const coupling = createShellCoupling(world, model, [{ body, node: probe.node }]);
  return stepCoupledShell(coupling, 0.0005).loads[0]?.force;
}

export function planarLoadEvents(world: World) {
  step(world, 0.01, box2DContactHooks(world, { substeps: 4 }));
  return box2DJointEvents(world).map((event) => [
    event.joint,
    event.substep,
    event.force,
    event.torque,
  ]);
}

export function measurePairedConstraints(world: World) {
  const advance = createWasmStepper({ simd: 'auto' });
  advance(world, 1 / 120);
  return { simd: advance.simd, pairs: advance.constraintPairs };
}

export function driveSpindle(source: string, driveTorque: number) {
  const scene = loadScenario(source, 'json');
  const tire = scene.shellTires.get('tread');
  if (tire) return stepShellTires(scene.world, 0.0005, [{ tire, driveTorque }]).residual;
}

export function sampleCable(source: string, element: number, fraction: number) {
  const model = loadContinuum(source, 'yaml');
  if (model.type !== 'sparse-ancf-cable') return;
  solveSparseAncfCable(model, { steps: 8 });
  return ancfCableSection(model, element, fraction).position;
}

export function waypointPose(linearWaypoints: readonly MotionWaypoint[]) {
  return prescribedProbe({ linearWaypoints });
}

export function journalError(world: World, joint: JointHandle) {
  const { drift, error } = getUniversalJointState(world, joint);
  return { drift, error };
}

export function joinTerrain(world: World, a: VoxelGridHandle, b: VoxelGridHandle) {
  linkVoxelSurfaces(world, a, b);
  return getVoxelGrid(world, a)?.surfaceNeighbors;
}

export function suspensionWork(world: World, vehicle: Vehicle) {
  return getVehicleSuspensionState(world, vehicle)[0]?.linkage?.upper.plasticWork;
}

export function advanceCable(world: World, body: BodyHandle, source: string) {
  const cable = loadContinuum(source, 'yaml');
  if (cable.type !== 'ancf-cable') return;
  const binding = createAncfCableCoupling(world, cable, [{ body, sphere: 0 }]);
  return stepCoupledAncfCable(binding, 0.001).loads[0]?.force;
}

export function vectorExperiment(
  root: FmiXmlNode,
  instance: Fmi3Instance,
  world: World,
  body: BodyHandle
) {
  const n = BigInt(world.dims);
  const session = startFmi3(parseFmi3Description(root), instance, {
    structuralParameters: { m: n, n, r: n },
    inputs: { u: new Float64Array(world.dims) },
  });
  const port: Fmi3BodyPort = {
    body,
    linearVelocity: { array: 'u', scale: -0.5 },
    force: { array: 'y' },
  };
  stepFmiWorld(world, 0.01, [{ session, bodies: [port] }]);
  return { dimensions: session.dimensions('y'), values: session.readArray('y') };
}

export function activateController(root: FmiXmlNode, unit: Fmi3ScheduledExecution) {
  const model = parseFmi3ScheduledExecutionDescription(root);
  const session = startFmi3ScheduledExecution(model, unit, { observe: ['result2'] });
  const trace = session.runUntil(2, [{ time: 1, clock: 'inClock2', inputs: { input2: 2 } }]);
  session.terminate();
  return trace.map((a) => [a.time, a.clock, a.outputs, a.values.result2]);
}

export function monitorParts(
  world: World,
  a: ColliderHandle,
  b: ColliderHandle,
  edits: ColliderPoseEdit[]
): ShapeContact | undefined {
  setColliderPoses(world, edits);
  setActiveHooks(world, a, ActiveHooks.ALL);
  step(world, 0.01, {
    filterContactPair: (first, second) =>
      first === b || second === b ? SolverFlags.EMPTY : SolverFlags.COMPUTE_IMPULSE,
    filterIntersectionPair: (_a, _b, parentA, parentB) => parentA !== parentB,
  });
  return shapeContact(getColliderPose(world, a), getColliderPose(world, b), 0.05);
}
export function eventController(root: FmiXmlNode, unit: Fmi3Instance) {
  const flags: Fmi3CoSimulationSettings = {
    earlyReturnAllowed: true,
    eventModeUsed: true,
    maxSubsteps: 24,
    maxEventIterations: 4,
  };
  return startFmi3(parseFmi3Description(root), unit, flags);
}

export function configureSampler(
  root: FmiXmlNode,
  unit: Fmi3Instance,
  observe: Fmi3IntermediateUpdate
) {
  const model = parseFmi3Description(root);
  const refs = fmi3IntermediateReferences(model, ['h', 'v']);
  const session = startFmi3(model, unit, { intermediateUpdate: observe });
  return { refs, session };
}

export function platformStep(world: World, body: BodyHandle, command: KinematicOriginTarget) {
  setKinematicOriginTarget(world, body, command);
  const pose = getNextBodyOriginPose(world, body);
  step(world, 0.01);
  const { pointVelocity } = getKinematicMotion(world, body, pose.position);
  return { pose, pointVelocity };
}

export function measureAttachment(world: World, body: BodyHandle, session: Fmi3Session) {
  const frame = fmiBodyFrame(world, body);
  const inputs = chronoFmiFrameValues('marker', frame);
  const outputs = readChronoFmiMovingFrame(session, 'response');
  const rates = session.outputDerivatives([['height', 1]]);
  const { data } = session.jacobian(['load'], ['height', 'speed']);
  return { inputs, outputs, rates, data };
}
export function connectDrive(
  world: World,
  joint: JointHandle,
  pump: HydraulicMachineOptions,
  hose: HydraulicHoseOptions
) {
  setJointCollideConnected(world, joint, false);
  return { pump: hydraulicMachineResponse(pump, 2, 1e5), hose: hydraulicHoseProperties(hose) };
}

export const platformController: CharacterOptions = {
  platformDt: 1 / 60,
  groundPrediction: 0.05,
  maxRecovery: 0.25,
};

export function exportedRigidScene(scene: Scenario, ports: Fmi3ExportOptions) {
  const model = exportFmi3Scenario(scene, ports);
  return { xml: model.modelDescriptionXml, unit: model.instantiate(createWasmStepper()) };
}
export function restartMechanisms(scenes: MultibodyScene[], options: MultibodyCheckpointOptions) {
  const bytes = snapshotMultibodyScenes(scenes, options);
  restoreMultibodyScenes(scenes, bytes, options);
}
export function compareWarpingSolvers(options: WarpingFrameOptions) {
  return [createWarpingFrame(options), createSparseWarpingFrame(options)] as const;
}
export const characterPush: CharacterPushOptions = { mass: 70, dt: 1 / 60, pushPrediction: 0.05 };
export const impulseTransfer = (contact: BoxContactImpulse) => contact.transferredNormalImpulse;

export const rotorMarker: Fmi3LinkPort = {
  name: 'motor',
  mechanism: 'input',
  link: 'rotor',
  loads: true,
};
export function driveRays(world: World, body: BodyHandle, options: RayVehicleOptions) {
  const car = createRayVehicle(world, body, options);
  return updateRayVehicle(world, car, 1 / 60);
}
export function coupledEngines(scene: LoadedScenario, selector: ShaftGearSelector) {
  setShaftGearbox(scene.world, 'box', selector);
  stepScenarioReduced(scene, 1 / 240, { rigidStepper: createWasmStepper() });
  return getShaftEngineState(scene.world, 'motor');
}
export type MeasuredSweep = { sensors: readonly BoxSensorEvent[]; sweep: BoxSweepState };

export type BoxIslandTrace = {
  state: BoxIslandState;
  bodies: readonly BoxBodyEvent[];
  transitions: readonly BoxSleepEvent[];
};
export function attachManagedDrive(socket: Ros2Socket, onError: (error: Error) => void) {
  const name = '/controller/get_state';
  const bridge = createRos2Bridge(socket, {
    services: [{ name, type: 'lifecycle_msgs/srv/GetState' }],
    onError,
  });
  return {
    bridge,
    async active() {
      if (!bridge.hasService(name)) return false;
      return readRos2State(await bridge.callService(name, ros2GetState())).id === 3;
    },
  };
}
export function driveRover(robot: UrdfRobot, map: Ros2ViperJoints, data: Uint8Array) {
  applyRos2ViperDriver(robot, map, ros2ViperState(undefined, data), 0.01);
}

export function gradeBeam(mesh: CosseratFiberSection, density: number) {
  return cosseratFiberProperties(mesh, density);
}
export function tireCurve(load: TMsimpleEstimateOptions) {
  return estimateTMsimpleTire(load);
}
export type ChainReplayBindings = BoxShapeSlots;

export function renderScene(w: World, flags: number): DebugRenderBuffers {
  return debugRender(w, { flags });
}
export function parseTireCalibration(tir: string, options: Pac02TirOptions) {
  return loadPac02Tir(tir, options);
}
export function sampleMechanism(scene: Scenario, options: Fmi3ExportOptions) {
  const model = exportFmi3ModelExchange(scene, options);
  return { names: model.description.continuousStates, unit: model.instantiate() };
}

export function makeFabric(warp: SoftSpring, weft: SoftSpring, shear: SoftSpring): SoftMesh {
  return softClothAnisotropic([0, 0, 0], [0.1, 0, 0], [0, 0, 0.1], 4, 3, warp, weft, shear);
}
export function inspectCollisionScene(w: World, bindings: BoxQueryBindings) {
  const index = createBoxQueryIndex(w, bindings);
  const visit = visitRayHits(w, [0, 0, 0], [1, 0, 0], (hit) => hit.fraction);
  return { index, visit };
}
export const calibratedTire = loadFialaTireJson;
export const pressureShell = softSphere([0, 0, 0], 1, 2);

export function fractureRope(s: SoftBody, edge: number): SoftRopeSplit | null {
  setSoftMaterial(s, { plasticFlow: 'tension', plasticModel: 'rapier' });
  return splitSoftRope(s, edge, { minPiece: 2 });
}
export const rubberLaw = mooneyRivlin;
export function foldedPlate(options: TriangleShellOptions) {
  return createTriangleShell(options);
}
export function orderedFrames(hits: readonly BoxHitEvent[]) {
  return hits.map((x) => x.frame);
}
export type RearLeafSprings = VehicleLeafAxleOptions;

export function inspectElasticity(
  b: SoftBody,
  material: SoftElasticity,
  report: SoftElasticReport
) {
  setSoftElasticity(b, material);
  return { stress: softCellResponse(b, 0).firstPiola, residual: report.relativeResidual };
}
export type OrderedTransition = BoxContactEvent;
export const loadedShell = triangleShellLoadResponse;
export type ThreeLinkRear = VehicleThreeLinkAxleOptions;

export function assignRegion(c: SoftCluster, material: SoftClusterMaterial, index: number) {
  setSoftClusterMaterial(c, material);
  return softCellPlasticDeformation(c.body, index);
}
export function impactIndices(hit: BoxContinuousImpact) {
  return [hit.childIndexA, hit.childIndexB, hit.triangleIndexA, hit.triangleIndexB];
}
export type FrontAssembly = [VehicleMacPhersonOptions, VehiclePitmanOptions];
export const laminatedPanel = { createSparseAncfShell, ancfShellPoint, ancfShellResultant };

export function cutSolid(body: SoftBody, blade: number[][]): SoftCellSplit | null {
  return splitSoftCells(body, blade);
}
export function directedVisitors(bytes: Uint8Array) {
  return replayBoxRecording(bytes, {
    sensorTiming: 'box',
    sensorCallbacks: 'box',
    sweepCallbacks: 'box',
  });
}
export type CoupledInputs = [AncfShellSphereContact, ShaftDrivelineOptions];
export const spindleControls = { stepShaftDriveline, sampleTireSinglePoint };
