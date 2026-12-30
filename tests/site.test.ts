import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';

// The comparison runs two independent scans of both packages. Bound each build.
const buildTimeout = 60_000;

it(
  'builds a reproducible site from the README and both public entry points',
  () => {
    const output = mkdtempSync(join(tmpdir(), 'physjs-site-'));
    function generate() {
      execFileSync('bun', ['run', 'docs:site', output], { timeout: buildTimeout });
      return ['index.html', 'api/index.html'].map((file) =>
        readFileSync(join(output, file), 'utf8')
      );
    }

    try {
      const pages = generate();
      expect(pages[0]).toContain('PhysJS');
      expect(pages[0]).toContain('const ball = addBody(world,');
      expect(pages[0]).toContain('href="api/"');
      expect(pages[0]).toMatch(
        /<a [^>]*href="https:\/\/buymeacoffee.com\/danielsimonjr"[^>]*target="_blank"[^>]*rel="noopener"[^>]*>Buy me a coffee<\/a>/
      );
      expect(pages[1]).toContain('href="../"');
      expect(pages[1]).toContain('@danielsimonjr/physjs-core');
      expect(pages[1]).toContain('createWorld(options: WorldOptions): World');
      expect(pages[1]).toContain('Creates an empty world.');
      expect(pages[1]).toContain('functions/src/world/create-world.ts#L');
      expect(pages[1]).toContain('CORE_VERSION');
      expect(pages[1]).toContain('createDynamicTree&lt;T extends number = number&gt;');
      expect(pages[1]).not.toContain('GENERATION_LIMIT');
      expect(generate()).toEqual(pages);
    } finally {
      rmSync(output, { recursive: true, force: true });
    }
  },
  2 * buildTimeout
);
