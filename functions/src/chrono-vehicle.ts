/**
 * Chrono::Vehicle 10 JSON template importer.
 * Maps Chrono ISO 8855 (+X forward, +Y left, +Z up) WheeledVehicle, Chassis,
 * Suspension, Steering, Antirollbar, Wheel, Brake, Tire, Driveline, Engine
 * and Transmission JSON templates into PhysJS chassis descriptors and
 * `VehicleOptions` (+X right, +Y up, +Z forward) with zero filesystem I/O.
 */
import { loadFialaTireJson, parseChronoJson } from './chrono-fiala';
import { fields, scalar } from './continuum/common';
import { checkedPac89, type Pac89Model } from './pac89';
import { loadPac02Tir, type Pac02TirOptions } from './pac02-tir';
import type { TireModel } from './tires';
import type { TMeasyModel, TMsimpleModel } from './tmeasy';
import { estimateTMsimpleTire } from './tmsimple';
import type { VehicleOptions } from './vehicle';
import type { VehicleAntiRollOptions, VehicleAxles, VehicleShockOptions } from './vehicle-axle';
import type { DrivenAxleOptions, ShaftDrivelineOptions } from './vehicle-driveline';
import type { VehicleLeafAxleOptions } from './vehicle-leaf';
import type { VehicleMacPhersonOptions } from './vehicle-macpherson';
import type { VehiclePitmanOptions } from './vehicle-pitman';
import type { AutomaticTransmissionOptions } from './vehicle-powertrain';
import type { VehicleShaftDriveOptions } from './vehicle-shafts';
import type { VehicleSteeringOptions } from './vehicle-steering';
import type { VehicleSuspensionOptions } from './vehicle-suspension';
import type { VehicleThreeLinkAxleOptions } from './vehicle-three-link';
import type { VehicleTrailingArmOptions } from './vehicle-trailing';
import type { VehicleWishboneOptions } from './vehicle-wishbone';
import { readValue, requireRecord } from './world/validate';

type JsonRecord = Readonly<Record<string, unknown>>;
type Pair = readonly [number, number];
type Triple = readonly [number, number, number];

/** Chrono JSON input as raw JSON text (with optional C/C++ comments) or a parsed object. */
export type ChronoJsonSource = string | JsonRecord;

/** Single subsystem applied to both axles, a `[front, rear]` tuple, or `{ front, rear? }`. */
export type ChronoAxlePair<T> = T | readonly [T, T] | { readonly front: T; readonly rear?: T };

/** Input bundle or file-map for {@link importChronoVehicleJson}. */
export interface ChronoVehicleJsonInput {
  /** Top-level Chrono `WheeledVehicle` JSON. */
  readonly vehicle: ChronoJsonSource;
  /** Optional in-memory path table for Chrono `"Input File"` / `"Property File"` lookups. */
  readonly files?: Readonly<Record<string, ChronoJsonSource>>;
  /** Optional custom resolver invoked when a referenced path is absent from `files`. */
  readonly resolveFile?: (path: string) => ChronoJsonSource;
  /** Direct subsystem overrides (bypass `"Input File"` path lookup when provided). */
  readonly chassis?: ChronoJsonSource;
  readonly suspensions?: ChronoAxlePair<ChronoJsonSource>;
  readonly steering?: ChronoJsonSource;
  readonly antiRoll?: ChronoAxlePair<ChronoJsonSource>;
  readonly wheels?: ChronoAxlePair<ChronoJsonSource>;
  readonly brakes?: ChronoAxlePair<ChronoJsonSource>;
  readonly tires?: ChronoAxlePair<ChronoJsonSource>;
  readonly driveline?: ChronoJsonSource;
  readonly engine?: ChronoJsonSource;
  readonly transmission?: ChronoJsonSource;
}

/** Optional import overrides and servo defaults for {@link importChronoVehicleJson}. */
export interface ChronoVehicleImportOptions {
  /** Emit physical `VehicleOptions.suspension` when suspension and tread tire data are present. Default true. */
  readonly physicalSuspension?: boolean;
  /** Tire contact method on returned `VehicleOptions`. Default `'ray'`. */
  readonly tireContact?: VehicleOptions['tireContact'];
  /** Override wheel integration (`'explicit'` auto-selected for `chronoFiala`, `pac02`, or `shaftDrive`). */
  readonly tireIntegration?: VehicleOptions['tireIntegration'];
  /** Fallback friction when not provided by tire template. Default 0.9. */
  readonly defaultFriction?: number;
  /** Fallback cornering stiffness (N/rad) when not provided by tire template. Default 60000. */
  readonly defaultCornering?: number;
  /** Position-servo defaults for physical `RackPinion`/`PitmanArm` steering actuators. */
  readonly steeringServo?: {
    readonly stiffness?: number;
    readonly damping?: number;
    readonly maxForce?: number;
  };
  /** Forwarded to `loadPac02Tir` when a `Pac02Tire` JSON references a `.tir` file. */
  readonly pac02?: Pac02TirOptions;
}

/** Chassis body descriptor in PhysJS coordinates (`+X` right, `+Y` up, `+Z` forward). */
export interface ImportedChronoChassis {
  readonly type: 'dynamic';
  readonly mass: number;
  /** Principal moments `[Ix_right, Iy_up, Iz_fwd]` in kg m². */
  readonly inertia: Triple;
}

/** Output of {@link importChronoVehicleJson}, ready for `addBody` + `createVehicle`. */
export interface ImportedChronoVehicle {
  readonly name?: string;
  readonly chassis: ImportedChronoChassis;
  /** Chassis COM offset `[x_right, y_up, z_fwd]` in m (in Chrono chassis frame). */
  readonly comOffset: Triple;
  readonly options: VehicleOptions;
  readonly templates: Readonly<Record<string, string>>;
  readonly ignored: readonly string[];
  readonly warnings: readonly string[];
}

const INPUT_KEYS: string[] = [
  'vehicle',
  'files',
  'resolveFile',
  'chassis',
  'suspensions',
  'steering',
  'antiRoll',
  'wheels',
  'brakes',
  'tires',
  'driveline',
  'engine',
  'transmission',
];

const OPTION_KEYS: string[] = [
  'physicalSuspension',
  'tireContact',
  'tireIntegration',
  'defaultFriction',
  'defaultCornering',
  'steeringServo',
  'pac02',
];

const DEG_TO_RAD = Math.PI / 180;
const RAD_S_TO_RPM = 30 / Math.PI;

/** Convert Chrono ISO 8855 vector `[x_fwd, y_left, z_up]` to PhysJS `[x_right, y_up, z_fwd]`. */
function isoVec(v: readonly number[]): Triple {
  return [-v[1]! || 0, v[2]! || 0, v[0]! || 0];
}

/** Convert Chrono ISO diagonal inertia `[Ixx_roll, Iyy_pitch, Izz_yaw]` to PhysJS `[Ix_right, Iy_up, Iz_fwd]`. */
function isoInertia(v: readonly number[]): Triple {
  return [v[1]!, v[2]!, v[0]!];
}

/** Convert Chrono left-side hardpoint delta `p - spindle` (`[x_fwd, y_left, z_up]`) to `[outboard, up, forward]`. */
function leftDelta(p: readonly number[], spindle: readonly number[]): Triple {
  return [p[1]! - spindle[1]!, p[2]! - spindle[2]!, p[0]! - spindle[0]!];
}

function vec3(label: string, value: unknown): Triple {
  const arr = readValue(label, value, { components: 3, rule: 'finite' });
  return [arr[0]!, arr[1]!, arr[2]!];
}

function posVec3(label: string, value: unknown): Triple {
  const arr = readValue(label, value, { components: 3, rule: 'positive' });
  return [arr[0]!, arr[1]!, arr[2]!];
}

function dist3(a: readonly number[], b: readonly number[]): number {
  return Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);
}

function recordAt(obj: JsonRecord, key: string): JsonRecord | undefined {
  const v = obj[key];
  if (v === undefined) return undefined;
  requireRecord(key, v);
  return v;
}

function readAngle(doc: JsonRecord, keys: readonly string[], fallback = 0): number {
  for (const key of keys) {
    if (doc[key] === undefined) continue;
    const raw = scalar(key, doc[key], 'finite');
    return key.includes('(deg)') ? raw * DEG_TO_RAD : raw;
  }
  return fallback;
}

function readCurvePairs(label: string, value: unknown, xScale = 1): Pair[] {
  if (!Array.isArray(value) || value.length < 2)
    throw new TypeError(`expected at least two points for ${label}`);
  let lastX = -Infinity;
  return value.map((row) => {
    const pair = readValue(label, row, { components: 2, rule: 'finite' });
    const x = pair[0]! * xScale;
    if (!(x > lastX)) throw new RangeError(`${label} x-values must strictly increase`);
    lastX = x;
    return [x, pair[1]!] as const;
  });
}

