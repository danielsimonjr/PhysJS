#!/usr/bin/env node
/**
 * Check rendered API reference Markdown.
 *
 * Fails when a relative internal link points at a missing file, or when a type
 * signature contains a truncation ellipsis ("..." or the ellipsis character).
 *
 * Usage:
 *   node bin/check-reference.mjs --root <docs/reference directory>
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--root' && argv[i + 1]) out.root = argv[++i];
    else if (a.startsWith('--root=')) out.root = a.slice('--root='.length);
    else if (a === '--help' || a === '-h') out.help = true;
  }
  return out;
}

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, files);
    else if (extname(name) === '.md') files.push(p);
  }
  return files;
}

const linkRe = /(?<!!)\[([^\]\n]*)\]\(\s*(<[^>\n]+>|[^()\s]+)(?:\s+"[^"]*")?\s*\)/g;

function stripImportPlaceholders(text) {
  return text.replace(/import\((["'`])\.\.\.\1\)/g, 'import()');
}

function truncationHits(line) {
  const cleaned = stripImportPlaceholders(line);
  const hits = [];
  const re = /\.\.\.|\u2026/g;
  let m;
  while ((m = re.exec(cleaned))) {
    const after = cleaned.slice(m.index + m[0].length);
    const rest = /^[A-Za-z_$\[]/.test(after);
    if (rest) continue;
    const atEnd = /^\s*`?\s*$/.test(after);
    const beforeDash = /^\s*`?\s+\u2014/.test(after);
    const beforeTick = after.startsWith('`');
    if (atEnd || beforeDash || beforeTick) hits.push(line.trim());
  }
  return hits;
}

function signatureLines(text) {
  const lines = text.split(/\r?\n/);
  const out = [];
  let fence = null;
  let inSignatures = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^### TypeScript signatures\s*$/.test(line)) inSignatures = true;
    else if (/^#{1,3} /.test(line)) inSignatures = false;
    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);
    if (fenceMatch) {
      if (!fence) fence = fenceMatch[1][0];
      else if (fenceMatch[1][0] === fence) fence = null;
      continue;
    }
    if (fence && inSignatures) out.push({ line, n: i + 1 });
    if (!fence && /^- `/.test(line)) {
      const span = line.match(/^- `([^`]*)`/);
      if (span && /(?:\.\.\.|\u2026)\s*$/.test(span[1])) out.push({ line: span[1], n: i + 1 });
    }
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
if (args.help || !args.root) {
  console.log('Usage: node bin/check-reference.mjs --root <docs/reference directory>');
  process.exit(args.help ? 0 : 1);
}

const root = resolve(args.root);
if (!existsSync(root) || !statSync(root).isDirectory()) {
  console.error('Not a directory: ' + root);
  process.exit(1);
}

const files = walk(root).filter((f) => !relative(root, f).split(sep).includes('content'));
const dead = [];
const truncated = [];
let links = 0;

for (const file of files) {
  const text = readFileSync(file, 'utf8');
  const rel = relative(root, file).split(sep).join('/');
  const lines = text.split(/\r?\n/);
  let fence = false;
  for (const line of lines) {
    if (/^\s*(`{3,}|~{3,})/.test(line)) {
      fence = !fence;
      continue;
    }
    if (fence) continue;
    linkRe.lastIndex = 0;
    let m;
    while ((m = linkRe.exec(line))) {
      let href = m[2].replace(/^<|>$/g, '');
      if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith('//') || href.startsWith('#')) continue;
      const path = decodeURIComponent(href.split('#')[0].split('?')[0]);
      if (!path || !(path.endsWith('.md') || path.endsWith('.html'))) continue;
      links++;
      const target = resolve(dirname(file), path);
      if (!existsSync(target)) dead.push(rel + ': ' + href);
    }
  }
  for (const item of signatureLines(text)) {
    for (const hit of truncationHits(item.line)) {
      truncated.push(rel + ':' + item.n + ': ' + hit.slice(0, 180));
    }
  }
}

console.log('Checked ' + files.length + ' Markdown pages, ' + links + ' internal links.');
if (dead.length) {
  console.error(dead.length + ' dead internal links:');
  for (const d of dead.slice(0, 40)) console.error('  DEAD: ' + d);
}
if (truncated.length) {
  console.error(truncated.length + ' truncated type signatures:');
  for (const t of truncated.slice(0, 40)) console.error('  TRUNCATED: ' + t);
}
if (dead.length || truncated.length) process.exit(1);
console.log('CHECK PASSED: no dead internal links and no truncated type signatures.');
