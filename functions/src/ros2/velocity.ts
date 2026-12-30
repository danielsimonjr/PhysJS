import type { BodyHandle, World } from '@danielsimonjr/physjs-core';
import { bodyPose, directionToWorld } from '../collision/pose';
import { getBodyType, setLinearVelocity, setAngularVelocity } from '../world/bodies';
import { readRos2Twist } from './messages';

export interface Ros2VelocityOptions {
  /** Command lifetime in simulation seconds, starting at receipt. Default 0.25. */
  readonly timeout?: number;
  /** Express an unstamped Twist in the moving body's frame (default) or the world frame. */
  readonly frame?: 'body' | 'world';
}

/** Apply a ROS geometry_msgs/Twist to a kinematic body immediately before each rigid step. */
export function createRos2VelocityController(
  world: World,
  body: BodyHandle,
  options: Ros2VelocityOptions = {}
) {
  const { timeout = 0.25, frame = 'body' } = options;
  if (!Number.isFinite(timeout) || timeout <= 0) throw new RangeError('invalid command timeout');
  if (frame !== 'world' && frame !== 'body') throw new RangeError('invalid command frame');
  function check() {
    if (world.dims !== 3 || getBodyType(world, body) !== 'kinematic-velocity')
      throw new TypeError('expected a velocity-controlled 3D kinematic body');
  }
  check();
  const zero = [0, 0, 0];
  let command: ReturnType<typeof readRos2Twist> | undefined;
  let received = 0;
  function stop() {
    command = undefined;
    check();
    setLinearVelocity(world, body, zero);
    setAngularVelocity(world, body, zero);
  }
  return {
    /** New samples replace the previous command. Invalid data never extends its lifetime. */
    receive(data: Uint8Array) {
      check();
      command = readRos2Twist(data);
      received = world.time;
    },
    /** Re-evaluate the frame at this pose. Returns false on timeout or a backwards time jump. */
    apply(): boolean {
      check();
      if (!command || world.time < received || world.time >= received + timeout) {
        stop();
        return false;
      }
      const pose = bodyPose(world, body);
      const rotate = (v: number[]) => (frame === 'world' ? v : directionToWorld(pose, v));
      const linear = rotate(command.linear),
        angular = rotate(command.angular);
      if (!linear.every(Number.isFinite) || !angular.every(Number.isFinite)) {
        stop();
        throw new RangeError('command exceeds finite velocity range');
      }
      setLinearVelocity(world, body, linear);
      setAngularVelocity(world, body, angular);
      return true;
    },
    stop,
  };
}