function normalizeShaftCurve(pairs: readonly Pair[], loss: boolean): Pair[] {
  const nonNeg = pairs
    .filter(([x]) => x >= 0)
    .map(([x, y]) => [x, loss ? Math.min(0, y) : Math.max(0, y)] as const);
  if (nonNeg.length === 0)
    return loss
      ? [
          [0, 0],
          [100, -10],
        ]
      : [
          [0, 100],
          [100, 100],
        ];
  if (nonNeg[0]![0] > 0) {
    nonNeg.unshift([0, loss ? 0 : nonNeg[0]![1]]);
  } else if (loss && nonNeg[0]![1] !== 0) {
    nonNeg[0] = [0, 0];
  }
  return nonNeg;
}

function normalizeConverterCurve(pairs: readonly Pair[], isTorqueRatio: boolean): Pair[] {
  const clipped = pairs.filter(([x]) => x >= 0 && x <= 1).map(([x, y]) => [x, y] as Pair);
  if (clipped.length === 0)
    return isTorqueRatio
      ? [
          [0, 2.0],
          [0.85, 1.0],
          [1.0, 1.0],
        ]
      : [
          [0, 6],
          [0.85, 6],
          [1.0, 20],
        ];
  if (clipped[0]![0] > 0) clipped.unshift([0, clipped[0]![1]]);
  const last = clipped[clipped.length - 1]!;
  if (last[0] < 1) clipped.push([1, isTorqueRatio ? 1 : last[1]]);
  else if (isTorqueRatio && last[1] !== 1) clipped[clipped.length - 1] = [1, 1];
  return clipped;
}

function splitAxlePair(value: ChronoAxlePair<ChronoJsonSource> | undefined): {
  readonly front?: ChronoJsonSource;
  readonly rear?: ChronoJsonSource;
} {
  if (value === undefined) return {};
  if (Array.isArray(value)) {
    if (value.length !== 2) throw new TypeError('axle pair array must have length 2');
    return { front: value[0] as ChronoJsonSource, rear: value[1] as ChronoJsonSource };
  }
  if (typeof value === 'object' && value !== null && ('front' in value || 'rear' in value)) {
    const obj = value as { front?: ChronoJsonSource; rear?: ChronoJsonSource };
    return {
      ...(obj.front !== undefined ? { front: obj.front } : {}),
      ...(obj.rear !== undefined ? { rear: obj.rear } : {}),
    };
  }
  return { front: value as ChronoJsonSource, rear: value as ChronoJsonSource };
}

function expectTemplate(doc: JsonRecord, expectedType: string, label: string): string {
  if (doc.Type !== expectedType)
    throw new TypeError(`${label}: expected Type '${expectedType}', got '${String(doc.Type)}'`);
  if (typeof doc.Template !== 'string' || !doc.Template.trim())
    throw new TypeError(`${label}: missing Template string`);
  return doc.Template;
}

interface ParsedTire {
  readonly radius: number;
  readonly tire: TireModel;
  readonly tireDamping: number;
  readonly mass: number;
  readonly spinInertia: number;
  readonly friction: number;
  readonly cornering: number;
  readonly template: string;
}

interface ParsedSuspension {
  readonly template: string;
  readonly track: number;
  readonly spindleZ: number;
  readonly restLength: number;
  readonly stiffness: number;
  readonly damping: number;
  readonly unsprungMass: number;
  readonly carrierInertia: Triple;
  readonly camber: number;
  readonly steerArm?: Triple;
  readonly wishbone?: VehicleWishboneOptions;
  readonly frontMacPherson?: VehicleMacPhersonOptions;
  readonly rearTrailingArm?: VehicleTrailingArmOptions;
  readonly rearLeafAxle?: VehicleLeafAxleOptions;
  readonly rearThreeLinkAxle?: VehicleThreeLinkAxleOptions;
  readonly shock?: VehicleShockOptions;
}

function parseChassis(
  doc: JsonRecord,
  ignored: string[]
): { chassis: ImportedChronoChassis; comOffset: Triple } {
  const template = expectTemplate(doc, 'Chassis', 'chassis');
  if (template !== 'RigidChassis')
    throw new RangeError(`unsupported Chrono chassis template '${template}'`);
  if (doc.Visualization !== undefined) ignored.push('chassis.Visualization');

  const comps = doc.Components;
  if (Array.isArray(comps) && comps.length > 0) {
    let totalMass = 0;
    const weightedCom = [0, 0, 0];
    const diagI = [0, 0, 0];
    for (const c of comps) {
      requireRecord('chassis component', c);
      const m = scalar('component Mass', c.Mass);
      const com = vec3('component COM', c.COM ?? [0, 0, 0]);
      const mom = posVec3('component Moments of Inertia', c['Moments of Inertia']);
      totalMass += m;
      for (let k = 0; k < 3; k++) {
        weightedCom[k]! += m * com[k]!;
        diagI[k]! += mom[k]!;
      }
    }
    const comIso: Triple = [
      weightedCom[0]! / totalMass,
      weightedCom[1]! / totalMass,
      weightedCom[2]! / totalMass,
    ];
    return {
      chassis: {
        type: 'dynamic',
        mass: totalMass,
        inertia: isoInertia(diagI),
      },
      comOffset: isoVec(comIso),
    };
  }

  const mass = scalar('chassis Mass', doc.Mass);
  const comIso = vec3('chassis COM', doc.COM ?? [0, 0, 0]);
  const momIso = posVec3('chassis Moments of Inertia', doc['Moments of Inertia']);
  return {
    chassis: {
      type: 'dynamic',
      mass,
      inertia: isoInertia(momIso),
    },
    comOffset: isoVec(comIso),
  };
}

function parseSpringDamper(doc: JsonRecord): {
  restLength: number;
  stiffness: number;
  damping: number;
  chassisPoint?: Triple;
  armPoint?: Triple;
} {
  const spring = recordAt(doc, 'Spring') ?? {};
  const shock = recordAt(doc, 'Shock') ?? {};
  const chassisRaw = spring['Location Chassis'] ?? shock['Location Chassis'];
  const armRaw =
    spring['Location Arm'] ??
    shock['Location Arm'] ??
    spring['Location Axle'] ??
    shock['Location Axle'];
  const chassisPoint = chassisRaw !== undefined ? vec3('Location Chassis', chassisRaw) : undefined;
  const armPoint = armRaw !== undefined ? vec3('Location Arm', armRaw) : undefined;
  const geomLen = chassisPoint && armPoint ? dist3(chassisPoint, armPoint) : 0.4;
  const restLength =
    spring['Free Length'] !== undefined
      ? scalar('Spring Free Length', spring['Free Length'])
      : Math.max(0.05, geomLen);
  const stiffness =
    spring['Spring Coefficient'] !== undefined
      ? scalar('Spring Coefficient', spring['Spring Coefficient'])
      : 40000;
  const damping =
    shock['Damping Coefficient'] !== undefined
      ? scalar('Damping Coefficient', shock['Damping Coefficient'], 'nonNegative')
      : 4000;
  return {
    restLength,
    stiffness,
    damping,
    ...(chassisPoint ? { chassisPoint } : {}),
    ...(armPoint ? { armPoint } : {}),
  };
}

