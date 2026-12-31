/** Collider geometry, material and interaction settings. */

import type { CombineRule, MaterialFieldName } from '../catalog/materials';
import type { NumericInput } from './numeric';
import type { BodyHandle } from './body';
import type { ShapeDescriptor } from './shape';

/** Opaque collider handle, unique within its world. */
export type ColliderHandle = number & { readonly __physjsBrand: 'ColliderHandle' };

/** An attached one-sided chain. Handles are unique within their world. */
export type ChainHandle = number & { readonly __physjsBrand: 'ChainHandle' };

/** How discrete contacts are assigned to adjacent one-sided segments. */
export type ChainCornerPolicy = 'unique' | 'box2d';

/** Body-local chain topology. Segment i starts at vertex i. */
export interface ChainRecord {
  readonly body: BodyHandle;
  readonly closed: boolean;
  /** Discrete contact ownership at shared vertices. Omitted for unique ownership. */
  readonly cornerPolicy?: ChainCornerPolicy;
  readonly vertices: readonly (readonly number[])[];
  readonly ghostBefore?: readonly number[];
  readonly ghostAfter?: readonly number[];
  readonly handles: readonly ColliderHandle[];
}

/** Unsigned 32-bit integer or unsigned 64-bit bigint bitmask. */
export type GroupMask = number | bigint;

/**
 * Two-way collision or solver filter. Each mask may be an unsigned 32-bit `number`
 * (`0..0xffffffff`) or an unsigned 64-bit `bigint` (`0n..0xffffffffffffffffn`).
 * When both colliders share a non-zero signed 32-bit `groupIndex`, positive overrides
 * the bitmasks to always allow and negative overrides to always exclude.
 */
export interface InteractionGroups {
  readonly membership: GroupMask;
  readonly filter: GroupMask;
  readonly groupIndex?: number;
}

/** Combination rules for contact materials. */
export type MaterialRules = Partial<Readonly<Record<MaterialFieldName, CombineRule>>>;

/** Limits that control contact event reporting. */
export interface ContactEventThresholds {
  /** Force threshold (N). Defaults to zero with CONTACT_FORCE_EVENTS. Otherwise omit to opt out. */
  readonly contactForceThreshold?: number;
  /** Report impacts faster than this approach speed (m/s). Omit to opt out. */
  readonly hitSpeedThreshold?: number;
}

interface InteractionSettings extends ContactEventThresholds {
  /** Optional combination rule per coefficient. */
  readonly combine?: MaterialRules;
  /** For segment2d (front faces right of v0->v1) and triangle (front faces (v1-v0)x(v2-v0)). */
  readonly oneSided?: boolean;
  /** Discrete one-sided chain contacts. 'box2d' allows both segments to report a corner. */
  readonly cornerPolicy?: ChainCornerPolicy;
  /** Dimensionless rolling resistance using the larger contact radius. Includes twist in 3D. */
  readonly rollingResistance?: number;
  /** Maximum rolling angular impulse per unit normal impulse, metres. */
  readonly rollingFriction?: number;
  /** Maximum twisting angular impulse per unit normal impulse, metres. */
  readonly spinningFriction?: number;
  /** Young's modulus (Pa) for per-collider Chrono Smooth Contact (SMC). Infinity or omitted is rigid. */
  readonly youngModulus?: number;
  /** Poisson's ratio in [0, 0.5) for SMC contact compliance. Defaults to 0.3 when SMC is active. */
  readonly poissonRatio?: number;
  /** Adhesive load (N for 'constant' model) or work of adhesion (J/m^2 for 'dmt' model), >= 0. */
  readonly adhesion?: number;
  /** Optional application-defined non-negative integer material ID for custom contact mixing callbacks. Defaults to 0. */
  readonly userMaterialId?: number;
  /** Outward distance in metres added to physical contacts only. Defaults to zero. */
  readonly contactSkin?: number;
  /** Request sensor events instead of force-producing contacts. Defaults to false. */
  readonly sensor?: boolean;
  /** Include in queries, contacts and overlap events. Defaults to true. */
  readonly enabled?: boolean;
  /** Bitwise OR of ActiveCollisionTypes. If either collider sets this field,
   * the pair is detected when either mask accepts the two attached body types.
   * The implicit peer mask in this mode is ActiveCollisionTypes.DEFAULT. */
  readonly activeCollisionTypes?: number;
  /** Bitwise OR of ActiveEvents. If either side sets this field, collision
   * transitions require a subscription. Hit-speed reporting is independent. */
  readonly activeEvents?: number;
  /** Bitwise OR of ActiveHooks. Defaults to no pair filter callbacks. */
  readonly activeHooks?: number;
  /** Detection stage. Defaults to all bits set. */
  readonly collisionGroups?: InteractionGroups;
  /** Impulse stage. Defaults to all bits set. */
  readonly solverGroups?: InteractionGroups;
  /** Include mass and inertia even while disabled. Defaults to true. */
  readonly contributesMass?: boolean;
}

