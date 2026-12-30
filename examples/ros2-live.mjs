// Run against a local ROS 2 Foxglove bridge. The bridge and ROS node own the DDS configuration.
import { setTimeout as delay } from 'node:timers/promises';
import {
  addBody,
  createWorld,
  createWasmStepper,
  createRos2Bridge,
  createRos2VelocityController,
  ROS2_BRIDGE_PROTOCOLS,
  ros2Clock,
  ros2Odometry,
  ros2Transforms,
  step,
} from '@danielsimonjr/physjs';

const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'kinematic-velocity' });
const link = { parent: 'odom', child: 'base_link', body };
const control = createRos2VelocityController(world, body, { timeout: 0.25 });
const advance = process.argv.includes('--wasm') ? createWasmStepper() : step;
const socket = new WebSocket(process.env.PHYSJS_ROS2_URL ?? 'ws://127.0.0.1:8765', [
  ...ROS2_BRIDGE_PROTOCOLS,
]);
let failure;
let stopped = false;
const bridge = createRos2Bridge(socket, {
  publish: [
    { topic: '/physjs/clock', type: 'rosgraph_msgs/msg/Clock' },
    { topic: '/physjs/tf', type: 'tf2_msgs/msg/TFMessage' },
    { topic: '/physjs/odom', type: 'nav_msgs/msg/Odometry' },
  ],
  subscribe: [{ topic: '/physjs/cmd_vel', type: 'geometry_msgs/msg/Twist' }],
  onMessage: ({ data }) => control.receive(data),
  onError(error) {
    failure = error;
    control.stop();
  },
});
const deadline = setTimeout(() => socket.close(), 5000);
process.once('SIGINT', () => {
  stopped = true;
});
try {
  await bridge.ready;
  clearTimeout(deadline);
  console.log('Listening on /physjs/cmd_vel for up to 30 seconds of simulation time');
  let skipped = 0;
  for (let tick = 0; tick < 3000 && !stopped; tick++) {
    await delay(10);
    if (failure) throw failure;
    control.apply();
    advance(world, 0.01);
    if (!bridge.publish({ topic: '/physjs/clock', message: ros2Clock(world.time) })) skipped++;
    if (!bridge.publish({ topic: '/physjs/odom', message: ros2Odometry(world, link) })) skipped++;
    if (!bridge.publish({ topic: '/physjs/tf', message: ros2Transforms(world, [link]) })) skipped++;
  }
  console.log({ seconds: world.time, skipped });
} finally {
  clearTimeout(deadline);
  control.stop();
  try {
    bridge.dispose();
  } finally {
    socket.close();
  }
}