function parseSuspension(
  doc: JsonRecord,
  isFront: boolean,
  ignored: string[],
  warnings: string[]
): ParsedSuspension {
  const template = expectTemplate(
    doc,
    'Suspension',
    isFront ? 'front suspension' : 'rear suspension'
  );
  if (doc.Visualization !== undefined)
    ignored.push(`${isFront ? 'front' : 'rear'}Suspension.Visualization`);
  const spindle = recordAt(doc, 'Spindle');
  const spindleLoc =
    spindle?.['Location'] !== undefined
      ? vec3('Spindle Location', spindle['Location'])
      : ([0, 0.9, 0] as Triple);
  const track = scalar('suspension track', 2 * Math.abs(spindleLoc[1]!));
  const spindleZ = spindleLoc[2]!;
  const spindleMass = spindle?.['Mass'] !== undefined ? scalar('Spindle Mass', spindle['Mass']) : 5;
  const spindleInertiaIso =
    spindle?.['Inertia'] !== undefined
      ? posVec3('Spindle Inertia', spindle['Inertia'])
      : ([0.05, 0.05, 0.05] as Triple);
  const upright = recordAt(doc, 'Upright');
  const uprightMass =
    upright?.['Mass'] !== undefined ? scalar('Upright Mass', upright['Mass']) : 10;
  const uprightInertiaIso =
    upright?.['Inertia'] !== undefined
      ? posVec3('Upright Inertia', upright['Inertia'])
      : ([0.1, 0.1, 0.1] as Triple);
  const unsprungMass = spindleMass + uprightMass;
  const carrierInertia: Triple = [
    spindleInertiaIso[1] + uprightInertiaIso[1],
    spindleInertiaIso[2] + uprightInertiaIso[2],
    spindleInertiaIso[0] + uprightInertiaIso[0],
  ];
  const camber = readAngle(doc, ['Camber Angle (deg)', 'Camber Angle'], 0);
  const sd = parseSpringDamper(doc);

  const tierod = recordAt(doc, 'Tierod');
  const steerArm =
    tierod?.['Location Upright'] !== undefined
      ? leftDelta(vec3('Tierod Location Upright', tierod['Location Upright']), spindleLoc)
      : undefined;

  if (template === 'DoubleWishbone' || template === 'DoubleWishboneReduced') {
    const uca = recordAt(doc, 'Upper Control Arm') ?? {};
    const lca = recordAt(doc, 'Lower Control Arm') ?? {};
    const ucaUp =
      uca['Location Upright'] !== undefined
        ? vec3('UCA Location Upright', uca['Location Upright'])
        : ([spindleLoc[0], spindleLoc[1] - 0.1, spindleLoc[2] + 0.15] as Triple);
    const ucaFront =
      uca['Location Chassis Front'] !== undefined
        ? vec3('UCA Chassis Front', uca['Location Chassis Front'])
        : ([spindleLoc[0] + 0.15, spindleLoc[1] - 0.45, spindleLoc[2] + 0.15] as Triple);
    const ucaBack =
      uca['Location Chassis Back'] !== undefined
        ? vec3('UCA Chassis Back', uca['Location Chassis Back'])
        : ([spindleLoc[0] - 0.15, spindleLoc[1] - 0.45, spindleLoc[2] + 0.15] as Triple);
    const lcaUp =
      lca['Location Upright'] !== undefined
        ? vec3('LCA Location Upright', lca['Location Upright'])
        : ([spindleLoc[0], spindleLoc[1] - 0.1, spindleLoc[2] - 0.15] as Triple);
    const lcaFront =
      lca['Location Chassis Front'] !== undefined
        ? vec3('LCA Chassis Front', lca['Location Chassis Front'])
        : ([spindleLoc[0] + 0.15, spindleLoc[1] - 0.5, spindleLoc[2] - 0.15] as Triple);
    const lcaBack =
      lca['Location Chassis Back'] !== undefined
        ? vec3('LCA Chassis Back', lca['Location Chassis Back'])
        : ([spindleLoc[0] - 0.15, spindleLoc[1] - 0.5, spindleLoc[2] - 0.15] as Triple);

    const ucaMidY = 0.5 * (ucaFront[1] + ucaBack[1]);
    const ucaMidZ = 0.5 * (ucaFront[2] + ucaBack[2]);
    const lcaMidY = 0.5 * (lcaFront[1] + lcaBack[1]);
    const lcaMidZ = 0.5 * (lcaFront[2] + lcaBack[2]);

    const height = Math.max(0.05, Math.abs(ucaUp[2] - lcaUp[2]));
    const upperSpan = Math.max(0.05, Math.abs(ucaUp[1] - ucaMidY));
    const lowerSpan = Math.max(0.05, Math.abs(lcaUp[1] - lcaMidY));
    const upperMass = uca['Mass'] !== undefined ? scalar('UCA Mass', uca['Mass']) : 4;
    const lowerMass = lca['Mass'] !== undefined ? scalar('LCA Mass', lca['Mass']) : 6;
    const upperInertia = isoInertia(
      uca['Inertia'] !== undefined ? posVec3('UCA Inertia', uca['Inertia']) : [0.05, 0.05, 0.05]
    );
    const lowerInertia = isoInertia(
      lca['Inertia'] !== undefined ? posVec3('LCA Inertia', lca['Inertia']) : [0.08, 0.08, 0.08]
    );

    const wishbone: VehicleWishboneOptions = {
      height,
      upper: { span: upperSpan, rise: ucaUp[2] - ucaMidZ, mass: upperMass, inertia: upperInertia },
      lower: { span: lowerSpan, rise: lcaUp[2] - lcaMidZ, mass: lowerMass, inertia: lowerInertia },
    };

    let shock: VehicleShockOptions | undefined;
    if (sd.chassisPoint && sd.armPoint) {
      const off: Triple = [
        sd.chassisPoint[1] - sd.armPoint[1],
        sd.chassisPoint[2] - sd.armPoint[2],
        sd.chassisPoint[0] - sd.armPoint[0],
      ];
      if (Math.hypot(...off) > 1e-4) {
        const pickupRaw = (sd.armPoint[1] - lcaMidY) / (lcaUp[1] - lcaMidY);
        const pickup =
          Number.isFinite(pickupRaw) && pickupRaw > 0.05 && pickupRaw <= 1 ? pickupRaw : undefined;
        shock = {
          offset: off,
          restLength: sd.restLength,
          ...(pickup !== undefined ? { pickup } : {}),
        };
      }
    }

    return {
      template,
      track,
      spindleZ,
      restLength: sd.restLength,
      stiffness: sd.stiffness,
      damping: sd.damping,
      unsprungMass,
      carrierInertia,
      camber,
      ...(steerArm ? { steerArm } : {}),
      wishbone,
      ...(shock ? { shock } : {}),
    };
  }

  if (template === 'MacPhersonStrut') {
    if (!isFront) warnings.push('MacPhersonStrut on rear axle falls back to guided strut carrier');
    const lca = recordAt(doc, 'Lower Control Arm') ?? {};
    const strut = recordAt(doc, 'Strut') ?? {};
    const lcaFront = leftDelta(
      vec3(
        'LCA Chassis Front',
        lca['Location Chassis Front'] ?? [
          spindleLoc[0] + 0.12,
          spindleLoc[1] - 0.45,
          spindleLoc[2] - 0.12,
        ]
      ),
      spindleLoc
    );
    const lcaBack = leftDelta(
      vec3(
        'LCA Chassis Back',
        lca['Location Chassis Back'] ?? [
          spindleLoc[0] - 0.12,
          spindleLoc[1] - 0.45,
          spindleLoc[2] - 0.12,
        ]
      ),
      spindleLoc
    );
    const lcaBall = leftDelta(
      vec3(
        'LCA Upright',
        lca['Location Upright'] ?? [spindleLoc[0], spindleLoc[1] - 0.08, spindleLoc[2] - 0.12]
      ),
      spindleLoc
    );
    const mount = leftDelta(
      vec3(
        'Strut Mount',
        sd.chassisPoint ??
          strut['Location Chassis'] ?? [
            spindleLoc[0] - 0.02,
            spindleLoc[1] - 0.15,
            spindleLoc[2] + 0.45,
          ]
      ),
      spindleLoc
    );
    const seat = leftDelta(
      vec3(
        'Strut Seat',
        sd.armPoint ??
          strut['Location Upright'] ?? [spindleLoc[0], spindleLoc[1] - 0.05, spindleLoc[2] + 0.05]
      ),
      spindleLoc
    );
    const frontMacPherson: VehicleMacPhersonOptions | undefined = isFront
      ? {
          lower: {
            front: lcaFront,
            back: lcaBack,
            ball: lcaBall,
            mass: lca['Mass'] !== undefined ? scalar('LCA Mass', lca['Mass']) : 5,
            inertia: isoInertia(
              lca['Inertia'] !== undefined
                ? posVec3('LCA Inertia', lca['Inertia'])
                : [0.05, 0.05, 0.05]
            ),
          },
          mount,
          seat,
          mass: strut['Mass'] !== undefined ? scalar('Strut Mass', strut['Mass']) : 4,
          inertia: isoInertia(
            strut['Inertia'] !== undefined
              ? posVec3('Strut Inertia', strut['Inertia'])
              : [0.04, 0.04, 0.04]
          ),
          restLength: sd.restLength,
          stiffness: sd.stiffness,
          damping: sd.damping,
        }
      : undefined;

    return {
      template,
      track,
      spindleZ,
      restLength: sd.restLength,
      stiffness: sd.stiffness,
      damping: sd.damping,
      unsprungMass,
      carrierInertia,
      camber,
      ...(steerArm ? { steerArm } : {}),
      ...(frontMacPherson ? { frontMacPherson } : {}),
    };
  }

  if (template === 'SemiTrailingArm') {
    const arm = recordAt(doc, 'Trailing Arm') ?? {};
    const inner = leftDelta(
      vec3(
        'Trailing Arm Chassis Inner',
        arm['Location Chassis Inner'] ?? [
          spindleLoc[0] + 0.35,
          spindleLoc[1] - 0.55,
          spindleLoc[2] - 0.02,
        ]
      ),
      spindleLoc
    );
    const outer = leftDelta(
      vec3(
        'Trailing Arm Chassis Outer',
        arm['Location Chassis Outer'] ?? [
          spindleLoc[0] + 0.25,
          spindleLoc[1] - 0.2,
          spindleLoc[2] - 0.02,
        ]
      ),
      spindleLoc
    );
    const center = leftDelta(
      vec3(
        'Trailing Arm COM',
        arm['COM'] ?? [spindleLoc[0] + 0.15, spindleLoc[1] - 0.25, spindleLoc[2]]
      ),
      spindleLoc
    );
    const mount = leftDelta(
      sd.chassisPoint ?? [spindleLoc[0] + 0.05, spindleLoc[1] - 0.12, spindleLoc[2] + 0.38],
      spindleLoc
    );
    const pickup = leftDelta(
      sd.armPoint ?? [spindleLoc[0] + 0.05, spindleLoc[1] - 0.12, spindleLoc[2] - 0.02],
      spindleLoc
    );
    const rearTrailingArm: VehicleTrailingArmOptions | undefined = !isFront
      ? {
          inner,
          outer,
          center,
          mass: arm['Mass'] !== undefined ? scalar('Trailing Arm Mass', arm['Mass']) : 8,
          inertia: isoInertia(
            arm['Inertia'] !== undefined
              ? posVec3('Trailing Arm Inertia', arm['Inertia'])
              : [0.08, 0.08, 0.08]
          ),
          shock: {
            mount,
            pickup,
            restLength: sd.restLength,
            stiffness: sd.stiffness,
            damping: sd.damping,
          },
        }
      : undefined;
    return {
      template,
      track,
      spindleZ,
      restLength: sd.restLength,
      stiffness: sd.stiffness,
      damping: sd.damping,
      unsprungMass,
      carrierInertia,
      camber,
      ...(rearTrailingArm ? { rearTrailingArm } : {}),
    };
  }

  if (
    template === 'LeafspringAxle' ||
    template === 'SolidAxle' ||
    template === 'SolidThreeLinkAxle'
  ) {
    const tube = recordAt(doc, 'Axle Tube') ?? {};
    const tubeMass = tube['Mass'] !== undefined ? scalar('Axle Tube Mass', tube['Mass']) : 60;
    const tubeInertia = isoInertia(
      tube['Inertia'] !== undefined ? posVec3('Axle Tube Inertia', tube['Inertia']) : [12, 1.5, 12]
    );
    const springTrackRaw = sd.armPoint ? 2 * Math.abs(sd.armPoint[1]) : track * 0.7;
    const springTrack = Math.min(track, Math.max(0.1, springTrackRaw));

    if (template === 'SolidThreeLinkAxle' && !isFront) {
      const tri = recordAt(doc, 'Triangular Link') ?? {};
      const low = recordAt(doc, 'Lower Link') ?? {};
      const triC = vec3(
        'Triangular Link Chassis',
        tri['Location Chassis'] ?? [spindleLoc[0] + 0.5, 0, spindleLoc[2] + 0.14]
      );
      const triA = vec3(
        'Triangular Link Axle',
        tri['Location Axle'] ?? [spindleLoc[0], 0, spindleLoc[2] + 0.16]
      );
      const lowC = vec3(
        'Lower Link Chassis',
        low['Location Chassis'] ?? [spindleLoc[0] + 0.55, spindleLoc[1] * 0.6, spindleLoc[2] - 0.08]
      );
      const lowA = vec3(
        'Lower Link Axle',
        low['Location Axle'] ?? [spindleLoc[0], spindleLoc[1] * 0.6, spindleLoc[2] - 0.08]
      );
      const linkTrack = Math.max(0.1, 2 * Math.abs(lowA[1]));
      const rearThreeLinkAxle: VehicleThreeLinkAxleOptions = {
        mass: tubeMass,
        inertia: tubeInertia,
        springTrack,
        restLength: sd.restLength,
        stiffness: sd.stiffness,
        damping: sd.damping,
        linkTrack,
        triangle: {
          chassis: [triC[2] - spindleZ, triC[0] - spindleLoc[0]],
          axle: [triA[2] - spindleZ, triA[0] - spindleLoc[0]],
          mass: tri['Mass'] !== undefined ? scalar('Triangular Link Mass', tri['Mass']) : 8,
          inertia: isoInertia(
            tri['Inertia'] !== undefined
              ? posVec3('Triangular Link Inertia', tri['Inertia'])
              : [0.08, 0.08, 0.08]
          ),
        },
        lower: {
          chassis: [lowC[2] - spindleZ, lowC[0] - spindleLoc[0]],
          axle: [lowA[2] - spindleZ, lowA[0] - spindleLoc[0]],
          mass: low['Mass'] !== undefined ? scalar('Lower Link Mass', low['Mass']) : 5,
          inertia: isoInertia(
            low['Inertia'] !== undefined
              ? posVec3('Lower Link Inertia', low['Inertia'])
              : [0.05, 0.05, 0.05]
          ),
        },
      };
      return {
        template,
        track,
        spindleZ,
        restLength: sd.restLength,
        stiffness: sd.stiffness,
        damping: sd.damping,
        unsprungMass,
        carrierInertia,
        camber,
        rearThreeLinkAxle,
      };
    }

    const rearLeafAxle: VehicleLeafAxleOptions | undefined = !isFront
      ? {
          mass: tubeMass,
          inertia: tubeInertia,
          springTrack,
          restLength: sd.restLength,
          stiffness: sd.stiffness,
          damping: sd.damping,
        }
      : undefined;
    return {
      template,
      track,
      spindleZ,
      restLength: sd.restLength,
      stiffness: sd.stiffness,
      damping: sd.damping,
      unsprungMass,
      carrierInertia,
      camber,
      ...(rearLeafAxle ? { rearLeafAxle } : {}),
    };
  }

  throw new RangeError(`unsupported Chrono suspension template '${template}'`);
}