/** Fixed mass properties in the collider's own geometry frame. */
export interface ColliderMassProperties {
  /** Mass in kilograms. */
  readonly mass: number;
  /** Centre of mass in metres, relative to the shape origin. Defaults to zero. */
  readonly centroid?: NumericInput;
  /** One polar moment in 2D or three principal moments in 3D, in kg m². */
  readonly inertia: NumericInput;
  /** Orientation of the principal axes within the shape, [w,x,y,z] in 3D only. */
  readonly rotation?: NumericInput;
}

/** What `addCollider` takes. */
export interface ColliderDescriptor extends InteractionSettings {
  /** Suppress internal contact normals between opted-in faceted or triangle parts of this body. */
  readonly fixInternalEdges?: boolean;
  /** Rounded shapes include the border by default. A planar triangle may instead
   * use the polar moment of the core about its first vertex. */
  readonly massModel?: 'full' | 'core' | 'firstVertex';
  /** Hold a mass or a full set of inertial properties fixed across shape edits.
   * Overrides the supplied density until setDensity restores uniform material. */
  readonly massOverride?: number | ColliderMassProperties;
  /** Velocity of the surface in collider-local coordinates, m/s. Only tangential motion drives contact. */
  readonly surfaceVelocity?: NumericInput;
  /** Neighboring vertices in segment-local coordinates for one-sided endpoint filtering. */
  readonly ghostBefore?: NumericInput;
  readonly ghostAfter?: NumericInput;
  /** Displacement in body coordinates in metres. */
  readonly offset?: NumericInput;
  /** Local orientation, [w,x,y,z] in 3D or [angle] in 2D. */
  readonly rotation?: NumericInput;
  /** Collision shape, centred on its local origin. */
  readonly shape: ShapeDescriptor;
  /** Mass per unit volume, kg/m^3, > 0. */
  readonly density: number;
  /** Coulomb friction coefficient, >= 0. Defaults to `MATERIAL_FIELDS.friction`. */
  readonly friction?: number;
  /** Restitution from 0 to 1. Defaults to `MATERIAL_FIELDS.restitution`. */
  readonly restitution?: number;
  /** Optional application metadata associated with this collider. */
  readonly userData?: unknown;
}

/** Signed integer grid coordinates are relative to a body-local origin. */
export type VoxelGridHandle = number & { readonly __physjsBrand: 'VoxelGridHandle' };

/** Opaque handle to a live editable 2D or 3D heightfield on a body. */
export type HeightfieldHandle = number & { readonly __physjsBrand: 'HeightfieldHandle' };

/** Material properties applied to one or more heightfield cells. */
export type HeightfieldMaterial = Partial<Record<MaterialFieldName, number>>;

/** Stored state of a live 2D or 3D heightfield attached to a body. */
export interface HeightfieldRecord {
  readonly body: BodyHandle;
  readonly dims: 2 | 3;
  /** Row-major flat vertex heights (`NaN` marks a missing vertex / hole). */
  readonly heights: Float64Array;
  /** Grid vertex counts: `[cols]` in 2D, `[cols, rows]` in 3D. */
  readonly size: readonly number[];
  readonly origin: readonly number[];
  readonly spacing: readonly number[];
  /** Optional cell-level hole mask (`1` = hole, `0` = solid). */
  readonly holes?: Uint8Array;
  /** Optional material palette applied over `settings`. */
  readonly materials?: readonly HeightfieldMaterial[];
  /** Optional per-cell palette index into `materials`. */
  readonly materialIds?: Uint32Array;
  /** 2D one-sided orientation (front faces +Y). */
  readonly oneSided?: boolean;
  /** 2D one-sided corner ownership policy. */
  readonly cornerPolicy?: ChainCornerPolicy;
  /** 3D alternate cell diagonal split. */
  readonly clockwise?: boolean;
  /** Shared surface defaults applied when creating or refilling cells. */
  readonly settings: Partial<
    Omit<
      ColliderDescriptor,
      'shape' | 'offset' | 'rotation' | 'density' | 'contributesMass' | 'userData'
    >
  >;
  /** Per-cell handle table (`0` for holes; 1 entry per cell in 2D, 2 entries per cell in 3D). */
  readonly cellHandles: Uint32Array;
  /** Active collider handles owned by this heightfield. */
  readonly handles: readonly ColliderHandle[];
}

/** Shared material and interaction settings for a sparse grid's packed solids. */
export type VoxelSettings = Omit<
  ColliderDescriptor,
  | 'shape'
  | 'offset'
  | 'rotation'
  | 'fixInternalEdges'
  | 'massModel'
  | 'massOverride'
  | 'oneSided'
  | 'cornerPolicy'
  | 'ghostBefore'
  | 'ghostAfter'
  | 'userData'
