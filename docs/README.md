# PhysJS documentation

- [Quick start and examples](../README.md#quick-start)
- [Engine features and comparisons](design/ENGINE_COMPARISON.md)
- [Scenario files](design/SCENARIOS.md)
- [WebAssembly integration](design/WASM.md)
- [Design guides](design/)
- [Architecture overview](architecture/OVERVIEW.md), [data flow](architecture/DATAFLOW.md) and [reports](architecture/). Git does not store the reports: `bun run docs:map` writes them, and CI regenerates and checks them with `bun run docs:check`.

## Website

The [PhysJS website](https://danielsimonjr.com/PhysJS/) includes the [API reference](https://danielsimonjr.com/PhysJS/api/).

Run these commands from the root of a Git checkout with Bun 1.4.2.

```sh
bun install --frozen-lockfile
bun run docs:site
bun run vitest run tests/site.test.ts
```

Serve the `site/` directory with a static HTTP server.
The generator reads the quick start from the [README](../README.md).
It runs `repo-tools map --api-surface` on the [functions](../functions/src/index.ts) and [core](../core/src/index.ts) entry points.
Add new source files to Git before generation so the reports include them.
The output files are `site/index.html` and `site/api/index.html`.

The [Site workflow](../.github/workflows/site.yml) runs on pushes to `main` and manual runs from `main`.
Use GitHub Actions as the Pages source.
The build job has read access.
A separate job accepts only the two generated pages.
The deploy job publishes the Pages artifact.
The final job checks both live pages against the artifact.