function parseAntiRoll(doc: JsonRecord): VehicleAntiRollOptions {
  const template = expectTemplate(doc, 'Antirollbar', 'anti-roll bar');
  if (template !== 'AntirollBarRSD')
    throw new RangeError(`unsupported Chrono anti-roll template '${template}'`);
  const inertia =
    doc['Arm Inertia'] !== undefined
      ? isoInertia(posVec3('Arm Inertia', doc['Arm Inertia']))
      : ([0.02, 0.02, 0.02] as Triple);
  return {
    lever: scalar('Arm Length', doc['Arm Length'] ?? 0.25),
    drop: scalar('Droplink Height', doc['Droplink Height'] ?? 0.15),
    mass: scalar('Arm Mass', doc['Arm Mass'] ?? 2),
    inertia,
    stiffness: scalar('Spring Coefficient', doc['Spring Coefficient']),
    damping: scalar('Damping Coefficient', doc['Damping Coefficient'] ?? 0, 'nonNegative'),
  };
}

function parseSteering(
  doc: JsonRecord,
  frontSusp: ParsedSuspension,
  frontAxleLoc: Triple,
  steerLoc: Triple,
  servoOpts: ChronoVehicleImportOptions['steeringServo']
): { steering: VehicleSteeringOptions; maxSteer: number; template: string } {
  const template = expectTemplate(doc, 'Steering', 'steering');
  const stiffness = servoOpts?.stiffness ?? 2e5;
  const damping = servoOpts?.damping ?? 4e3;
  const maxForce = servoOpts?.maxForce ?? 4e4;
  const arm: Triple = frontSusp.steerArm ?? [-0.08, 0, -0.14];

  if (template === 'RackPinion') {
    const rack = recordAt(doc, 'Rack') ?? {};
    const pinion = recordAt(doc, 'Pinion') ?? {};
    const span = scalar('Rack Length', rack['Length'] ?? frontSusp.track * 0.55);
    const mass = scalar('Rack Mass', rack['Mass'] ?? 6);
    const inertia = isoInertia(
      rack['Inertia'] !== undefined ? posVec3('Rack Inertia', rack['Inertia']) : [0.05, 0.05, 0.05]
    );
    const pinionRadius = scalar('Pinion Radius', pinion['Radius'] ?? 0.025);
    const maxPinion = readAngle(pinion, ['Maximum Angle (deg)', 'Maximum Angle'], 0.8);
    const maxRackTravel = pinionRadius * maxPinion;
    const armLever = Math.max(0.05, Math.hypot(arm[0], arm[2]));
    const maxSteer = Math.min(
      0.75,
      Math.max(0.1, Math.asin(Math.min(0.9, maxRackTravel / armLever)))
    );
    const mount: [number, number] = [
      steerLoc[2] - (frontAxleLoc[2] + frontSusp.spindleZ),
      steerLoc[0] - frontAxleLoc[0],
    ];
    return {
      template,
      maxSteer,
      steering: {
        span,
        mount,
        arm,
        pinionRadius,
        mass,
        inertia,
        stiffness,
        damping,
        maxForce,
      },
    };
  }

  if (template === 'PitmanArm') {
    const pitmanRec = recordAt(doc, 'Pitman Arm') ?? {};
    const linkRec = recordAt(doc, 'Steering Link') ?? {};
    const universal = vec3('Universal', pitmanRec['Location Universal'] ?? [0, 0.25, 0]);
    const revolute = vec3('Revolute', pitmanRec['Location Revolute'] ?? [0.18, 0.25, 0]);
    const lever = Math.max(0.05, dist3(universal, revolute));
    const width = Math.max(0.1, 2 * Math.abs(universal[1]));
    const maxSectorAngle = readAngle(doc, ['Maximum Angle (deg)', 'Maximum Angle'], 0.65);
    const armLever = Math.max(0.05, Math.hypot(arm[0], arm[2]));
    const maxLinkTravel = lever * Math.sin(Math.min(Math.PI / 2 - 0.05, Math.abs(maxSectorAngle)));
    const maxSteer = Math.min(
      0.7,
      Math.max(0.1, 0.85 * Math.asin(Math.min(0.85, maxLinkTravel / armLever)))
    );
    const pitman: VehiclePitmanOptions = {
      lever,
      width,
      side: universal[1] >= 0 ? 'left' : 'right',
      mass: scalar('Pitman Arm Mass', pitmanRec['Mass'] ?? 2.5),
      inertia: isoInertia(
        pitmanRec['Inertia'] !== undefined
          ? posVec3('Pitman Arm Inertia', pitmanRec['Inertia'])
          : [0.02, 0.02, 0.02]
      ),
    };
    const mount: [number, number] = [
      steerLoc[2] + universal[2] - (frontAxleLoc[2] + frontSusp.spindleZ),
      steerLoc[0] + universal[0] - frontAxleLoc[0],
    ];
    const span = scalar(
      'Steering Link Length',
      linkRec['Length'] ?? Math.max(width, frontSusp.track * 0.5)
    );
    return {
      template,
      maxSteer,
      steering: {
        span,
        mount,
        arm,
        pitman,
        pinionRadius: 0.03,
        mass: scalar('Steering Link Mass', linkRec['Mass'] ?? 5),
        inertia: isoInertia(
          linkRec['Inertia'] !== undefined
            ? posVec3('Steering Link Inertia', linkRec['Inertia'])
            : [0.04, 0.04, 0.04]
        ),
        stiffness,
        damping,
        maxForce,
      },
    };
  }

  throw new RangeError(`unsupported Chrono steering template '${template}'`);
}

