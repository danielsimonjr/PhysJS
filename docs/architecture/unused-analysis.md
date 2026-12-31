<!-- repo-map:no-verification -->
<!-- GENERATED FILE -- do not edit by hand.
     Regenerate with `repo-tools map`. -->

# Unused Files and Exports Analysis

## Summary

- **Files with no in-repo importer**: 6
- **Dormant files**: 6
  - **Orphaned (reachable from nothing)**: 6
  - **Test-only (only a test reaches them)**: 0
- **Potentially unused exports**: 29
  - **Unreferenced anywhere**: 5
  - **Referenced in their own module**: 24
  - **Not classified**: 0

## Caveats

- A literal relative `import(...)` is a graph edge. A runtime call is a namespace use (`*`), so the exports of that file count as used. A type-position `import(...).Name` counts only `Name`, and `typeof import(...)` counts none. A dynamic import built from a variable or a template, and other runtime loads (e.g. `new Worker(path)`), are still invisible -- a file or export reached ONLY through one of those is reported as no-importer/unreferenced even though it may be live.
- `noImporterFiles` is NOT a deletion-candidate list. A file with zero in-repo importers is expected, not suspicious, for: a standalone script invoked directly (e.g. a smoketest run via `node script.mjs`, never `import`ed by anything), or a build/lint config file loaded by its own tool rather than by source code (e.g. `eslint.config.mjs`, read by eslint itself). Cross-check against package.json scripts / tool configs before treating any entry here as dead.
- Only NAMED exports are analysed (`FileNode.exports` carries named exports only) -- `export default` usage is not checked here.
- The split of exports into `referencedInModule` and `unreferencedAnywhere` is a TEXT-LEVEL heuristic. The analysis counts whole-identifier occurrences in the source of the defining file, minus the declaration site itself. The count is not an AST reference count. The analysis can over-count a name that also appears in a string literal or comment. When the source text cannot be read (no `RepoGraph.root_path`, or the file is missing), the export lands in `unclassifiedExports`. The analysis does not guess a bucket for it.
- `unreferencedAnywhereNotes`'s dynamic-import check (`_dynamic_import_referrers`) only sees `import(...)` calls with a LITERAL string specifier. A dynamic import built from a variable or template literal (e.g. `import(`./cmds/${name}.js`)`, a command-dispatcher pattern) is invisible to it -- 'found none' in a note means no LITERAL match was found, NOT that nothing imports the file.

## Dormant files: orphaned

Source files that no root and no test reaches. Verify each one before you delete it.

- `assembly/bench-constraints.mjs`
- `assembly/bench.mjs`
- `assembly/build.mjs`
- `assembly/integrate.ts`
- `core/bun-test-preload.ts`
- `functions/bun-test-preload.ts`

## Dormant files: test-only

Source files that only a test reaches. They ship nothing, but a test uses them.

_None._

## Files with no in-repo importer

No file of this repository imports these files. Do not use the list as a deletion list.

- `assembly/bench-constraints.mjs`
- `assembly/bench.mjs`
- `assembly/build.mjs`
- `assembly/integrate.ts`
- `core/bun-test-preload.ts`
- `functions/bun-test-preload.ts`

## Exports unreferenced anywhere

No other file imports these names, and their own module does not use them.

- `assembly/integrate.ts`: `position`, `projectPair`, `start`, `velocity`
- `functions/src/collision/query-bvh.ts`: `isPreFilteredScene`

### Notes

