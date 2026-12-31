import {
  createAncfShell,
  createSparseAncfShell,
  type AncfShell,
  type SparseAncfShell,
  type AncfShellInput as AncfShellOptions,
} from './ancf-shell';
export * from './ancf-shell';
export {
  createAncfShellCoupling,
  stepCoupledAncfShell,
  snapshotAncfShellCoupling,
  restoreAncfShellCoupling,
  type AncfShellBinding,
  type AncfShellCoupling,
  type AncfShellCouplingOptions,
  type AncfShellCouplingReport,
} from './ancf-shell-coupling';
export * from './ancf-shell-impact';
import {
  createTriangleShell,
  createSparseTriangleShell,
  type TriangleShell,
  type SparseTriangleShell,
  type TriangleShellOptions,
} from './triangle-shell';
export * from './triangle-shell';
import {
  createAncfBeam,
  createSparseAncfBeam,
  type AncfBeam,
  type SparseAncfBeam,
  type AncfBeamInput,
} from './ancf-beam';
export * from './ancf-beam';
import {
  createAncfCable,
  createSparseAncfCable,
  type AncfCable,
  type SparseAncfCable,
  type AncfCableOptions,
} from './ancf-cable';
export * from './ancf-cable';
export * from './ancf-coupling';
export type {
  SpatialLinearOptions,
  SpatialLinearReport,
  SparseSpatialSolverOptions,
  SparseSpatialSolveResult,
} from './spatial-linear';
import {
  createSparseSpatialShell,
  type SparseSpatialShell,
  createSpatialShell,
  type SpatialShell,
  type SpatialShellOptions,
} from './spatial-shell';
export * from './spatial-shell';
import { parseDocument, stringify } from 'yaml';
import { fields } from './common';
import {
  createSolid,
  createSparseSolid,
  type Solid,
  type SparseSolid,
  type SolidOptions,
} from './solid';
import { createFrame, type Frame, type FrameInput } from './frame';
import {
  createStructure,
  createSparseStructure,
  type Structure,
  type SparseStructure,
  type StructureOptions,
} from './structure';
import { createFluid, type Fluid, type FluidOptions } from './fluid';
import { createGranular, type Granular, type GranularOptions } from './granular';
import { createPeridynamics, type Peridynamics, type PeridynamicsOptions } from './peridynamics';
import { createShell, type Shell, type ShellOptions } from './shell';
import {
  createPlastic,
  createSparsePlastic,
  type Plastic,
  type SparsePlastic,
  type PlasticOptions,
} from './plastic';
import {
  createFinitePlastic,
  createSparseFinitePlastic,
  type FinitePlastic,
  type SparseFinitePlastic,
  type FinitePlasticOptions,
} from './finite-plastic';
import {
  createPlanarBeam,
  createSparsePlanarBeam,
  type PlanarBeam,
  type SparsePlanarBeam,
  type PlanarBeamOptions,
} from './planar-beam';
import {
  createSparseSpatialBeam,
  type SparseSpatialBeam,
  createSpatialBeam,
  type SpatialBeam,
  type SpatialBeamInput,
} from './spatial-beam';
export * from './spatial-beam';
export * from './adaptive';
export * from './planar-beam';
export * from './plastic';
export * from './finite-plastic';
export {
  createShell,
  solveShell,
  stepShell,
  shellEnergy,
  shellResponse,
  type Shell,
  type ShellElement,
  type ShellNode,
  type ShellOptions,
  type ShellResponse,
  type LayeredShellElement,
  type ShellLayer,
  type ShellLayerFace,
  type ShellLayerResponse,
} from './shell';
export * from './granular';
export * from './peridynamics';
export * from './solid';
export * from './frame';
export * from './structure';
import {
  createThermal,
  createSparseThermal,
  type Thermal,
  type SparseThermal,
  type ThermalOptions,
} from './thermal';
export * from './thermal';
import {
  createElectrostatic,
  createSparseElectrostatic,
  type Electrostatic,
  type SparseElectrostatic,
  type ElectrostaticOptions,
} from './electrostatic';
export * from './electrostatic';
import {
  createThermoelastic,
  createSparseThermoelastic,
  type Thermoelastic,
  type SparseThermoelastic,
  type ThermoelasticOptions,
} from './thermoelastic';
export * from './thermoelastic';
export {
  sparseStructureModes,
  SparseModeError,
  type SparseModeOptions,
  type SparseModeReport,
} from './sparse-modes';
import {
  createWarpingFrame,
  createSparseWarpingFrame,
  type WarpingFrame,
  type SparseWarpingFrame,
  type WarpingFrameInput,
} from './warping-frame';
export * from './warping-frame';
import {
  createWagnerFrame,
  createSparseWagnerFrame,
  type WagnerFrame,
  type SparseWagnerFrame,
  type WagnerFrameOptions,
} from './wagner-frame';
export * from './wagner-frame';
export {
  createFluid,
  stepFluid,
  fluidTimeStep,
  type Fluid,
  type FluidOptions,
  type FluidBounds,
} from './fluid';
export {
  coupleFluid,
  coupleGranular,
  stepCoupledGranular,
  type GranularCouplingOptions,
  type GranularCouplingReport,
  type GranularBoundaryLoad,
} from './coupling';

