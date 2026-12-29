/** Recorded joint settings persist even when the associated control is disabled. */
import type { BodyHandle, JointHandle, World } from '@danielsimonjr/physjs-core';
import { bodyPose, pointToWorld } from './collision/pose';
import {
  addJoint,
  getJoint,
  removeJoint,
  setJointLimits,
  setJointMotor,
  setJointSpring,
} from './joints/joints';

interface Reader {
  id(): bigint;
  skip(n: number): number;
  flag(): boolean;
  number(): number;
  vec(): number[];
  rotation(): number[];
}

interface Distance {
  handle: JointHandle;
  restLength: number;
  spring: boolean;
  lowerSpringForce: number;
  upperSpringForce: number;
  hertz: number;
  dampingRatio: number;
  limit: boolean;
  min: number;
  max: number;
  motor: boolean;
  maxMotorForce: number;
  motorSpeed: number;
}
function editedLength(value: number) {
  return Math.max(0.005, Math.min(value, 100000));
}

function configure(world: World, d: Distance) {
  // Both native solvers use the rigid row while the spring is disabled,
  // including when dormant limit or motor settings are present.
  const flexible = d.spring && (!d.limit || d.min < d.max);
  const { hertz, dampingRatio, lowerSpringForce, upperSpringForce } = d;
  setJointSpring(world, d.handle, {
    restLength: d.restLength,
    ...(flexible && { hertz, dampingRatio, lowerSpringForce, upperSpringForce }),
  });
  setJointLimits(world, d.handle, flexible && d.limit ? [d.min, d.max] : undefined);
  if (flexible && d.motor && d.maxMotorForce > 0)
    setJointMotor(world, d.handle, d.motorSpeed, d.maxMotorForce);
  else setJointMotor(world, d.handle);
}

export class BoxJoints {
  private readonly distance = new Map<bigint, Distance>();
  readonly handles = new Map<bigint, JointHandle>();
  constructor(private readonly world: World) {}

  prune() {
    for (const [id, handle] of this.handles)
      if (!getJoint(this.world, handle)) {
        this.handles.delete(id);
        this.distance.delete(id);
      }
  }
  create(r: Reader, bodies: ReadonlyMap<bigint, BodyHandle>) {
    const world = this.world;
    r.skip(8);
    const bodyA = bodies.get(r.id()),
      bodyB = bodies.get(r.id());
    if (bodyA === undefined || bodyB === undefined) throw new RangeError('unbound joint body');
    function anchor(body: BodyHandle) {
      const local = r.vec();
      r.rotation(); // A distance link acts only at the two frame origins.
      if (world.dims === 2) local.push(0);
      return pointToWorld(bodyPose(world, body), local).slice(0, world.dims);
    }
    const anchorA = anchor(bodyA),
      anchorB = anchor(bodyB);
    r.skip(20); // Native event thresholds, contact tuning and drawing scale.
    const collideConnected = r.flag();
    const restLength = Math.max(0.005, r.number());
    const settings = {
      restLength,
      spring: r.flag(),
      lowerSpringForce: r.number(),
      upperSpringForce: r.number(),
      hertz: r.number(),
      dampingRatio: r.number(),
      limit: r.flag(),
      min: r.number(),
      max: r.number(),
      motor: r.flag(),
      maxMotorForce: r.number(),
      motorSpeed: r.number(),
    };
    settings.max = Math.max(settings.min, settings.max);
    settings.min = Math.max(0.005, settings.min);
    if (world.dims === 2 && settings.lowerSpringForce > settings.upperSpringForce)
      [settings.lowerSpringForce, settings.upperSpringForce] = [
        settings.upperSpringForce,
        settings.lowerSpringForce,
      ];
    const id = r.id();
    if (!id || this.handles.has(id)) throw new RangeError('invalid native joint ID');
    const handle = addJoint(world, {
      type: 'distance',
      bodyA,
      bodyB,
      anchorA,
      anchorB,
      collideConnected,
      restLength,
    });
    const d = { handle, ...settings };
    configure(world, d);
    this.distance.set(id, d);
    this.handles.set(id, handle);
  }

  command(op: number, r: Reader) {
    const planar = this.world.dims === 2;
    const id = r.id();
    const d = this.distance.get(id);
    if (!d) throw new RangeError('unbound or unsupported native joint ' + id);
    if (op === (planar ? 0x90 : 0x99)) {
      if (!planar) r.flag(); // PhysJS wakes both attached bodies on removal.
      removeJoint(this.world, d.handle);
      this.distance.delete(id);
      this.handles.delete(id);
      return;
    }
    // Both manifests group the ten distance edits in the same order.
    switch (op - (planar ? 0x99 : 0xa4)) {
      case 0:
        d.restLength = editedLength(r.number());
        break;
      case 1:
        d.spring = r.flag();
        break;
      case 2:
        d.lowerSpringForce = r.number();
        d.upperSpringForce = r.number();
        if (planar && d.lowerSpringForce > d.upperSpringForce)
          [d.lowerSpringForce, d.upperSpringForce] = [d.upperSpringForce, d.lowerSpringForce];
        break;
      case 3:
        d.hertz = r.number();
        break;
      case 4:
        d.dampingRatio = r.number();
        break;
      case 5:
        d.limit = r.flag();
        break;
      case 6:
        d.min = editedLength(r.number());
        d.max = editedLength(r.number());
        if (d.min > d.max) [d.min, d.max] = [d.max, d.min];
        break;
      case 7:
        d.motor = r.flag();
        break;
      case 8:
        d.motorSpeed = r.number();
        break;
      case 9:
        d.maxMotorForce = r.number();
        break;
      default:
        throw new RangeError('unsupported joint command');
    }
    configure(this.world, d);
  }
}
