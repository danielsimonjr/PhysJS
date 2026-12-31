<!-- repo-map:no-verification -->
<!-- GENERATED FILE -- do not edit by hand.
     Regenerate with `repo-tools map`. -->

# Duplicate Symbols

A name is listed here when two or more distinct files across the monorepo define it. A file that only re-exports the name does not count. Each name carries one tag (see `DupEntryTag`), so the actionable subset is clear:

- `TRUE_DUPLICATE`: a real merge target.
- `DISPATCH_VARIANT`: two or more `mathTyped(...)` registrations of the same public name. The registrations are distinct dispatch surfaces, not copy-paste bodies.
- `ALIAS_DELEGATION`: a `const X = importedY` forward. The entry is excluded once fewer than two real bodies remain.
- `ALLOWLISTED`: the name matches `duplicate-allowlist.json`. Examples are hot-path `is*` guards, mirrors in another language and per-package `VERSION` strings.

> **Note:** This report groups names by OWN definition, not by call graph, then classifies each flagged name (see DupEntryTag): TRUE_DUPLICATE (the actionable merge targets), DISPATCH_VARIANT (>=2 mathTyped(...) registrations of the same public name — distinct dispatch surfaces, not copy-paste bodies), ALIAS_DELEGATION (a const-alias forward to an imported symbol, not an independent body — excluded once fewer than 2 real bodies remain), and ALLOWLISTED (matches duplicate-allowlist.json: for example hot-path is* guards, mirrors in another language, per-package VERSION strings). NOT detected: same-file typed-dispatch overload polymorphism for different argument shapes within one registration — a human still triages TRUE_DUPLICATE entries using the defining files + public flags before merging anything.

## Summary — runtime (function/constant/class)

| Category | Count |
| --- | --: |
| **TRUE_DUPLICATE** (actionable) | 20 |
| DISPATCH_VARIANT | 0 |
| ALIAS_DELEGATION | 0 |
| ALLOWLISTED | 0 |
| _Total flagged names_ | 20 |

## Summary — types (interface/type/enum)

| Category | Count |
| --- | --: |
| **TRUE_DUPLICATE** (actionable) | 4 |
| DISPATCH_VARIANT | 0 |
| ALIAS_DELEGATION | 0 |
| ALLOWLISTED | 0 |
| _Total flagged names_ | 4 |

## Runtime duplicates

### TRUE_DUPLICATE — actionable merge targets

