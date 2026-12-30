/** Planar single-pin chain routes with independently positioned rollers. */
import type { NumericInput } from '@danielsimonjr/physjs-core';
import { fields, scalar, vector } from './continuum/common';
import { readValue } from './world/validate';
import { MAX_BODIES } from './world/handles';
import type { ArticulatedTrackOptions } from './articulated-track';

/** Coordinates are [Y,Z] in metres from the sprocket centre in chassis axes. */
export interface TrackRoute {
  /** Ordered hinge centres following the bottom run in −Z. Omit the duplicate closing point. */
  readonly pins: readonly NumericInput[];
  /** Replace this outgoing hinge by a ball joint and the next by a universal.
   * Both retain their anchors. Indices start at shoe zero and wrap around the belt. */
  readonly sphericalPin?: number;
  /** Ignore contacts among the roller proxies. Shoe, terrain and obstacle collisions remain live. */
  readonly filterWheels?: boolean;
  /** Optional compound tread, backing and guide surfaces on a pocket-driven belt.
   * Dimensions in metres. Sets minimum friction and restitution mixing. */
  readonly surfaces?: {
    /** Box centres and full lengths in the local XYZ frame of one shoe. */
    readonly pads: readonly { readonly center: NumericInput; readonly size: NumericInput }[];
    /** Individual rim thickness along X and spacing between their midplanes. */
    readonly road: { readonly width: number; readonly separation: number };
    readonly idler: { readonly width: number; readonly separation: number };
    /** Shared coefficient for shoes, rollers, road wheels, idler and gear. */
    readonly restitution: number;
  };
  /** Cylinder radius, assembly phase about chassis X (rad), mass and principal moments. */
  readonly sprocket: {
    readonly radius: number;
    readonly phase?: number;
    /** Optional concave circular tooth pockets engaging two transverse rollers per shoe. */
    readonly pockets?: {
      /** Radius of the pocket centres about the axle, and of each circular recess (m). */
      readonly orbit: number;
      readonly radius: number;
      /** Distance between gear planes along local X (m). */
      readonly separation: number;
      /** Signed distances from the shoe centre along local −Z (m), front greater than rear. */
      readonly front: number;
      readonly rear: number;
      /** Roller radius (m) and coefficient of friction with the sprocket. */
      readonly rollerRadius: number;
      readonly friction: number;
    };
    readonly mass: number;
    readonly inertia: NumericInput;
  };
  readonly idler: {
    readonly center: NumericInput;
    readonly radius: number;
    readonly mass: number;
    readonly inertia: NumericInput;
  };
  /** Wheel stations ordered from the drive to the idler. Each uses track.wheelMass. */
  readonly road: {
    readonly centers: readonly NumericInput[];
    readonly radius: number;
    readonly inertia: NumericInput;
  };
  /** Principal moments of a shoe about its centre, in its local axes (kg m²). */
  readonly shoeInertia: NumericInput;
}

export type RoutedTrackOptions = Omit<
  ArticulatedTrackOptions,
  'straightShoes' | 'roadWheels' | 'doublePin' | 'band' | 'bogie' | 'distanceIdler'
> & { readonly route: TrackRoute };

function moments(v: NumericInput) {
  return readValue('track route inertia', v, { components: 3, rule: 'positive' });
}
function station(v: NumericInput): [number, number] {
  const p = readValue('track station', v, { components: 2, rule: 'finite' });
  return [p[0]!, p[1]!];
}
function roller(v: TrackRoute['sprocket'] | TrackRoute['idler']) {
  return {
    radius: scalar('roller radius', v.radius),
    mass: scalar('roller mass', v.mass),
    inertia: moments(v.inertia),
  };
}

export function trackOptions(config: ArticulatedTrackOptions | RoutedTrackOptions) {
  if (!('route' in config)) return { options: config, route: undefined };
  const route = trackRoute(config);
  const { route: _, ...common } = config;
  // Explicit pin intervals replace both generated straight runs and end arcs.
  const options: ArticulatedTrackOptions = {
    ...common,
    straightShoes: 0,
    roadWheels: route.road.centers.length,
  };
  return { options, route };
}

function contactSurfaces(o: RoutedTrackOptions) {
  const surfaces = o.route.surfaces;
  if (surfaces === undefined) return;
  fields('track surfaces', surfaces, ['pads', 'road', 'idler', 'restitution']);
  if (!o.route.sprocket.pockets)
    throw new RangeError(
      'compound shoe surfaces replace the round drive lug and require a pocket sprocket'
    );
  if (!Array.isArray(surfaces.pads) || !surfaces.pads.length)
    throw new RangeError('expected at least one shoe pad');
  const pads = Array.from(surfaces.pads, (box) => {
    fields('shoe pad', box, ['center', 'size']);
    const offset = vector('shoe pad centre', box.center);
    const halfExtents = readValue('shoe pad size', box.size, {
      components: 3,
      rule: 'positive',
    }).map((x) => x / 2);
    if (
      Math.abs(offset[0]!) + halfExtents[0]! > o.width / 2 ||
      Math.abs(offset[2]!) + halfExtents[2]! > o.pitch / 2
    )
      throw new RangeError('pad must lie within shoe width and pitch');
    return { offset, halfExtents };
  });
  function split(r: NonNullable<TrackRoute['surfaces']>['road']) {
    fields('split rim', r, ['width', 'separation']);
    const width = scalar('rim width', r.width),
      separation = scalar('rim spacing', r.separation);
    if (width >= separation || width + separation > o.width)
      throw new RangeError('expected separate rims spanning no more than the shoe width');
    return { width, separation };
  }
  return {
    pads,
    road: split(surfaces.road),
    idler: split(surfaces.idler),
    material: {
      restitution: scalar('track restitution', surfaces.restitution, 'unitInterval'),
      combine: { friction: 'min' as const, restitution: 'min' as const },
    },
  };
}

