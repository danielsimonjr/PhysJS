# Contributing to PhysJS

PhysJS is a TypeScript physics engine built on MathTS. The design and milestones are in `docs/design/PHYSICS_ENGINE_PLAN.md`. The Lean proofs that used to live here are maintained in [Universal-Physics-Tensor `lean/`](https://github.com/danielsimonjr/Universal-Physics-Tensor/tree/master/lean); contribute proofs there.

## Setup

- [Bun](https://bun.sh) 1.4.2 (the `packageManager` pin)

```sh
bun install
bun run build
bun run test
```

`bun run test` runs `bun test` in each package through turbo, checks the built public types with NodeNext and bundler resolution, then runs the root vitest suites in `tests/`. The physics package runs non-worker test files across three Bun processes with shared module registries, then runs the worker-spawning test files serially in a separate process. Its default limit is 30 seconds per test. Individual long simulations specify their own limits. Compact test output keeps failure details visible in CI logs. To investigate order-dependent failures, run `bun test --timeout=30000` in `functions/` after building. Run `bun run test:types` after a build to check the declaration bundles independently.

## Rules

- Units, physical constants and all mathematics come from MathTS. Do not add local copies; file a MathTS issue (label `physjs`) instead.
- Shapes, joints, integrators and material rules are data in `core/src/catalog/`, run by one engine. No per-feature files or growing hand-written lists.
- 0.x has two packages: `core` (`@danielsimonjr/physjs-core`) and `functions` (`@danielsimonjr/physjs`).
- Releases go through changesets and CI. Nobody publishes by hand.