| Name | Category | Defining files (package, public?, sub-tag) | Canonical hint |
| --- | --- | --- | --- |
| `PACKAGE_NAME` | constant | `core/src/index.ts` (@danielsimonjr/physjs-core, public, PLAIN)<br>`functions/src/index.ts` (@danielsimonjr/physjs, public, PLAIN) | **AMBIGUOUS** |
| `VERSION` | constant | `core/src/index.ts` (@danielsimonjr/physjs-core, public, PLAIN)<br>`functions/src/index.ts` (@danielsimonjr/physjs, public, PLAIN) | **AMBIGUOUS** |
| `applyImpulse` | function | `functions/src/dynamics/actions.ts` (@danielsimonjr/physjs, public, PLAIN)<br>`functions/src/dynamics/solver.ts` (@danielsimonjr/physjs, internal, PLAIN) | `functions/src/dynamics/actions.ts` |
| `blend` | constant+function | `functions/src/continuum/ancf-beam-kinematics.ts` (@danielsimonjr/physjs, internal, PLAIN)<br>`functions/src/continuum/ancf-shape.ts` (@danielsimonjr/physjs, internal, PLAIN) | `internal-only` |
| `boundary` | function | `functions/src/collision/decompose-planar.ts` (@danielsimonjr/physjs, internal, PLAIN)<br>`functions/src/continuum/ancf-brick-shape.ts` (@danielsimonjr/physjs, internal, PLAIN) | `internal-only` |
| `checkedMask` | function | `functions/src/collision/interaction.ts` (@danielsimonjr/physjs, internal, PLAIN)<br>`functions/src/joints/axes.ts` (@danielsimonjr/physjs, internal, PLAIN) | `internal-only` |
| `coefficients` | constant+function | `functions/src/box-material.ts` (@danielsimonjr/physjs, internal, PLAIN)<br>`functions/src/wmm2025.ts` (@danielsimonjr/physjs, internal, PLAIN) | `internal-only` |
| `corners` | constant | `functions/src/continuum/shell.ts` (@danielsimonjr/physjs, internal, PLAIN)<br>`functions/src/vehicle-halfshaft.ts` (@danielsimonjr/physjs, internal, PLAIN) | `internal-only` |
| `cross` | constant | `functions/src/collision/vector.ts` (@danielsimonjr/physjs, internal, PLAIN)<br>`functions/src/continuum/ancf-beam-kinematics.ts` (@danielsimonjr/physjs, internal, PLAIN) | `internal-only` |
| `frame` | function | `functions/src/navigation.ts` (@danielsimonjr/physjs, internal, PLAIN)<br>`functions/src/ros2/encoding.ts` (@danielsimonjr/physjs, internal, PLAIN) | `internal-only` |
| `interpolation` | function | `functions/src/continuum/ancf-beam-kinematics.ts` (@danielsimonjr/physjs, internal, PLAIN)<br>`functions/src/continuum/ancf-shell-element.ts` (@danielsimonjr/physjs, internal, PLAIN) | `internal-only` |
| `isPlanar` | constant+function | `functions/src/dynamics/box-settings.ts` (@danielsimonjr/physjs, internal, PLAIN)<br>`functions/src/world/planar.ts` (@danielsimonjr/physjs, internal, PLAIN) | `internal-only` |
| `readValue` | function | `functions/src/fmi/instance.ts` (@danielsimonjr/physjs, internal, PLAIN)<br>`functions/src/world/validate.ts` (@danielsimonjr/physjs, internal, PLAIN) | `internal-only` |
| `sample` | function | `functions/src/collision/rigid-sweep.ts` (@danielsimonjr/physjs, internal, PLAIN)<br>`functions/src/continuum/fluid.ts` (@danielsimonjr/physjs, internal, PLAIN) | `internal-only` |
| `shape` | function | `functions/src/continuum/ancf-shape.ts` (@danielsimonjr/physjs, internal, PLAIN)<br>`functions/src/continuum/shell.ts` (@danielsimonjr/physjs, internal, PLAIN) | `internal-only` |
| `unit` | constant+function | `functions/src/collision/vector.ts` (@danielsimonjr/physjs, internal, PLAIN)<br>`functions/src/continuum/ancf-beam-kinematics.ts` (@danielsimonjr/physjs, internal, PLAIN) | `internal-only` |
| `validateSpatial` | function | `functions/src/continuum/spatial-system.ts` (@danielsimonjr/physjs, internal, PLAIN)<br>`functions/src/dynamics/box-settings.ts` (@danielsimonjr/physjs, internal, PLAIN) | `internal-only` |
| `vector` | constant+function | `functions/src/continuum/common.ts` (@danielsimonjr/physjs, internal, PLAIN)<br>`functions/src/ros2/encoding.ts` (@danielsimonjr/physjs, internal, PLAIN) | `internal-only` |
| `wakeTouching` | function | `functions/src/box-safety.ts` (@danielsimonjr/physjs, internal, PLAIN)<br>`functions/src/world/wake.ts` (@danielsimonjr/physjs, public, PLAIN) | `functions/src/world/wake.ts` |
| `weighted` | function | `functions/src/continuum/shell-reference.ts` (@danielsimonjr/physjs, internal, PLAIN)<br>`functions/src/continuum/spline-geometry.ts` (@danielsimonjr/physjs, internal, PLAIN) | `internal-only` |

### DISPATCH_VARIANT — distinct public typed-dispatch surfaces

_None._

### ALIAS_DELEGATION — const-alias forwards (not independent bodies)

_None._

### ALLOWLISTED — accepted layering (see duplicate-allowlist.json)

_None._

## Type duplicates (lower priority)

### TRUE_DUPLICATE

| Name | Category | Defining files (package, public?, sub-tag) | Canonical hint |
| --- | --- | --- | --- |
| `Face` | interface | `functions/src/box-patch.ts` (@danielsimonjr/physjs, internal, PLAIN)<br>`functions/src/continuum/soft-overlap.ts` (@danielsimonjr/physjs, internal, PLAIN) | `internal-only` |
| `Shell` | interface | `functions/src/continuum/shell.ts` (@danielsimonjr/physjs, public, PLAIN)<br>`functions/src/continuum/soft-overlap.ts` (@danielsimonjr/physjs, internal, PLAIN) | `functions/src/continuum/shell.ts` |
| `Station` | interface | `functions/src/continuum/ancf-beam-element.ts` (@danielsimonjr/physjs, internal, PLAIN)<br>`functions/src/continuum/beam-fpm-stations.ts` (@danielsimonjr/physjs, internal, PLAIN) | `internal-only` |
| `SurfaceOptions` | type | `functions/src/collision/terrain.ts` (@danielsimonjr/physjs, public, PLAIN)<br>`functions/src/continuum/soft-surface.ts` (@danielsimonjr/physjs, internal, PLAIN) | `functions/src/collision/terrain.ts` |

### DISPATCH_VARIANT

_None._

### ALIAS_DELEGATION

_None._

### ALLOWLISTED

_None._