/** Supported continuum model instances. */
export type Continuum =
  | Electrostatic
  | SparseElectrostatic
  | Thermal
  | SparseThermal
  | Thermoelastic
  | SparseThermoelastic
  | TriangleShell
  | SparseTriangleShell
  | AncfShell
  | SparseAncfShell
  | AncfBeam
  | SparseAncfBeam
  | AncfCable
  | SparseAncfCable
  | Structure
  | SparseStructure
  | Solid
  | SparseSolid
  | Frame
  | WarpingFrame
  | SparseWarpingFrame
  | WagnerFrame
  | SparseWagnerFrame
  | Fluid
  | Granular
  | Peridynamics
  | Shell
  | Plastic
  | SparsePlastic
  | FinitePlastic
  | SparseFinitePlastic
  | SpatialShell
  | SparseSpatialShell
  | SpatialBeam
  | SparseSpatialBeam
  | PlanarBeam
  | SparsePlanarBeam;

/** Input description for a continuum model. */
export type ContinuumScenario =
  | { readonly version: 1; readonly type: 'electrostatic'; readonly options: ElectrostaticOptions }
  | {
      readonly version: 1;
      readonly type: 'sparse-electrostatic';
      readonly options: ElectrostaticOptions;
    }
  | { readonly version: 1; readonly type: 'thermal'; readonly options: ThermalOptions }
  | { readonly version: 1; readonly type: 'sparse-thermal'; readonly options: ThermalOptions }
  | { readonly version: 1; readonly type: 'thermoelastic'; readonly options: ThermoelasticOptions }
  | {
      readonly version: 1;
      readonly type: 'sparse-thermoelastic';
      readonly options: ThermoelasticOptions;
    }
  | { readonly version: 1; readonly type: 'triangle-shell'; readonly options: TriangleShellOptions }
  | {
      readonly version: 1;
      readonly type: 'sparse-triangle-shell';
      readonly options: TriangleShellOptions;
    }
  | { readonly version: 1; readonly type: 'wagner-frame'; readonly options: WagnerFrameOptions }
  | {
      readonly version: 1;
      readonly type: 'sparse-wagner-frame';
      readonly options: WagnerFrameOptions;
    }
  | { readonly version: 1; readonly type: 'warping-frame'; readonly options: WarpingFrameInput }
  | {
      readonly version: 1;
      readonly type: 'sparse-warping-frame';
      readonly options: WarpingFrameInput;
    }
  | { readonly version: 1; readonly type: 'ancf-shell'; readonly options: AncfShellOptions }
  | { readonly version: 1; readonly type: 'sparse-ancf-shell'; readonly options: AncfShellOptions }
  | { readonly version: 1; readonly type: 'ancf-beam'; readonly options: AncfBeamInput }
  | { readonly version: 1; readonly type: 'sparse-ancf-beam'; readonly options: AncfBeamInput }
  | { readonly version: 1; readonly type: 'ancf-cable'; readonly options: AncfCableOptions }
  | { readonly version: 1; readonly type: 'sparse-ancf-cable'; readonly options: AncfCableOptions }
  | {
      readonly version: 1;
      readonly type: 'sparse-spatial-shell';
      readonly options: SpatialShellOptions;
    }
  | { readonly version: 1; readonly type: 'spatial-shell'; readonly options: SpatialShellOptions }
  | {
      readonly version: 1;
      readonly type: 'sparse-spatial-beam';
      readonly options: SpatialBeamInput;
    }
  | { readonly version: 1; readonly type: 'spatial-beam'; readonly options: SpatialBeamInput }
  | { readonly version: 1; readonly type: 'sparse-solid'; readonly options: SolidOptions }
  | {
      readonly version: 1;
      readonly type: 'sparse-planar-beam';
      readonly options: PlanarBeamOptions;
    }
  | { readonly version: 1; readonly type: 'planar-beam'; readonly options: PlanarBeamOptions }
  | { readonly version: 1; readonly type: 'finite-plastic'; readonly options: FinitePlasticOptions }
  | {
      readonly version: 1;
      readonly type: 'sparse-finite-plastic';
      readonly options: FinitePlasticOptions;
    }
  | { readonly version: 1; readonly type: 'plastic'; readonly options: PlasticOptions }
  | { readonly version: 1; readonly type: 'sparse-plastic'; readonly options: PlasticOptions }
  | { readonly version: 1; readonly type: 'sparse-structure'; readonly options: StructureOptions }
  | { readonly version: 1; readonly type: 'shell'; readonly options: ShellOptions }
  | { readonly version: 1; readonly type: 'peridynamics'; readonly options: PeridynamicsOptions }
  | { readonly version: 1; readonly type: 'frame'; readonly options: FrameInput }
  | { readonly version: 1; readonly type: 'solid'; readonly options: SolidOptions }
  | { readonly version: 1; readonly type: 'structure'; readonly options: StructureOptions }
  | { readonly version: 1; readonly type: 'granular'; readonly options: GranularOptions }
  | { readonly version: 1; readonly type: 'fluid'; readonly options: FluidOptions };

