/** Shape records, matching the `SHAPES` catalog and fourJS's shape union. */

import type { NumericInput } from './numeric';

/** A ball. */
export interface SphereShape {
  /** Shape type. */
  readonly type: 'sphere';
  /** Radius, metres, > 0. */
  readonly radius: number;
}

/** A box centred on the body frame. */
export interface BoxShape {
  /** Shape type. */
  readonly type: 'box';
  /** Half the size along each body axis, metres, each > 0. */
  readonly halfExtents: NumericInput;
}

/** A capsule along local +Y. Total height is `2 * (halfHeight + radius)`. */
export interface CapsuleShape {
  /** Shape type. */
  readonly type: 'capsule';
  /** Radius of the caps and the cylinder, metres, > 0. */
  readonly radius: number;
  /** Half the length of the cylindrical section only, metres, > 0. */
  readonly halfHeight: number;
}

/** A disc (2-D). */
export interface CircleShape {
  /** Shape type. */
  readonly type: 'circle';
  /** Radius, metres, > 0. */
  readonly radius: number;
}

/** A rectangle centred on the body frame (2-D). */
export interface RectangleShape {
  /** Shape type. */
  readonly type: 'rectangle';
  /** Half the size along each body axis, `[x, y]`, metres, each > 0. */
  readonly halfExtents: NumericInput;
}

/** A stadium along local +Y (2-D). */
export interface Capsule2dShape {
  /** Shape type. */
  readonly type: 'capsule2d';
  /** Radius of the caps, metres, > 0. */
  readonly radius: number;
  /** Half the length of the straight section, metres, > 0. */
  readonly halfHeight: number;
}

/** A convex polygon, counter-clockwise, with its centroid at the body origin (2-D). */
export interface PolygonShape {
  /** Shape type. */
  readonly type: 'polygon';
  /** Corners `[x, y]`, at least three. */
  readonly vertices: readonly NumericInput[];
}

/** Solid convex hull of at least four noncoplanar local points. */
export interface ConvexPolyhedronShape {
  readonly type: 'convexPolyhedron';
  /** Optional outward-wound index triples of a closed convex surface.
   * Their order defines face and edge identifiers for feature queries. */
  readonly indices?: readonly NumericInput[];
  readonly vertices: readonly NumericInput[];
}

/** A line segment without thickness (3-D). */
export interface SegmentShape {
  readonly type: 'segment';
  readonly vertices: readonly [NumericInput, NumericInput];
}

/** A two-sided line segment without thickness (2-D). */
export interface Segment2dShape {
  readonly type: 'segment2d';
  readonly vertices: readonly [NumericInput, NumericInput];
}

/** One two-sided triangle without thickness (3-D). */
export interface TriangleShape {
  readonly type: 'triangle';
  readonly vertices: readonly [NumericInput, NumericInput, NumericInput];
}

/** A box swept by a sphere. Half extents describe the inner box. */
export interface RoundedBoxShape extends Omit<BoxShape, 'type'> {
  readonly type: 'roundedBox';
  /** Positive radius added outside the box, in metres. */
  readonly borderRadius: number;
}

/** A rectangle swept by a disc. Half extents describe the inner rectangle. */
export interface RoundedRectangleShape extends Omit<RectangleShape, 'type'> {
  readonly type: 'roundedRectangle';
  /** Positive radius added outside the rectangle, in metres. */
  readonly borderRadius: number;
}

/** A counter-clockwise convex core swept by a disc, centred on the final centroid. */
export interface RoundedPolygonShape {
  readonly type: 'roundedPolygon';
  readonly vertices: readonly NumericInput[];
  /** Positive radius added outside the polygon, in metres. */
  readonly borderRadius: number;
}

/** A local Y cylinder swept by a sphere. Both dimensions describe the core. */
export interface RoundedCylinderShape extends Omit<CylinderShape, 'type'> {
  readonly type: 'roundedCylinder';
  /** Positive radius added outside the cylinder, in metres. */
  readonly borderRadius: number;
}

/** A sphere-swept cone on local Y, centred on its rounded volume centroid. */
export interface RoundedConeShape extends Omit<ConeShape, 'type'> {
  readonly type: 'roundedCone';
  /** Positive radius added outside the cone, in metres. */
  readonly borderRadius: number;
}

/** A solid obtained by sweeping a sphere over a non-collinear triangular core. */
export interface RoundedTriangleShape extends Omit<TriangleShape, 'type'> {
  readonly type: 'roundedTriangle';
  /** Positive radius added on both sides of the triangle, in metres. */
  readonly borderRadius: number;
}

/** A sphere-swept convex hull with vertices relative to the final centroid. */
export interface RoundedConvexPolyhedronShape extends Omit<ConvexPolyhedronShape, 'type'> {
  readonly type: 'roundedConvexPolyhedron';
  /** Positive radius added outside the hull, in metres. */
  readonly borderRadius: number;
}

/** Closed half-space through the local origin. The normal points into free space. */
export interface HalfSpaceShape {
  readonly type: 'halfSpace';
  readonly normal: NumericInput;
}

/** Closed half-plane through the local origin, with a two-component outward normal. */
export interface HalfSpace2dShape {
  readonly type: 'halfSpace2d';
  readonly normal: NumericInput;
}

/** Any shape in the `SHAPES` catalog. */
export type ShapeDescriptor =
  | HalfSpaceShape
  | HalfSpace2dShape
  | RoundedBoxShape
  | RoundedRectangleShape
  | RoundedPolygonShape
  | RoundedCylinderShape
  | RoundedConeShape
  | RoundedTriangleShape
  | RoundedConvexPolyhedronShape
  | CylinderShape
  | ConeShape
  | SegmentShape
  | Segment2dShape
  | TriangleShape
  | ConvexPolyhedronShape
  | SphereShape
  | BoxShape
  | CapsuleShape
  | CircleShape
  | RectangleShape
  | Capsule2dShape
  | PolygonShape;

/** Local +Y axis, centred on its mass centroid. */
export interface CylinderShape {
  readonly type: 'cylinder';
  readonly radius: number;
  readonly halfHeight: number;
}
/** Apex at +1.5 half-heights and base at -0.5 half-heights, with mass centroid at the origin. */
export interface ConeShape {
  readonly type: 'cone';
  readonly radius: number;
  readonly halfHeight: number;
}
