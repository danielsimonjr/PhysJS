import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import {
  addBody,
  addCollider,
  createWorld,
  findContacts,
  setPosition,
  sleepBody,
} from '@danielsimonjr/physjs';

function scene(mode, layout) {
  const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { broadphase: mode } });
  const items = [];
  const width = layout === 'dense' ? 8 : 40;
  const spacing = layout === 'dense' ? 0.92 : 1.25;
  for (let i = 0; i < width * width; i++) {
    const x = (i % width) * spacing,
      y = Math.floor(i / width) * spacing;
    const type = layout === 'static' && i % 20 !== 0 ? 'static' : 'dynamic';
    const h = addBody(world, { type, position: [x, y, 0] });
    addCollider(world, h, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
    if (layout === 'sleeping') sleepBody(world, h);
    if (type === 'dynamic' && layout !== 'sleeping') items.push({ h, x, y });
  }
  return (frame) => {
    for (const { h, x, y } of items)
      setPosition(world, h, [x + 0.04 * Math.cos(y + frame / 10), y, 0]);
    const start = performance.now();
    const contacts = findContacts(world);
    return { ms: performance.now() - start, contacts };
  };
}

for (const layout of ['sparse', 'dense', 'sleeping', 'static']) {
  const sweep = scene('sweep', layout);
  const tree = scene('tree', layout);
  const times = [[], []];
  let pairs = 0;
  for (let frame = 0; frame < 25; frame++) {
    const a = sweep(frame),
      b = tree(frame);
    assert.deepEqual(a.contacts, b.contacts);
    pairs = a.contacts.length;
    if (frame >= 5) {
      times[0].push(a.ms);
      times[1].push(b.ms);
    }
  }
  const median = times.map((t) => {
    t.sort((a, b) => a - b);
    return ((t[9] + t[10]) / 2).toFixed(3);
  });
  console.log({ layout, pairs, sweepMs: median[0], treeMs: median[1] });
}