/** Construct the model selected by the scenario. */
export function createContinuum(scenario: ContinuumScenario): Continuum {
  fields('continuum', scenario, ['version', 'type', 'options']);
  if (scenario.version !== 1) throw new RangeError('Expected continuum version 1');
  if (scenario.type === 'triangle-shell') return createTriangleShell(scenario.options);
  if (scenario.type === 'sparse-triangle-shell') return createSparseTriangleShell(scenario.options);
  if (scenario.type === 'ancf-shell') return createAncfShell(scenario.options);
  if (scenario.type === 'sparse-ancf-shell') return createSparseAncfShell(scenario.options);
  if (scenario.type === 'ancf-beam') return createAncfBeam(scenario.options);
  if (scenario.type === 'sparse-ancf-beam') return createSparseAncfBeam(scenario.options);
  if (scenario.type === 'ancf-cable') return createAncfCable(scenario.options);
  if (scenario.type === 'sparse-ancf-cable') return createSparseAncfCable(scenario.options);
  if (scenario.type === 'peridynamics') return createPeridynamics(scenario.options);
  if (scenario.type === 'sparse-spatial-shell') return createSparseSpatialShell(scenario.options);
  if (scenario.type === 'spatial-shell') return createSpatialShell(scenario.options);
  if (scenario.type === 'sparse-spatial-beam') return createSparseSpatialBeam(scenario.options);
  if (scenario.type === 'spatial-beam') return createSpatialBeam(scenario.options);
  if (scenario.type === 'sparse-planar-beam') return createSparsePlanarBeam(scenario.options);
  if (scenario.type === 'planar-beam') return createPlanarBeam(scenario.options);
  if (scenario.type === 'finite-plastic') return createFinitePlastic(scenario.options);
  if (scenario.type === 'sparse-finite-plastic') return createSparseFinitePlastic(scenario.options);
  if (scenario.type === 'sparse-plastic') return createSparsePlastic(scenario.options);
  if (scenario.type === 'plastic') return createPlastic(scenario.options);
  if (scenario.type === 'shell') return createShell(scenario.options);
  if (scenario.type === 'wagner-frame') return createWagnerFrame(scenario.options);
  if (scenario.type === 'sparse-wagner-frame') return createSparseWagnerFrame(scenario.options);
  if (scenario.type === 'warping-frame') return createWarpingFrame(scenario.options);
  if (scenario.type === 'sparse-warping-frame') return createSparseWarpingFrame(scenario.options);
  if (scenario.type === 'frame') return createFrame(scenario.options);
  if (scenario.type === 'sparse-structure') return createSparseStructure(scenario.options);
  if (scenario.type === 'electrostatic') return createElectrostatic(scenario.options);
  if (scenario.type === 'sparse-electrostatic') return createSparseElectrostatic(scenario.options);
  if (scenario.type === 'thermal') return createThermal(scenario.options);
  if (scenario.type === 'sparse-thermal') return createSparseThermal(scenario.options);
  if (scenario.type === 'thermoelastic') return createThermoelastic(scenario.options);
  if (scenario.type === 'sparse-thermoelastic') return createSparseThermoelastic(scenario.options);
  if (scenario.type === 'structure') return createStructure(scenario.options);
  if (scenario.type === 'sparse-solid') return createSparseSolid(scenario.options);
  if (scenario.type === 'solid') return createSolid(scenario.options);
  if (scenario.type === 'fluid') return createFluid(scenario.options);
  if (scenario.type === 'granular') return createGranular(scenario.options);
  throw new RangeError(
    'Expected structure, sparse-structure, thermal, sparse-thermal, thermoelastic, sparse-thermoelastic, electrostatic, sparse-electrostatic, frame, warping-frame, sparse-warping-frame, wagner-frame, sparse-wagner-frame, ancf-beam, sparse-ancf-beam, ancf-shell, sparse-ancf-shell, ancf-cable, sparse-ancf-cable, planar-beam, sparse-planar-beam, spatial-beam, sparse-spatial-beam, shell, triangle-shell, sparse-triangle-shell, spatial-shell, sparse-spatial-shell, solid, sparse-solid, plastic, sparse-plastic, finite-plastic, sparse-finite-plastic, peridynamics, fluid or granular'
  );
}