- `assembly/integrate.ts` `position`: Checked for a dynamic import() call with a LITERAL string specifier resolving to 'assembly/integrate.ts' across the whole repo and found none. This scan can only see import() calls with a literal string specifier -- a dynamic import built from a variable or template literal (e.g. import(`./cmds/${name}.js`)) is invisible to it, so 'found none' means no LITERAL match was found, NOT that nothing imports this. 'position' may still be consumed via such a call. Also verify against consumption this scan cannot see at all (docs examples, published API surface, a runtime-built path/`new Worker(...)`) before deleting.
- `assembly/integrate.ts` `projectPair`: Checked for a dynamic import() call with a LITERAL string specifier resolving to 'assembly/integrate.ts' across the whole repo and found none. This scan can only see import() calls with a literal string specifier -- a dynamic import built from a variable or template literal (e.g. import(`./cmds/${name}.js`)) is invisible to it, so 'found none' means no LITERAL match was found, NOT that nothing imports this. 'projectPair' may still be consumed via such a call. Also verify against consumption this scan cannot see at all (docs examples, published API surface, a runtime-built path/`new Worker(...)`) before deleting.
- `assembly/integrate.ts` `start`: Checked for a dynamic import() call with a LITERAL string specifier resolving to 'assembly/integrate.ts' across the whole repo and found none. This scan can only see import() calls with a literal string specifier -- a dynamic import built from a variable or template literal (e.g. import(`./cmds/${name}.js`)) is invisible to it, so 'found none' means no LITERAL match was found, NOT that nothing imports this. 'start' may still be consumed via such a call. Also verify against consumption this scan cannot see at all (docs examples, published API surface, a runtime-built path/`new Worker(...)`) before deleting.
- `assembly/integrate.ts` `velocity`: Checked for a dynamic import() call with a LITERAL string specifier resolving to 'assembly/integrate.ts' across the whole repo and found none. This scan can only see import() calls with a literal string specifier -- a dynamic import built from a variable or template literal (e.g. import(`./cmds/${name}.js`)) is invisible to it, so 'found none' means no LITERAL match was found, NOT that nothing imports this. 'velocity' may still be consumed via such a call. Also verify against consumption this scan cannot see at all (docs examples, published API surface, a runtime-built path/`new Worker(...)`) before deleting.
- `functions/src/collision/query-bvh.ts` `isPreFilteredScene`: Checked for a dynamic import() call with a LITERAL string specifier resolving to 'functions/src/collision/query-bvh.ts' across the whole repo and found none. This scan can only see import() calls with a literal string specifier -- a dynamic import built from a variable or template literal (e.g. import(`./cmds/${name}.js`)) is invisible to it, so 'found none' means no LITERAL match was found, NOT that nothing imports this. 'isPreFilteredScene' may still be consumed via such a call. Also verify against consumption this scan cannot see at all (docs examples, published API surface, a runtime-built path/`new Worker(...)`) before deleting.

## Exports referenced in their own module

No other file imports these names, but their own module uses them.

- `functions/src/collision/gjk.ts`: `EpaResult`, `GjkResult`
- `functions/src/collision/shape-kernels.ts`: `SHAPE_KERNELS`
- `functions/src/collision/surface-contact.ts`: `ContactSurfaceRecord`
- `functions/src/collision/triangle-edges.ts`: `TriangleBlockedEdge`, `TriangleEdgeData`, `TriangleEdgeNeighbor`
- `functions/src/continuum/hexahedron.ts`: `hexaDerivatives`
- `functions/src/continuum/quadratic-tetra.ts`: `tetraDerivatives`
- `functions/src/continuum/scalar-elements.ts`: `ScalarStation`
- `functions/src/continuum/soft-overlap.ts`: `Face`
- `functions/src/continuum/soft-surface.ts`: `SurfacePoint`
- `functions/src/continuum/soft-volume.ts`: `Volume`
- `functions/src/dynamics/integrators.ts`: `IntegratorFns`
- `functions/src/dynamics/smc.ts`: `SmcAdhesionModel`, `SmcForceModel`, `SmcPairParams`, `SmcPointEvaluation`, `shapeCurvatureRadius`
- `functions/src/joints/settings.ts`: `springSettings`
- `functions/src/multibody/cable-pulley.ts`: `Wheel`
- `functions/src/world/inertia.ts`: `ResolvedInertia`
- `functions/src/world/planar.ts`: `PlanarViewFns`
- `functions/src/world/validate.ts`: `ParamSchema`

## Exports not classified

The analysis could not read the source of these names.

_None._
