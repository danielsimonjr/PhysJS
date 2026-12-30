import type { BodyHandle, World } from '@danielsimonjr/physjs-core';
import { encode, vector, writePose } from './encoding';
import { cdr } from './services';
import { Writer } from './writer';
import { bodyPose, directionToLocal } from '../collision/pose';
import { getLinearVelocity, getAngularVelocity } from '../world/bodies';
import type { Ros2BodyAcceleration } from './chrono';

export interface Ros2ViperDriver {
  /** 0 left front, 1 right front, 2 left back, 3 right back, 4 all. */
  readonly steering: readonly { readonly wheelId: number; readonly angle: number }[];
  readonly lifting: number;
}

export interface Ros2ViperControl extends Ros2ViperDriver {
  readonly stallTorque: { readonly wheelId: number; readonly torque: number };
  readonly noLoadSpeed: { readonly wheelId: number; readonly speed: number };
}

export interface Ros2RoverSpeed {
  readonly id: number;
  readonly speed: number;
}

export interface Ros2RassorDriver {
  readonly wheels: readonly Ros2RoverSpeed[];
  readonly drums: readonly Ros2RoverSpeed[];
  readonly arms: readonly Ros2RoverSpeed[];
}

function bounded(i: number, max: number) {
  if (!Number.isInteger(i) || i < 0 || i > max)
    throw new RangeError('rover id or sequence out of range');
  return i;
}

function viper(w: Writer, input: Ros2ViperDriver) {
  w.u32(bounded(input.steering.length, 4));
  for (const { angle, wheelId } of input.steering) {
    w.f64(angle);
    w.byte(bounded(wheelId, 4));
  }
  w.f64(input.lifting);
}

export function ros2ViperDriver(time: number, input: Ros2ViperDriver) {
  return encode('chrono_ros_interfaces/msg/ViperDriver', time, (w) => viper(w, input));
}

export function ros2ViperControl(time: number, input: Ros2ViperControl) {
  return encode('chrono_ros_interfaces/msg/ViperDCMotorControl', time, (w) => {
    viper(w, input);
    w.f64(input.stallTorque.torque);
    w.byte(bounded(input.stallTorque.wheelId, 3));
    w.f64(input.noLoadSpeed.speed);
    w.byte(bounded(input.noLoadSpeed.wheelId, 3));
  });
}

export function ros2RassorDriver(time: number, input: Ros2RassorDriver) {
  return encode('chrono_ros_interfaces/msg/RassorDriver', time, (w) => {
    function list(entries: readonly Ros2RoverSpeed[], max: number) {
      w.u32(bounded(entries.length, max));
      for (const { id, speed } of entries) {
        w.f64(speed);
        w.byte(bounded(id, max - 1));
      }
    }
    list(input.wheels, 4);
    list(input.drums, 2);
    list(input.arms, 2);
  });
}

/** The rover payload omits the header. It carries the same fields as the Chrono body. */
export function ros2RoverState(
  world: World,
  body: BodyHandle,
  model: 'Viper' | 'Rassor',
  acceleration: Ros2BodyAcceleration
) {
  if (
    world.dims !== 3 ||
    (model !== 'Viper' && model !== 'Rassor') ||
    acceleration.angular.length !== 3
  )
    throw new TypeError('expected a 3D rover state');
  const p = bodyPose(world, body);
  return encode(`chrono_ros_interfaces/msg/${model}`, world.time, (w) => {
    writePose(w, p);
    vector(w, getLinearVelocity(world, body));
    vector(w, directionToLocal(p, getAngularVelocity(world, body)));
    vector(w, acceleration.linear);
    vector(w, directionToLocal(p, acceleration.angular));
  });
}

/** All rover sequences have short, fixed upper bounds. Check before allocating. */
class Reader {
  private view: DataView;
  private offset = 0;
  private le: boolean;
  constructor(private bytes: Uint8Array) {
    cdr(bytes);
    this.le = bytes[1] === 1;
    this.view = new DataView(bytes.buffer, bytes.byteOffset + 4, bytes.byteLength - 4);
  }
  private at(size: number) {
    const offset = this.offset + (-this.offset & (size - 1));
    this.offset = offset + size;
    return offset;
  }
  length(max: number) {
    return bounded(this.view.getUint32(this.at(4), this.le), max);
  }
  id(max: number) {
    return bounded(this.view.getUint8(this.at(1)), max);
  }
  value() {
    const value = this.view.getFloat64(this.at(8), this.le);
    if (!Number.isFinite(value)) throw new TypeError('nonfinite rover field');
    return value;
  }
  finish() {
    const padding = this.bytes[3]!;
    if (
      this.bytes[2] !== 0 ||
      padding > 3 ||
      (this.offset !== this.view.byteLength &&
        (this.offset + padding !== this.view.byteLength || this.view.byteLength % 4 !== 0))
    )
      throw new RangeError('unexpected rover payload length');
  }
}

function steering(reader: Reader): Ros2ViperDriver {
  const entries = Array.from({ length: reader.length(4) }, () => ({
    angle: reader.value(),
    wheelId: reader.id(4),
  }));
  return { steering: entries, lifting: reader.value() };
}

export function readRos2ViperDriver(bytes: Uint8Array) {
  const reader = new Reader(bytes);
  const result = steering(reader);
  reader.finish();
  return result;
}

export function readRos2ViperControl(bytes: Uint8Array): Ros2ViperControl {
  const reader = new Reader(bytes);
  const result = {
    ...steering(reader),
    stallTorque: { torque: reader.value(), wheelId: reader.id(3) },
    noLoadSpeed: { speed: reader.value(), wheelId: reader.id(3) },
  };
  reader.finish();
  return result;
}

export function readRos2RassorDriver(bytes: Uint8Array): Ros2RassorDriver {
  const reader = new Reader(bytes);
  const list = (max: number) =>
    Array.from({ length: reader.length(max) }, () => ({
      speed: reader.value(),
      id: reader.id(max - 1),
    }));
  const result = { wheels: list(4), drums: list(2), arms: list(2) };
  reader.finish();
  return result;
}