/** Parse a JSON or YAML scenario and construct the model. */
export function loadContinuum(text: string, format: 'json' | 'yaml' = 'json'): Continuum {
  if (format === 'json') return createContinuum(JSON.parse(text) as ContinuumScenario);
  if (format !== 'yaml') throw new RangeError('Expected json or yaml');
  const doc = parseDocument(text, { schema: 'core', resolveKnownTags: false });
  const error = doc.errors[0] ?? doc.warnings[0];
  if (error) throw error;
  return createContinuum(doc.toJS({ maxAliasCount: 0 }) as ContinuumScenario);
}

/** Encode a continuum scenario for storage. */
export function serializeContinuum(
  scenario: ContinuumScenario,
  format: 'json' | 'yaml' = 'json'
): string {
  if (format !== 'json' && format !== 'yaml') throw new RangeError('Expected json or yaml');
  createContinuum(scenario);
  return format === 'json'
    ? JSON.stringify(scenario, null, 2)
    : stringify(scenario, { aliasDuplicateObjects: false });
}

export * from './soft-mesh';
export * from './soft-body';
export * from './soft-particle-loads';
export { isSoftBodySleeping, wakeSoftBody } from './soft-sleep';
export { softCellPlasticDeformation } from './soft-plastic';
export {
  setSoftElasticity,
  softCellResponse,
  type SoftElasticity,
  type SoftElasticReport,
} from './soft-elastic';
export { type SoftTear, softPieces, tearSoftEdges, cutSoftBody, softBlade } from './soft-cut';
export { separateSoftPieces, type SoftPiece } from './soft-pieces';
export { fractureSoftCell, type SoftFractureOptions } from './soft-fracture';
export { splitSoftCells, type SoftCellSplit } from './soft-cell-split';
export {
  setPendingSoftTears,
  getPendingSoftTears,
  type SoftTearRequest,
  type SoftRopeFractureOptions,
} from './soft-pending';
export { splitSoftRope, type SoftRopeSplit } from './soft-rope-split';
export * from './soft-step';
export {
  bindSoftSkin,
  refineSoftSurface,
  type SoftSkin,
  type SoftSkinOptions,
  type DirectSkinOptions,
} from './soft-binding';
export {
  updateSoftSkin,
  sampleSoftSkin,
  softSkinVertex,
  applySoftSkinImpulse,
  applySoftSkinForce,
  type SoftSkinPoint,
  type SoftSkinBuffers,
} from './soft-skin';
export {
  raycastSoftSkin,
  projectSoftSkin,
  type SoftSkinHit,
  type SoftSkinProjection,
} from './soft-skin-query';
export {
  type SoftCluster,
  type SoftClusterMeshOptions,
  type SoftClusterMesh,
  isSoftClusterLive,
  addSoftCluster,
  removeSoftCluster,
  type SoftClusterMaterial,
  setSoftClusterMaterial,
  setSoftClusterShapeMatching,
  getSoftClusterShapeMatching,
  softClusterState,
  setSoftClusterPinned,
  setSoftClusterTarget,
  addSoftClusterMesh,
  softClusterMeshes,
  setSoftClusterMeshEnabled,
  removeSoftClusterMesh,
  softClusterReaction,
} from './soft-cluster';
export {
  addSoftClusterProxy,
  removeSoftClusterProxy,
  syncSoftClusterProxy,
  getSoftClusterProxy,
} from './soft-cluster-proxy';
export { softClusterFrame } from './soft-cluster-frame';
export {
  softClusterMotion,
  applySoftClusterImpulse,
  applySoftClusterAngularImpulse,
  applySoftClusterForce,
  applySoftClusterTorque,
} from './soft-cluster-load';
export {
  addSoftClusterJoint,
  getSoftClusterJointControl,
  getSoftClusterJointState,
  restoreSoftClusterJointState,
  type SoftClusterJointState,
  setSoftClusterJointMotor,
  setSoftClusterJointLimits,
  removeSoftClusterJoint,
  isSoftClusterJointLive,
  type SoftClusterJoint,
  type SoftClusterJointOptions,
} from './soft-cluster-joint';
export type { SoftClusterAxisReaction } from './soft-cluster-drive';
export type { SoftClusterJointReaction, SoftClusterJointSide } from './soft-cluster-constraint';
export { createFluidMarkers, type FluidMarkerShape } from './fluid-markers';
export {
  createFluidCoupling,
  stepCoupledFluid,
  type FluidCoupling,
  type FluidBoundary,
  type FluidCouplingReport,
  type FluidBoundaryLoad,
} from './fluid-boundary';
export * from './shell-coupling';