function parseTire(
  source: ChronoJsonSource,
  resolveText: (path: string) => string,
  opts: ChronoVehicleImportOptions,
  ignored: string[]
): ParsedTire {
  const doc = parseChronoJson('tire', source);
  const template = expectTemplate(doc, 'Tire', 'tire');
  if (doc.Visualization !== undefined) ignored.push('tire.Visualization');

  if (template === 'FialaTire') {
    const rawText = typeof source === 'string' ? source : JSON.stringify(doc);
    const loaded = loadFialaTireJson(rawText);
    for (const k of loaded.ignored) ignored.push(`tire.${k}`);
    return {
      template,
      radius: loaded.radius,
      tire: loaded.tire,
      tireDamping: loaded.tireDamping,
      mass: loaded.mass,
      spinInertia: loaded.inertia[1]!,
      friction: loaded.tire.maxFriction,
      cornering: loaded.tire.lateralStiffness,
    };
  }

  if (template === 'Pac02Tire') {
    const propFile = doc['Property File'];
    if (typeof propFile !== 'string' || !propFile.trim())
      throw new TypeError('Pac02Tire requires a Property File path');
    const tirText = resolveText(propFile);
    const loaded = loadPac02Tir(tirText, opts.pac02);
    for (const k of loaded.ignored) ignored.push(`tire.${k}`);
    const mass = doc.Mass !== undefined ? scalar('Tire Mass', doc.Mass) : 12;
    const inertia =
      doc.Inertia !== undefined ? posVec3('Tire Inertia', doc.Inertia) : ([1, 1.5, 1] as Triple);
    return {
      template,
      radius: loaded.radius,
      tire: loaded.tire,
      tireDamping: loaded.tireDamping,
      mass,
      spinInertia: inertia[1],
      friction: opts.defaultFriction ?? 0.9,
      cornering: opts.defaultCornering ?? 60000,
    };
  }

  if (template === 'TMeasyTire') {
    const p = recordAt(doc, 'TMeasy Parameters');
    if (!p) throw new TypeError('TMeasyTire requires TMeasy Parameters');
    const radius = scalar('Unloaded Radius', p['Unloaded Radius']);
    const width = p['Width'] !== undefined ? scalar('Width', p['Width']) : 0.25;
    const mass = scalar('Mass', doc.Mass ?? p.Mass ?? 12);
    const inertia = posVec3('Inertia', doc.Inertia ?? p.Inertia ?? [1, 1.5, 1]);
    const nomLoad = scalar('Nominal Load', p['Nominal Load'] ?? p['Load'] ?? 4000);
    const maxLoad = scalar('Max Load', p['Max Load'] ?? nomLoad * 3);
    const refFric = scalar(
      'Coefficient of Friction',
      doc['Coefficient of Friction'] ?? p['Coefficient of Friction'] ?? 0.8
    );
    const radialStiffness = scalar('Vertical Stiffness', p['Vertical Stiffness']);
    const tireDamping = scalar('Vertical Damping', p['Vertical Damping'] ?? 50, 'nonNegative');
    const lon = recordAt(p, 'Longitudinal') ?? {};
    const lat = recordAt(p, 'Lateral') ?? {};
    const pair2 = (obj: JsonRecord, key: string, fallback: Pair): Pair => {
      if (obj[key] === undefined) return fallback;
      const arr = readValue(key, obj[key], { components: 2, rule: 'positive' });
      return [arr[0]!, arr[1]!];
    };
    const tire: TMeasyModel = {
      model: 'tmeasy',
      nominalLoad: nomLoad,
      maxLoad,
      referenceFriction: refFric,
      radialStiffness,
      width,
      rollingResistance: scalar(
        'Rolling Resistance',
        p['Rolling Resistance'] ?? 0.01,
        'nonNegative'
      ),
      longitudinal: {
        stiffness: pair2(lon, 'Initial Slope', [80000, 140000]),
        peakForce: pair2(lon, 'Peak Force', [nomLoad * 1.0, nomLoad * 1.8]),
        slidingForce: pair2(lon, 'Sliding Force', [nomLoad * 0.8, nomLoad * 1.45]),
        peakSlip: pair2(lon, 'Peak Slip', [0.12, 0.14]),
        slidingSlip: pair2(lon, 'Sliding Slip', [0.4, 0.45]),
      },
      lateral: {
        stiffness: pair2(lat, 'Initial Slope', [60000, 100000]),
        peakForce: pair2(lat, 'Peak Force', [nomLoad * 0.9, nomLoad * 1.6]),
        slidingForce: pair2(lat, 'Sliding Force', [nomLoad * 0.75, nomLoad * 1.35]),
        peakSlip: pair2(lat, 'Peak Slip', [0.15, 0.18]),
        slidingSlip: pair2(lat, 'Sliding Slip', [0.5, 0.55]),
      },
    };
    return {
      template,
      radius,
      tire,
      tireDamping,
      mass,
      spinInertia: inertia[1],
      friction: refFric,
      cornering: tire.lateral.stiffness[0],
    };
  }

  if (template === 'TMsimpleTire') {
    const mass = scalar('Mass', doc.Mass ?? 11);
    const inertia = posVec3('Inertia', doc.Inertia ?? [0.8, 1.4, 0.8]);
    const est = recordAt(doc, 'Estimate');
    if (est) {
      const rawAspect = scalar('Aspect Ratio', est['Aspect Ratio']);
      const aspectRatio = rawAspect > 1 ? rawAspect / 100 : rawAspect;
      const rawRim = scalar('Rim Diameter', est['Rim Diameter']);
      const rimDiameter = rawRim > 2 ? rawRim * 0.0254 : rawRim;
      const ratedLoad =
        est['Rated Load'] !== undefined
          ? scalar('Rated Load', est['Rated Load'])
          : 9.81 * 45 * 10 ** (0.01247 * scalar('Load Index', est['Load Index'] ?? 95));
      const fitted = estimateTMsimpleTire({
        category: est['Class'] === 'truck' ? 'truck' : 'passenger',
        ratedLoad,
        mass,
        width: scalar('Width', est['Width']),
        aspectRatio,
        rimDiameter,
      });
      return {
        template,
        radius: fitted.radius,
        tire: fitted.tire,
        tireDamping: fitted.tireDamping,
        mass,
        spinInertia: inertia[1],
        friction: fitted.tire.referenceFriction,
        cornering: fitted.tire.lateral.stiffness[0],
      };
    }
    const p = recordAt(doc, 'TMsimple Parameters');
    if (!p) throw new TypeError('TMsimpleTire requires TMsimple Parameters or Estimate');
    const radius = scalar('Unloaded Radius', p['Unloaded Radius']);
    const nomLoad = scalar('Nominal Load', p['Nominal Load'] ?? 4000);
    const maxLoad = scalar('Max Load', p['Max Load'] ?? nomLoad * 3);
    const refFric = scalar(
      'Coefficient of Friction',
      doc['Coefficient of Friction'] ?? p['Coefficient of Friction'] ?? 0.8
    );
    const radialStiffness = scalar('Vertical Stiffness', p['Vertical Stiffness']);
    const tireDamping = scalar('Vertical Damping', p['Vertical Damping'] ?? 50, 'nonNegative');
    const lon = recordAt(p, 'Longitudinal') ?? {};
    const lat = recordAt(p, 'Lateral') ?? {};
    const pair2 = (obj: JsonRecord, key: string, fallback: Pair): Pair => {
      if (obj[key] === undefined) return fallback;
      const arr = readValue(key, obj[key], { components: 2, rule: 'positive' });
      return [arr[0]!, arr[1]!];
    };
    const tire: TMsimpleModel = {
      model: 'tmsimple',
      nominalLoad: nomLoad,
      maxLoad,
      referenceFriction: refFric,
      radialStiffness,
      width: p['Width'] !== undefined ? scalar('Width', p['Width']) : 0.22,
      rollingResistance: scalar(
        'Rolling Resistance',
        p['Rolling Resistance'] ?? 0.01,
        'nonNegative'
      ),
      longitudinal: {
        stiffness: pair2(lon, 'Initial Slope', [80000, 140000]),
        peakForce: pair2(lon, 'Peak Force', [nomLoad * 1.0, nomLoad * 1.8]),
        slidingForce: pair2(lon, 'Sliding Force', [nomLoad * 0.8, nomLoad * 1.45]),
      },
      lateral: {
        stiffness: pair2(lat, 'Initial Slope', [60000, 100000]),
        peakForce: pair2(lat, 'Peak Force', [nomLoad * 0.9, nomLoad * 1.6]),
        slidingForce: pair2(lat, 'Sliding Force', [nomLoad * 0.75, nomLoad * 1.35]),
      },
    };
    return {
      template,
      radius,
      tire,
      tireDamping,
      mass,
      spinInertia: inertia[1],
      friction: refFric,
      cornering: tire.lateral.stiffness[0],
    };
  }

  if (template === 'Pac89Tire') {
    const p = recordAt(doc, 'Pac89 Parameters') ?? doc;
    const radius = scalar('Unloaded Radius', p['Unloaded Radius']);
    const mass = scalar('Mass', doc.Mass ?? 12);
    const inertia = posVec3('Inertia', doc.Inertia ?? [1, 1.5, 1]);
    const refFric = scalar(
      'Coefficient of Friction',
      doc['Coefficient of Friction'] ?? p['Coefficient of Friction'] ?? 0.8
    );
    const tire: Pac89Model = checkedPac89({
      model: 'pac89',
      width: scalar('Width', p['Width'] ?? 0.25),
      referenceFriction: refFric,
      lateralStiffness: scalar('Lateral Stiffness', p['Lateral Stiffness'] ?? 150000),
      radialStiffness: scalar('Vertical Stiffness', p['Vertical Stiffness']),
      rollingResistance: scalar(
        'Rolling Resistance',
        p['Rolling Resistance'] ?? 0.01,
        'nonNegative'
      ),
      longitudinal: readValue('Longitudinal', p['Longitudinal'], {
        components: 11,
        rule: 'finite',
      }),
      lateral: readValue('Lateral', p['Lateral'], { components: 14, rule: 'finite' }),
      aligning: readValue('Aligning', p['Aligning'], { components: 18, rule: 'finite' }),
    });
    return {
      template,
      radius,
      tire,
      tireDamping: scalar('Vertical Damping', p['Vertical Damping'] ?? 50, 'nonNegative'),
      mass,
      spinInertia: inertia[1],
      friction: refFric,
      cornering: opts.defaultCornering ?? 60000,
    };
  }

  throw new RangeError(`unsupported Chrono tire template '${template}'`);
}