export function trackRoute(o: RoutedTrackOptions) {
  const route = o.route;
  fields('track route', route, [
    'pins',
    'sphericalPin',
    'surfaces',
    'sprocket',
    'idler',
    'road',
    'shoeInertia',
    'filterWheels',
  ]);
  for (const key of ['straightShoes', 'roadWheels', 'doublePin', 'band', 'bogie', 'distanceIdler'])
    if (key in o)
      throw new RangeError('routed single-pin tracks specify their own wheel stations and pins');
  fields('route sprocket', route.sprocket, ['radius', 'phase', 'mass', 'inertia', 'pockets']);
  fields('route idler', route.idler, ['center', 'radius', 'mass', 'inertia']);
  fields('route road wheels', route.road, ['centers', 'radius', 'inertia']);
  if (o.idlerCarrier?.wheelInertia !== undefined)
    throw new RangeError('specify idler wheel inertia in the route only');
  if (route.filterWheels !== undefined && typeof route.filterWheels !== 'boolean')
    throw new TypeError('expected boolean filterWheels');
  const pockets = route.sprocket.pockets;
  if (pockets !== undefined) {
    fields('track pockets', pockets, [
      'orbit',
      'radius',
      'separation',
      'front',
      'rear',
      'rollerRadius',
      'friction',
    ]);
    const orbit = scalar('pocket orbit', pockets.orbit),
      radius = scalar('pocket radius', pockets.radius);
    const r = scalar('roller radius', pockets.rollerRadius),
      separation = scalar('gear separation', pockets.separation);
    const front = scalar('front roller', pockets.front, 'finite'),
      rear = scalar('rear roller', pockets.rear, 'finite');
    scalar('pocket friction', pockets.friction, 'nonNegative');
    const tip = route.sprocket.radius;
    if (
      orbit <= tip ||
      orbit - radius >= tip ||
      radius >= orbit * Math.sin(Math.PI / o.teeth) ||
      r >= radius
    )
      throw new RangeError(
        'expected separated pockets intersecting the rim and fitting the rollers'
      );
    if (
      separation >= o.width ||
      front - rear <= 2 * r ||
      o.pitch - (front - rear) < 2 * r ||
      front > o.pitch / 2 ||
      rear < -o.pitch / 2
    )
      throw new RangeError('expected two distinct roller centres on the shoe spanning both gears');
  }
  const sprocket = {
    pockets,
    ...roller(route.sprocket),
    phase:
      route.sprocket.phase === undefined
        ? 0
        : scalar('sprocket phase', route.sprocket.phase, 'finite'),
  };
  const idler = { ...roller(route.idler), center: station(route.idler.center) };
  if (
    !Array.isArray(route.road.centers) ||
    !Array.isArray(route.pins) ||
    route.pins.length < o.teeth + 2
  )
    throw new RangeError('expected a closed chain and road wheel stations');
  if (route.road.centers.length + route.pins.length + 2 > MAX_BODIES)
    throw new RangeError('too many track bodies');
  const road = {
    radius: scalar('road radius', route.road.radius),
    centers: Array.from(route.road.centers, station),
    inertia: moments(route.road.inertia),
  };
  const pins = Array.from(route.pins, station);
  const { sphericalPin } = route;
  if (sphericalPin !== undefined) {
    if (!Number.isSafeInteger(sphericalPin) || sphericalPin < 0 || sphericalPin >= pins.length)
      throw new RangeError('sphericalPin must select a shoe in the route');
    if (o.pinBushing !== undefined || o.pinBending !== undefined)
      throw new RangeError('sphericalPin requires rigid pins without bending springs or bushings');
  }
  const pitch = scalar('pitch', o.pitch);
  let area = 0;
  for (let i = 0; i < pins.length; i++) {
    const [y, z] = pins[i]!,
      [v, w] = pins[(i + 1) % pins.length]!;
    if (Math.abs(Math.hypot(y - v, z - w) - pitch) > 1e-7 * pitch)
      throw new RangeError('every pin interval including closure must equal the pitch');
    area += y * w - z * v;
  }
  if (!Number.isFinite(area) || area <= 0) throw new RangeError('expected bottom run along −Z');
  const stations: [[number, number], number][] = [
    [[0, 0], sprocket.radius],
    ...road.centers.map((p): [[number, number], number] => [p, road.radius]),
    [idler.center, idler.radius],
  ];
  for (let i = 0; i < stations.length; i++) {
    const [[y, z], radius] = stations[i]!;
    if (i && z <= stations[i - 1]![0][1])
      throw new RangeError('roller stations must advance along +Z');
    for (let j = 0; j < i; j++) {
      const [[a, b], r] = stations[j]!;
      if (!route.filterWheels && Math.hypot(y - a, z - b) <= r + radius)
        throw new RangeError('assembled track rollers overlap');
    }
    // A nonzero winding number ensures each axle is enclosed by the chain.
    let winding = 0;
    for (let k = 0; k < pins.length; k++) {
      const [a, b] = pins[k]!,
        [c, d] = pins[(k + 1) % pins.length]!;
      if (a > y !== c > y && b + ((d - b) * (y - a)) / (c - a) > z) winding += a > c ? 1 : -1;
    }
    if (winding !== 1) throw new RangeError('each roller must lie within the closed track route');
  }
  return {
    sprocket,
    idler,
    road,
    pins,
    sphericalPin,
    filterWheels: route.filterWheels,
    surfaces: contactSurfaces(o),
    shoeInertia: moments(route.shoeInertia),
  };
}
