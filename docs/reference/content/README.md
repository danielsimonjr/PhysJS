# Hand-Written Reference Overlays

Optional overlay files in this directory customize generated API reference pages under `docs/reference/exports/` and `site/reference/exports/`. Overlays survive each run of [`repo-tools api`](https://github.com/danielsimonjr/repo-tools).

After a change of an overlay, run `bun run docs:api` and commit the pages. The settings are in the `api` section of `repo-tools.config.json`.
The Doc Gates workflow runs `tools/api-docs/check-reference.mjs`. It finds dead links and cut signatures.

Place a JSON (or Markdown) file at:

```text
docs/reference/content/<entryId>/<SymbolName>.json
```

For `@danielsimonjr/physjs`, `<entryId>` is `physjs`.

## Supported JSON Fields

- `definition`: Concise one-sentence definition verified against source.
- `usage`: Optional custom call form shown in the usage callout.
- `details`: Array of detail bullets/paragraphs.
- `examples`: Array of `{ title?, description?, input, output?, executed? }` rendered as Mathematica-style `In[n]:=` / `Out[n]=` cells.
- `seeAlso`: Array of `{ name, entry?, member? }` entries (supporting `#member-<name>` links to class/interface members).
- `unverified`: Set `true` to retain the visible `Unverified: no doc comment` notice when source lacks JSDoc.