/**
 * Import a Chrono::Vehicle 10 JSON vehicle bundle (or `WheeledVehicle` JSON with
 * an in-memory `files` map / `resolveFile` callback) into a PhysJS chassis
 * descriptor and `VehicleOptions` ready for `addBody` + `createVehicle`.
 */
export function importChronoVehicleJson(
  input: ChronoVehicleJsonInput,
  importOptions: ChronoVehicleImportOptions = {}
): ImportedChronoVehicle {
  fields('Chrono vehicle input', input, INPUT_KEYS);
  fields('Chrono vehicle import options', importOptions, OPTION_KEYS);

  const ignored: string[] = [];
  const warnings: string[] = [];
  const templates: Record<string, string> = {};

  const resolveSource = (path: string, label: string): ChronoJsonSource => {
    if (input.files && Object.hasOwn(input.files, path)) return input.files[path]!;
    if (input.resolveFile) return input.resolveFile(path);
    throw new RangeError(`missing Chrono input file '${path}' for ${label}`);
  };
  const resolveDoc = (path: string, label: string): JsonRecord =>
    parseChronoJson(label, resolveSource(path, label));
  const resolveText = (path: string): string => {
    const src = resolveSource(path, path);
    if (typeof src !== 'string') throw new TypeError(`expected text file for '${path}'`);
    return src;
  };

  const veh = parseChronoJson('vehicle', input.vehicle);
  templates.vehicle = expectTemplate(veh, 'Vehicle', 'vehicle');
  if (templates.vehicle !== 'WheeledVehicle')
    throw new RangeError(`unsupported Chrono vehicle template '${templates.vehicle}'`);

  const name = typeof veh.Name === 'string' ? veh.Name : undefined;
  const axlesRaw = veh.Axles;
  if (!Array.isArray(axlesRaw) || axlesRaw.length !== 2)
    throw new RangeError('PhysJS vehicle import requires exactly 2 axles');
  const frontAxle = axlesRaw[0];
  const rearAxle = axlesRaw[1];
  requireRecord('front axle', frontAxle);
  requireRecord('rear axle', rearAxle);

  const frontLoc = vec3(
    'front Suspension Location',
    frontAxle['Suspension Location'] ?? [1.5, 0, 0]
  );
  const rearLoc = vec3('rear Suspension Location', rearAxle['Suspension Location'] ?? [-1.5, 0, 0]);
  const wheelbase = scalar('wheelbase', frontLoc[0] - rearLoc[0]);

  // Chassis
  const chassisRef = recordAt(veh, 'Chassis');
  const chassisDoc = input.chassis
    ? parseChronoJson('chassis', input.chassis)
    : typeof chassisRef?.['Input File'] === 'string'
      ? resolveDoc(chassisRef['Input File'], 'chassis')
      : (() => {
          throw new TypeError('vehicle requires Chassis Input File or chassis override');
        })();
  templates.chassis = String(chassisDoc.Template ?? '');
  const { chassis, comOffset } = parseChassis(chassisDoc, ignored);

  // Suspensions
  const suspOverrides = splitAxlePair(input.suspensions);
  const frontSuspDoc = suspOverrides.front
    ? parseChronoJson('front suspension', suspOverrides.front)
    : typeof frontAxle['Suspension Input File'] === 'string'
      ? resolveDoc(frontAxle['Suspension Input File'], 'front suspension')
      : (() => {
          throw new TypeError('front axle requires Suspension Input File or suspensions override');
        })();
  const rearSuspDoc = suspOverrides.rear
    ? parseChronoJson('rear suspension', suspOverrides.rear)
    : typeof rearAxle['Suspension Input File'] === 'string'
      ? resolveDoc(rearAxle['Suspension Input File'], 'rear suspension')
      : frontSuspDoc;
  const frontSusp = parseSuspension(frontSuspDoc, true, ignored, warnings);
  const rearSusp = parseSuspension(rearSuspDoc, false, ignored, warnings);
  templates.frontSuspension = frontSusp.template;
  templates.rearSuspension = rearSusp.template;

  if (Math.abs(frontSusp.track - rearSusp.track) > 1e-3) {
    warnings.push(
      `front track (${frontSusp.track.toFixed(3)} m) and rear track (${rearSusp.track.toFixed(3)} m) averaged for symmetric footprint`
    );
  }
  const track = 0.5 * (frontSusp.track + rearSusp.track);
  const restLength = frontSusp.restLength;
  const stiffness = frontSusp.stiffness;
  const damping = frontSusp.damping;
  const hubY = 0.5 * (frontLoc[2] + frontSusp.spindleZ + rearLoc[2] + rearSusp.spindleZ);
  const anchorY = hubY + restLength;

  // Steering
  const steerList = Array.isArray(veh['Steering Subsystems']) ? veh['Steering Subsystems'] : [];
  const firstSteer = steerList[0];
  if (firstSteer !== undefined) requireRecord('steering subsystem', firstSteer);
  const steerLoc =
    firstSteer?.['Location'] !== undefined
      ? vec3('Steering Location', firstSteer['Location'])
      : frontLoc;
  const steerDoc = input.steering
    ? parseChronoJson('steering', input.steering)
    : typeof firstSteer?.['Input File'] === 'string'
      ? resolveDoc(firstSteer['Input File'], 'steering')
      : undefined;
  const parsedSteering = steerDoc
    ? parseSteering(steerDoc, frontSusp, frontLoc, steerLoc, importOptions.steeringServo)
    : undefined;
  if (parsedSteering) templates.steering = parsedSteering.template;

  // Anti-roll bars
  const arbOverrides = splitAxlePair(input.antiRoll);
  const frontArbDoc = arbOverrides.front
    ? parseChronoJson('front anti-roll bar', arbOverrides.front)
    : typeof frontAxle['Antirollbar Input File'] === 'string'
      ? resolveDoc(frontAxle['Antirollbar Input File'], 'front anti-roll bar')
      : undefined;
  const rearArbDoc = arbOverrides.rear
    ? parseChronoJson('rear anti-roll bar', arbOverrides.rear)
    : typeof rearAxle['Antirollbar Input File'] === 'string'
      ? resolveDoc(rearAxle['Antirollbar Input File'], 'rear anti-roll bar')
      : undefined;
  const antiRoll: VehicleAxles<VehicleAntiRollOptions> | undefined =
    frontArbDoc || rearArbDoc
      ? {
          ...(frontArbDoc ? { front: parseAntiRoll(frontArbDoc) } : {}),
          ...(rearArbDoc ? { rear: parseAntiRoll(rearArbDoc) } : {}),
        }
      : undefined;
  if (frontArbDoc) templates.frontAntiRoll = String(frontArbDoc.Template);
  if (rearArbDoc) templates.rearAntiRoll = String(rearArbDoc.Template);

  // Wheels
  const wheelOverrides = splitAxlePair(input.wheels);
  const loadWheel = (override: ChronoJsonSource | undefined, axle: JsonRecord, label: string) => {
    const file = axle['Left Wheel Input File'] ?? axle['Right Wheel Input File'];
    if (!override && typeof file !== 'string') return { mass: 0, spinInertia: 0 };
    const doc = override ? parseChronoJson(label, override) : resolveDoc(file as string, label);
    expectTemplate(doc, 'Wheel', label);
    const mass = scalar(`${label} Mass`, doc.Mass ?? 0, 'nonNegative');
    const inertia =
      doc.Inertia !== undefined
        ? posVec3(`${label} Inertia`, doc.Inertia)
        : ([0.1, 0.1, 0.1] as Triple);
    return { mass, spinInertia: inertia[1] };
  };
  const frontWheel = loadWheel(wheelOverrides.front, frontAxle, 'front wheel');
  const rearWheel = loadWheel(wheelOverrides.rear, rearAxle, 'rear wheel');

  // Brakes
  const brakeOverrides = splitAxlePair(input.brakes);
  const loadBrake = (override: ChronoJsonSource | undefined, axle: JsonRecord, label: string) => {
    const file = axle['Left Brake Input File'] ?? axle['Right Brake Input File'];
    if (!override && typeof file !== 'string') return 1500;
    const doc = override ? parseChronoJson(label, override) : resolveDoc(file as string, label);
    const tmpl = expectTemplate(doc, 'Brake', label);
    if (tmpl !== 'BrakeSimple' && tmpl !== 'BrakeShafts')
      throw new RangeError(`unsupported Chrono brake template '${tmpl}'`);
    return scalar(`${label} Maximum Torque`, doc['Maximum Torque'] ?? 1500, 'nonNegative');
  };
  const frontBrakePerWheel = loadBrake(brakeOverrides.front, frontAxle, 'front brake');
  const rearBrakePerWheel = loadBrake(brakeOverrides.rear, rearAxle, 'rear brake');
  const maxBrakeTorque = Math.max(1, 2 * (frontBrakePerWheel + rearBrakePerWheel));
  const frontBrake = (2 * frontBrakePerWheel) / maxBrakeTorque;

  // Tires
  const tireOverrides = splitAxlePair(input.tires);
  const frontTireSrc =
    tireOverrides.front ??
    (typeof frontAxle['Tire Input File'] === 'string'
      ? resolveSource(frontAxle['Tire Input File'], 'front tire')
      : undefined);
  const parsedTire = frontTireSrc
    ? parseTire(frontTireSrc, resolveText, importOptions, ignored)
    : undefined;
  if (parsedTire) templates.tire = parsedTire.template;
  const radius = parsedTire?.radius ?? 0.4;
  const wheelInertia = Math.max(
    0.1,
    0.5 * (frontWheel.spinInertia + rearWheel.spinInertia) + (parsedTire?.spinInertia ?? 1.2)
  );
  const unsprungMass =
    0.5 * (frontSusp.unsprungMass + rearSusp.unsprungMass) +
    0.5 * (frontWheel.mass + rearWheel.mass) +
    (parsedTire?.mass ?? 12);

  // Driveline
  const driveRef = recordAt(veh, 'Driveline');
  const driveDoc = input.driveline
    ? parseChronoJson('driveline', input.driveline)
    : typeof driveRef?.['Input File'] === 'string'
      ? resolveDoc(driveRef['Input File'], 'driveline')
      : undefined;
  let frontDrive = 0;
  let finalDrive = 3.5;
  let shaftDriveline: ShaftDrivelineOptions | undefined;
  if (driveDoc) {
    const tmpl = expectTemplate(driveDoc, 'Driveline', 'driveline');
    templates.driveline = tmpl;
    if (tmpl === 'SimpleDriveline' || tmpl === 'SimpleDrivelineXWD') {
      frontDrive = scalar(
        'Front Torque Fraction',
        driveDoc['Front Torque Fraction'] ?? 0.5,
        'nonNegative'
      );
      if (frontDrive > 1) throw new RangeError('Front Torque Fraction must be in [0, 1]');
      const conical =
        driveDoc['Conical Gear Ratio'] !== undefined
          ? Math.abs(scalar('Conical Gear Ratio', driveDoc['Conical Gear Ratio'], 'finite'))
          : 1 / 3.5;
      finalDrive = conical < 1 ? 1 / conical : conical;
    } else if (tmpl === 'ShaftsDriveline2WD' || tmpl === 'ShaftsDriveline4WD') {
      const ratioRaw = Math.abs(
        scalar('Conical Gear Ratio', driveDoc['Conical Gear Ratio'] ?? 0.3, 'finite')
      );
      const ratio = ratioRaw > 1 ? 1 / ratioRaw : ratioRaw;
      if (!(ratio > 0 && ratio < 1))
        throw new RangeError('Conical Gear Ratio must yield ratio in (0, 1)');
      finalDrive = 1 / ratio;
      const carrierInertia = scalar(
        'Differential Box Inertia',
        driveDoc['Differential Box Inertia'] ?? 0.6
      );
      const lockingTorque =
        driveDoc['Axle Differential Locking Limit'] !== undefined
          ? scalar(
              'Axle Differential Locking Limit',
              driveDoc['Axle Differential Locking Limit'],
              'nonNegative'
            )
          : undefined;
      if (tmpl === 'ShaftsDriveline4WD') {
        frontDrive = scalar(
          'Front Torque Fraction',
          driveDoc['Front Torque Fraction'] ?? 0.5,
          'nonNegative'
        );
        if (!(frontDrive > 0 && frontDrive < 1)) frontDrive = 0.5;
        const frontShaft = scalar('Front Shaft Inertia', driveDoc['Front Shaft Inertia'] ?? 0.4);
        const rearShaft = scalar('Rear Shaft Inertia', driveDoc['Rear Shaft Inertia'] ?? 0.4);
        const centerLock =
          driveDoc['Central Differential Locking Limit'] !== undefined
            ? scalar(
                'Central Differential Locking Limit',
                driveDoc['Central Differential Locking Limit'],
                'nonNegative'
              )
            : undefined;
        const axle = (shaftInertia: number): DrivenAxleOptions => ({
          ratio,
          carrierInertia,
          shaftInertia,
          ...(lockingTorque ? { lockingTorque } : {}),
        });
        shaftDriveline = {
          front: axle(frontShaft),
          rear: axle(rearShaft),
          ...(centerLock ? { centerLockingTorque: centerLock } : {}),
        };
      } else {
        const driven = driveDoc['Driven Axle'] === 'front' ? 'front' : 'rear';
        frontDrive = driven === 'front' ? 1 : 0;
        const axle: DrivenAxleOptions = {
          ratio,
          carrierInertia,
          ...(lockingTorque ? { lockingTorque } : {}),
        };
        shaftDriveline = driven === 'front' ? { front: axle } : { rear: axle };
      }
    } else {
      throw new RangeError(`unsupported Chrono driveline template '${tmpl}'`);
    }
  }

  // Engine + Transmission
  const engDoc = input.engine ? parseChronoJson('engine', input.engine) : undefined;
  const transDoc = input.transmission
    ? parseChronoJson('transmission', input.transmission)
    : undefined;
  let torqueCurve: Pair[] = [
    [800, 220],
    [3500, 340],
    [6000, 240],
  ];
  let closedThrottle: Pair[] | undefined;
  let lossCurve: Pair[] | undefined;
  let drivetrainInertia: number | undefined;
  let useShaftDrive = !!shaftDriveline;

  if (engDoc) {
    const tmpl = expectTemplate(engDoc, 'Engine', 'engine');
    templates.engine = tmpl;
    if (tmpl === 'EngineSimpleMap' || tmpl === 'EngineShafts') {
      const fullMap = engDoc['Map Full Throttle'] ?? engDoc['Torque Map'];
      if (fullMap !== undefined)
        torqueCurve = readCurvePairs('Map Full Throttle', fullMap, RAD_S_TO_RPM);
      const zeroMap = engDoc['Map Zero Throttle'] ?? engDoc['Losses Map'];
      if (zeroMap !== undefined) {
        closedThrottle = readCurvePairs('Map Zero Throttle', zeroMap, RAD_S_TO_RPM);
        lossCurve = readCurvePairs('Losses Map', zeroMap, 1).map(
          ([w, t]) => [w, Math.min(0, t)] as const
        );
      }
      if (tmpl === 'EngineShafts') {
        useShaftDrive = true;
        drivetrainInertia = scalar(
          'Motor Block Inertia',
          engDoc['Motor Block Inertia'] ?? engDoc['Crankshaft Inertia'] ?? 0.4
        );
      }
    } else {
      throw new RangeError(`unsupported Chrono engine template '${tmpl}'`);
    }
  }

  let gears: number[] = [3.5, 2.1, 1.4, 1.0];
  let reverseRatio = 3.2;
  let automatic: AutomaticTransmissionOptions | undefined;
  let shaftDrive: VehicleShaftDriveOptions | undefined;

  if (transDoc) {
    const tmpl = expectTemplate(transDoc, 'Transmission', 'transmission');
    templates.transmission = tmpl;
    const fwdRaw = transDoc['Forward Gear Ratios'];
    if (Array.isArray(fwdRaw) && fwdRaw.length > 0) {
      gears = fwdRaw
        .map((r) => {
          const v = scalar('Forward Gear Ratio', r);
          return v < 1 ? 1 / v : v;
        })
        .sort((a, b) => b - a);
    }
    if (transDoc['Reverse Gear Ratio'] !== undefined) {
      const rev = Math.abs(scalar('Reverse Gear Ratio', transDoc['Reverse Gear Ratio'], 'finite'));
      reverseRatio = rev < 1 ? 1 / rev : rev;
    }
    const shiftRaw = transDoc['Shift Points'];
    if (tmpl === 'AutomaticTransmissionSimpleMap') {
      const bandsRpm =
        Array.isArray(shiftRaw) && shiftRaw.length === gears.length
          ? shiftRaw.map((row) => {
              const p = readValue('Shift Points', row, { components: 2, rule: 'positive' });
              return [p[0]! * RAD_S_TO_RPM, p[1]! * RAD_S_TO_RPM] as const;
            })
          : gears.map(() => [1400, 4200] as const);
      automatic = {
        closedThrottle: closedThrottle ?? [
          [torqueCurve[0]![0], -20],
          [torqueCurve[torqueCurve.length - 1]![0], -50],
        ],
        shiftBands: bandsRpm,
        ...(transDoc['Shift Latency'] !== undefined
          ? { shiftTime: scalar('Shift Latency', transDoc['Shift Latency'], 'nonNegative') }
          : {}),
      };
    } else if (tmpl === 'AutomaticTransmissionShafts' || tmpl === 'ManualTransmissionShafts') {
      useShaftDrive = true;
      const tc = recordAt(transDoc, 'Torque Converter') ?? {};
      const capFactor = normalizeConverterCurve(
        tc['Capacity Factor Map'] !== undefined
          ? readCurvePairs('Capacity Factor Map', tc['Capacity Factor Map'], 1)
          : [
              [0, 6],
              [0.85, 6],
              [1.0, 20],
            ],
        false
      );
      const trMap = normalizeConverterCurve(
        tc['Torque Ratio Map'] !== undefined
          ? readCurvePairs('Torque Ratio Map', tc['Torque Ratio Map'], 1)
          : [
              [0, 2.0],
              [0.85, 1.0],
              [1.0, 1.0],
            ],
        true
      );
      const shiftBands =
        Array.isArray(shiftRaw) && shiftRaw.length === gears.length
          ? shiftRaw.map((row) =>
              readValue('Shift Points', row, { components: 2, rule: 'positive' })
            )
          : gears.map(() => [140, 420]);
      shaftDrive = {
        initialSpeed: 100,
        turbineInertia: scalar('Input Shaft Inertia', transDoc['Input Shaft Inertia'] ?? 0.2),
        outputInertia: scalar('Output Shaft Inertia', transDoc['Output Shaft Inertia'] ?? 0.2),
        ...(lossCurve ? { lossCurve: normalizeShaftCurve(lossCurve, true) } : {}),
        converter: { capacityFactor: capFactor, torqueRatio: trMap },
        gearbox: {
          shiftBands,
          torqueLimit: scalar('Clutch Torque Limit', transDoc['Clutch Torque Limit'] ?? 2000),
          synchronizerTorque: scalar('Synchronizer Torque', transDoc['Synchronizer Torque'] ?? 400),
        },
        ...(shaftDriveline ? { driveline: shaftDriveline } : {}),
      };
      drivetrainInertia ??= 0.4;
    } else {
      throw new RangeError(`unsupported Chrono transmission template '${tmpl}'`);
    }
  } else if (useShaftDrive && shaftDriveline) {
    drivetrainInertia ??= 0.4;
    shaftDrive = {
      initialSpeed: 100,
      turbineInertia: 0.2,
      outputInertia: 0.2,
      converter: {
        capacityFactor: [
          [0, 6],
          [0.85, 6],
          [1.0, 20],
        ],
        torqueRatio: [
          [0, 2.0],
          [0.85, 1.0],
          [1.0, 1.0],
        ],
      },
      gearbox: {
        shiftBands: gears.map(() => [140, 420]),
        torqueLimit: 2000,
        synchronizerTorque: 400,
      },
      driveline: shaftDriveline,
    };
  }

  // Assemble physical suspension if enabled and tread tire is present
  const physical = importOptions.physicalSuspension ?? true;
  let suspension: VehicleSuspensionOptions | undefined;
  if (physical && parsedTire) {
    if (frontSusp.frontMacPherson && !parsedSteering)
      throw new RangeError('MacPhersonStrut suspension requires a steering subsystem');
    suspension = {
      unsprungMass,
      inertia: frontSusp.carrierInertia,
      tireDamping: parsedTire.tireDamping,
      ...(frontSusp.wishbone ? { wishbone: frontSusp.wishbone } : {}),
      ...(frontSusp.frontMacPherson ? { frontMacPherson: frontSusp.frontMacPherson } : {}),
      ...(rearSusp.rearTrailingArm ? { rearTrailingArm: rearSusp.rearTrailingArm } : {}),
      ...(rearSusp.rearLeafAxle ? { rearLeafAxle: rearSusp.rearLeafAxle } : {}),
      ...(rearSusp.rearThreeLinkAxle ? { rearThreeLinkAxle: rearSusp.rearThreeLinkAxle } : {}),
      ...(frontSusp.shock && !frontSusp.frontMacPherson ? { shock: frontSusp.shock } : {}),
      ...(antiRoll ? { antiRoll } : {}),
      ...(parsedSteering ? { steering: parsedSteering.steering } : {}),
    };
  }

  const needsExplicit =
    useShaftDrive || parsedTire?.tire.model === 'chronoFiala' || parsedTire?.tire.model === 'pac02';
  const tireIntegration =
    importOptions.tireIntegration ?? (needsExplicit ? 'explicit' : 'implicit');
  const camber =
    frontSusp.camber !== 0 || rearSusp.camber !== 0
      ? [frontSusp.camber, frontSusp.camber, rearSusp.camber, rearSusp.camber]
      : undefined;

  const options: VehicleOptions = {
    wheelbase,
    track,
    anchorY,
    radius,
    restLength,
    stiffness,
    damping,
    friction: parsedTire?.friction ?? importOptions.defaultFriction ?? 0.9,
    cornering: parsedTire?.cornering ?? importOptions.defaultCornering ?? 60000,
    ...(parsedTire ? { tire: parsedTire.tire, wheelInertia, tireIntegration } : {}),
    ...(importOptions.tireContact ? { tireContact: importOptions.tireContact } : {}),
    ...(suspension ? { suspension } : {}),
    ...(camber && parsedTire ? { camber } : {}),
    ...(drivetrainInertia !== undefined ? { drivetrainInertia } : {}),
    ...(automatic && !shaftDrive ? { automatic } : {}),
    ...(shaftDrive ? { shaftDrive } : {}),
    maxSteer: parsedSteering?.maxSteer ?? 0.55,
    maxBrakeTorque,
    frontBrake,
    frontDrive,
    torqueCurve: shaftDrive ? normalizeShaftCurve(torqueCurve, false) : torqueCurve,
    gears,
    reverseRatio,
    finalDrive,
    efficiency: shaftDrive ? 1 : 0.9,
  };

  return {
    ...(name !== undefined ? { name } : {}),
    chassis,
    comOffset,
    options,
    templates,
    ignored,
    warnings,
  };
}
