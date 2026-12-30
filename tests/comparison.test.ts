import { readFileSync, statSync } from 'node:fs';
import { expect, it } from 'vitest';

// Validate the evidence index without fetching any native engine or remote document.
it('keeps the capability index connected to measurements and executable tests', () => {
  const comparison = new URL('../docs/design/ENGINE_COMPARISON.md', import.meta.url);
  const source = readFileSync(comparison, 'utf8');
  const rows = source
    .split('## What to run')[1]!
    .split('## Further validation')[0]!
    .split('\n')
    .filter((line) => line.startsWith('| '))
    .slice(2);
  expect(rows.length).toBeGreaterThan(0);
  for (const row of rows) {
    const [, capability, guide, evidence] = row.split('|');
    expect(guide, capability).toMatch(/\]\([^)]+\.md(?:#[^)]+)?\)/);
    expect(evidence, capability).toMatch(/\]\([^)]+\.test\.ts\)/);
  }
  const headings = new Map<string, Set<string>>();
  for (const [, target] of source.matchAll(/\]\(([^)]+)\)/g)) {
    const link = new URL(target!, comparison);
    if (link.protocol !== 'file:') continue;
    const fragment = link.hash.slice(1);
    link.hash = '';
    expect(statSync(link).isFile(), target).toBe(true);
    if (!fragment) continue;
    // Local comparison links use unambiguous plain-text GitHub heading anchors.
    if (!headings.has(link.href)) {
      const document = readFileSync(link, 'utf8');
      const ids = Array.from(document.matchAll(/^#+ (.+)$/gm), ([, title]) =>
        title!
          .toLowerCase()
          .replace(/[^\p{L}\p{N}_ -]/gu, '')
          .replaceAll(' ', '-')
      );
      headings.set(link.href, new Set(ids));
    }
    expect(headings.get(link.href)?.has(decodeURIComponent(fragment)), target).toBe(true);
  }
});