>;

/** Stored voxel grid and its collider associations. */
export interface VoxelGridRecord {
  readonly body: BodyHandle;
  readonly origin: readonly number[];
  readonly voxelSize: readonly number[];
  readonly cells: readonly (readonly number[])[];
  readonly settings: VoxelSettings;
  readonly neighbors: readonly VoxelGridHandle[];
  /** Subset of neighbors using live coplanar faces instead of a common lattice. */
  readonly surfaceNeighbors?: readonly VoxelGridHandle[];
  /** Rest offsets in cells for links to grids on other bodies, keyed by grid. */
  readonly neighborShifts?: ReadonlyMap<VoxelGridHandle, readonly number[]>;
  readonly handles: readonly ColliderHandle[];
}

/** A packed box. The integer upper bound is exclusive. Each hidden face
 * patch is an axis, a sign and two bounding corners in box-local metres. */
export interface VoxelBlock {
  readonly grid: VoxelGridHandle;
  readonly min: readonly number[];
  readonly max: readonly number[];
  readonly hidden: readonly (readonly [number, number, readonly number[], readonly number[]])[];
  /** Cached faces at the rest shift. An empty list marks a linked box that may meet another chunk after motion. */
  readonly adjacent?: readonly {
    readonly body: BodyHandle;
    readonly collider: ColliderHandle;
    readonly offset: readonly number[];
    readonly patch: VoxelBlock['hidden'][number];
  }[];
}

/** A stored collider and its mass properties from MathTS `massProperties`. */
export interface ColliderRecord extends InteractionSettings {
  /** Circular-pocket rim of a routed single-pin drive. Lengths in metres. */
  readonly trackPocket?: {
    readonly teeth: number;
    readonly phase: number;
    readonly orbit: number;
    readonly radius: number;
  };
  /** A roller proxy engages its own sprocket. Other shoe surfaces bypass that pair. */
  readonly trackShoe?: { readonly sprocket: BodyHandle; readonly roller: boolean };
  /** Original placement, retained across automatic changes of principal axes. */
  readonly authoredPose?: {
    readonly position: readonly number[];
    readonly rotation: readonly number[];
  };
  /** Treat adjacent compatible parts on this body as a union during contact. */
  readonly fixInternalEdges?: boolean;
  /** Omitted for the default full-volume model. */
  readonly massModel?: 'core' | 'firstVertex';
  /** Fixed mass or inertia in collider-local coordinates. */
  readonly massOverride?: number | ColliderMassProperties;
  /** Shift from the geometry origin to the mass centroid, in body axes (m). */
  readonly centroidOffset?: readonly [number, number, number];
  /** Present only on a packed solid owned by a sparse grid. */
  readonly voxel?: VoxelBlock;
  /** Present only on segments whose topology belongs to an attached chain. */
  readonly parentChain?: ChainHandle;
  /** Present only on colliders owned by a live editable heightfield. */
  readonly parentHeightfield?: HeightfieldHandle;
  readonly surfaceVelocity?: readonly [number, number, number];
  /** Signed changes in edge direction at the start and end of a one-sided chain segment. */
  readonly previousTurn?: number;
  readonly nextTurn?: number;
  /** Body the collider is attached to. */
  readonly body: BodyHandle;
  /** Validated copy of the shape. */
  readonly shape: ShapeDescriptor;
  /** Density, kg/m^3. */
  readonly density: number;
  /** Mass, kg. */
  readonly mass: number;
  /** Body-relative displacement as a 3-vector, metres. */
  readonly offset?: readonly [number, number, number];
  /** Body-relative unit quaternion in wxyz order. */
  readonly rotation?: readonly [number, number, number, number];
  /** Upper off-diagonal entries xy, xz and yz of the inertia tensor about the body origin. */
  readonly crossInertia?: readonly [number, number, number];
  /** Diagonal entries of inertia about the body origin, kg m^2. */
  readonly inertia: readonly [number, number, number];
  /** Friction coefficient. */
  readonly friction: number;
  /** Restitution. */
  readonly restitution: number;
}

/** Colliders of a world, keyed by handle. */
export interface ColliderStore {
  /** Sparse grids and neighbor links participate in world snapshots. */
  voxels?: { next: number; byHandle: Map<VoxelGridHandle, VoxelGridRecord> };
  /** Present after the first attached chain. Included in world snapshots. */
  chains?: { next: number; byHandle: Map<ChainHandle, ChainRecord> };
  /** Present after the first live heightfield. Included in world snapshots. */
  heightfields?: { next: number; byHandle: Map<HeightfieldHandle, HeightfieldRecord> };
  /** Next handle to hand out. */
  next: number;
  /** Live colliders. */
  readonly byHandle: Map<ColliderHandle, ColliderRecord>;
}
