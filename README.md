"# Pick Sequence in X

Offline React/TypeScript literacy game for Curious Reader.

## Specifications

The implementation source of truth is in [`docs/specs/`](docs/specs/):

- [`PRD.md`](docs/specs/PRD.md)
- [`DEVSPEC.md`](docs/specs/DEVSPEC.md)
- [`UISPEC.md`](docs/specs/UISPEC.md)
- [`TESTSPEC.md`](docs/specs/TESTSPEC.md)

## Develop

```powershell
npm.cmd ci
npm.cmd run dev
```

The MVP supports `content/lang/english/pick_sequence.json`. Start the game at an HTTP URL such as `http://localhost:5173/?cr_lang=english`, then pull the lever.

Versioned runtime assets live under `content/assets/`. Vite treats the complete `content/` tree as its public source and copies it into the build root, producing `dist/assets/` and `dist/lang/`.

## Verify

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run test
npm.cmd run build
npm.cmd run audit:offline
npm.cmd run test:e2e
npm.cmd run package
npm.cmd run test:packages
```

The package command creates preview ZIPs by default. Production release packaging requires approved external values and must be run as, for example:

```powershell
$env:PSX_ENGINE_SLUG = "<reserved-engine-slug>"
$env:VITE_SUB_APP_ID = "<approved-sub-app-id>"
$env:PSX_RELEASE = "true"
npm.cmd run build
npm.cmd run package
```

The current reward images are original SVG placeholders sufficient for local implementation verification. Source images are maintained in `content/assets/images/`; they are copied into `dist/assets/images/` on every build. Content and product owners still need to approve final `dip`, `cab`, and `flag` artwork and the permanently reserved Curious Reader identifiers."
