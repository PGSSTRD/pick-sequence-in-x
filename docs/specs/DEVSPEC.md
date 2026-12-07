# Pick Sequence in X - Development Specification

**Document:** DEVSPEC  
**Version:** 1.0.0  
**Status:** Baseline for implementation  
**Date:** 2026-12-07

This document is the source of truth for system behavior and implementation. It satisfies `PRD.md`. Presentation is delegated to `UISPEC.md`; verification is delegated to `TESTSPEC.md`.

# Part I - Functional Requirements

## 1. System overview

Pick Sequence in X is a client-only TypeScript and React application built with Vite. At startup it:

1. reads launch parameters;
2. loads `./lang/<cr_lang>/pick_sequence.json` using a `file://`-safe adapter;
3. validates and normalizes the complete content file;
4. creates the current trial from the first uncompleted JSON record;
5. waits for a lever pull;
6. demonstrates the configured square sequence with highlighting and tones;
7. accepts one learner square at a time;
8. records correction, completion, replay, and trial/session milestones;
9. shows a local reward image after the correct sequence;
10. advances through all JSON records, then shows completion.

There is no backend, account, online asset source, speech service, or network telemetry in the standalone build.

## 2. Normative terminology

| Term | Meaning |
| --- | --- |
| Trial | One JSON record containing a target word, a nine-square board, and a sequence. |
| Level | A source grouping identified by `level_id`; it does not create extra product UI in the MVP. |
| Square index | A one-based board location used by `target_sequence`. Indexes 1-3 are row 1, 4-6 row 2, and 7-9 row 3. |
| Active square | A board location with normalized `active_squares[index] === true`; it is interactive. |
| Inactive square | A board location disabled by the content; it remains part of the visual 3 by 3 layout. |
| Demonstration | The lever-initiated playback of `target_sequence`. |
| Learner sequence | The learner's current count of correct ordered square selections. |
| Attempt | One learner pass beginning at sequence position 0 and ending on incorrect input or success. |
| Foil | An active letter square not expected at the current sequence position. |

## 3. Authoritative content schema

### 3.1 Raw supplied format

The file is a JSON top-level array:

```ts
interface RawTrial {
  trial_id: string;
  level_id: string;
  target_word: string;
  board_squares_for_trial: {
    active_squares: string[];
    obj_ids: string[];
  };
  target_sequence: string[];
}
```

The product brief describes booleans and numbers. The canonical supplied file serializes boolean and integer values as strings. The parser shall support both for compatibility:

```ts
type RawBooleanToken = boolean | "true" | "false";
type RawIndexToken = number | `${number}`;
```

### 3.2 Normalized runtime format

```ts
type BoardLetter = string;

interface Square {
  index: number;          // one-based, 1-9
  row: number;            // zero-based, 0-2
  column: number;         // zero-based, 0-2
  active: boolean;
  letter: BoardLetter | null;
}

interface Trial {
  id: string;
  levelId: string;
  targetWord: string;
  squares: readonly Square[];
  targetSequence: readonly number[];
}

interface Content {
  language: "english";
  trials: readonly Trial[];
  sourceOrder: readonly string[];
  fingerprint: string;
}
```

No component may retain the string booleans or string positions after normalization.

### 3.3 Validation

Parsing shall collect structured diagnostics rather than throwing on the first ordinary content error. A malformed top-level JSON syntax error may be reported as one parse diagnostic.

| ID | Blocking rule |
| --- | --- |
| DEV-DATA-01 | The decoded root is a non-empty JSON array. |
| DEV-DATA-02 | Every record is an object with all required properties and no required property set to `null`. |
| DEV-DATA-03 | `trial_id` and `level_id` are non-empty exact tokens containing digits and lower-case/hyphen-safe content only; leading zeroes are retained. |
| DEV-DATA-04 | The combination `(level_id, trial_id)` is unique. |
| DEV-DATA-05 | `target_word` is a lower-case English-letter word of length 3 or 4. |
| DEV-DATA-06 | `active_squares` is an array of exactly nine values, each boolean or exact string `"true"`/`"false"`. |
| DEV-DATA-07 | `obj_ids` is an array of exactly nine strings. |
| DEV-DATA-08 | Active board positions contain exactly one lower-case English letter. |
| DEV-DATA-09 | Inactive board positions contain an empty string. |
| DEV-DATA-10 | `target_sequence` contains exactly `target_word.length` values. |
| DEV-DATA-11 | Every sequence token is an integer or integer string from 1 through 9. |
| DEV-DATA-12 | Every sequence position is active and contains a letter. |
| DEV-DATA-13 | The letters at the sequence positions, joined in order, exactly equal `target_word`. |
| DEV-DATA-14 | Paths derived from target words contain no separators, traversal, URL scheme, authority, or encoded traversal. |
| DEV-DATA-15 | At least one active foil may be present; it is not required when the authored board uses only the target squares. |
| DEV-DATA-16 | Every referenced reward image is present and decodable by the release media validator. |

The parser shall permit repeated letters and repeated board letters. It shall not invent a foil for a missing board value. Repeated positions in `target_sequence` are allowed if the resulting letters spell the target word and the source intentionally reuses a square; the UI shall then require repeated activation.

### 3.4 Canonical supplied-content contract

The baseline shall produce:

```ts
[
  { levelId: "001", id: "001", targetWord: "dip",
    targetSequence: [1, 2, 5] },
  { levelId: "001", id: "002", targetWord: "cab",
    targetSequence: [1, 8, 5] },
  { levelId: "002", id: "003", targetWord: "flag",
    targetSequence: [3, 7, 8, 5] }
]
```

The trial array is valid under the schema. The source file uses:

- string booleans in active flags;
- string integer positions in `target_sequence`;
- nine active letter squares in the `dip` trial, with five foils outside its target sequence;
- two `m` foil values in the `cab` board.

These are valid by design and are not to be flagged as errors.

## 4. Trial selection and progression

### 4.1 Trial order

Trials are processed in top-level JSON file order. The first record is the initial trial. A successful trial advances to the next record. `level_id` is retained in state and telemetry but does not cause a separate menu or level-selection screen.

No runtime randomization may change:

- active-square membership;
- board letter locations;
- `target_sequence`;
- trial order.

When the optional Random mode is active, only the next trial's active-letter positions are shuffled at runtime. The operation preserves the authored JSON and letter multiset, recomputes `target_sequence`, and persists the seed plus prepared trial keys so reloads restore the same layout.

The product brief requires randomized placement. This baseline treats that as a content-authoring constraint: the supplied JSON defines an already distributed board, and preserving its authoritative positions is necessary to preserve `target_sequence`.

### 4.2 Demonstration

Pulling the lever performs:

1. Cancel any oscillator, timer, feedback, or in-progress demonstration.
2. Reset `learnerIndex` to 0.
3. Set status to `demonstrating`.
4. For each one-based position in `targetSequence`:
   - highlight its square;
   - play the demonstration tone for `600 ms`;
   - remove the highlight;
   - wait `180 ms`.
5. Set status to `awaiting-input`.

Tones and timers shall be driven by an interruptible controller with a cancellation token. A second lever activation cancels the prior sequence and starts a new one. User input shall be ignored while the next demonstration tone is actively playing.

### 4.3 Learner input

When status is `awaiting-input`:

- an active square is the only accepted selection;
- selecting the expected square:
  - increments `learnerIndex`;
  - marks the square highlighted for `300 ms`;
  - plays the positive/touch tone;
  - emits no per-square reporting event;
  - completes the trial if all positions have been matched;
- selecting another active square:
  - plays the negative tone;
  - sets the learner sequence to 0;
  - cancels pending positive feedback;
  - emits one trial-retry event;
  - returns to `awaiting-input`;
- selecting an inactive square is impossible through a disabled native button and has no state or event effect.

The game shall not compare letter text alone. Correctness is exact square position equality, including when board letters repeat.

### 4.4 Completion

On success:

1. Set `status = "reward"`.
2. Persist the trial as completed.
3. Emit `trial_completed` once.
4. Display the reward image and animate it upward from the machine for `1200 ms`.
5. If another trial exists, advance after the animation and enter `ready`.
6. Otherwise persist session completion, emit `session_completed` once, and enter `complete`.

## 5. Modules

Each module has a goal, tasks, and a measurable exit criterion.

### 5.1 `content`

**Goal:** Convert the supplied language JSON into a validated runtime model.

**Tasks:**

- load `./lang/english/pick_sequence.json`;
- on `file:` use `XMLHttpRequest`; on HTTP development origins XHR or `fetch` may be used;
- allow only a safe lower-case language path token;
- parse, normalize, and index all trials;
- validate every rule in section 3.3;
- preflight reward images with `Promise.allSettled`;
- compute a stable content fingerprint from canonical normalized JSON;
- return either `Content` or a structured `ContentDiagnostic[]`.

**Exit criterion:** Valid, invalid, and canonical supplied fixtures have deterministic unit tests and the canonical file yields all valid trials in file order.

### 5.2 `media`

**Goal:** Provide interruptible local tones and local completion images without network dependencies.

**Tasks:**

- initialize and reuse one `AudioContext` after a user gesture;
- synthesize the 620 Hz touch/demo tone, a 180 Hz negative tone, and a short completion flourish;
- expose `playSquareTone`, `playNegativeTone`, `playCompletionTone`, and `stopAll`;
- reject no gameplay promise because an audio implementation is unavailable;
- resolve reward images to relative `./assets/images/<target_word>.<extension>` paths;
- verify image load before the first trial begins;
- support SVG, PNG, JPEG, and WebP only.

**Exit criterion:** Media tests prove cancellation, missing Web Audio tolerance, relative URLs, and all supplied target image references.

### 5.3 `game/progression`

**Goal:** Own the trial state machine independently of React.

**Tasks:**

- expose pure reducer actions for lever, demonstration-complete, square-select, retry, reward-complete, start-again, and restore;
- forbid duplicate or out-of-state input;
- compare selected square index to the current `targetSequence` value;
- preserve completed-trial count and current attempt count;
- create transition-friendly state from normalized content.

**Exit criterion:** Every transition in section 6 is covered deterministically, including repeated letter positions and repeated lever activation.

### 5.4 `game/persistence`

**Goal:** Restore completed progress safely.

Storage key:

```text
pick-sequence-in-x:v1:english
```

Stored shape:

```ts
interface SavedProgress {
  schemaVersion: 1;
  contentFingerprint: string;
  language: "english";
  completedTrialKeys: string[];
  currentTrialKey: string | null;
  completed: boolean;
  savedAt: string;
}
```

**Tasks:**

- save after a trial completes and after session completion;
- restore only a structurally valid save whose fingerprint and ordered trial-key prefix match current content;
- on restore in the current trial, reset transient demonstration and learner state;
- treat localStorage failure as non-fatal;
- persist no `cr_user_id`;
- clear progress only on Start again or after the deliberate reset action.

**Exit criterion:** Reload, corruption, incompatible content, and blocked-storage tests pass.

### 5.5 `reporting`

**Goal:** Implement the Curious Reader bridge without network I/O.

**Tasks:**

- read `cr_user_id` from the launch URL or use `""`;
- produce a fresh UUID v4 for every payload;
- serialize a single `cr_event` message below 64 KB;
- silently no-op when `ReactNativeWebView.postMessage` is absent;
- wrap every bridge call in `try/catch`;
- never await, queue, batch, retry, or make a network request.

The MVP uses collection `user_sessions_data` and this event catalog:

| `data.type` | Emitted once when | Required data |
| --- | --- | --- |
| `session_started` | Valid content has loaded and the session begins | `lang` |
| `trial_started` | A new trial becomes current | `lang`, `level_id`, `trial_id`, `target_length` |
| `sequence_replayed` | A second or later user-initiated lever demonstration completes | `lang`, `level_id`, `trial_id`, `replay_count` |
| `trial_retried` | Learner input selects an incorrect active square | `lang`, `level_id`, `trial_id`, `attempt`, `selected_position`, `expected_sequence_position` |
| `trial_completed` | Full correct sequence is accepted | `lang`, `level_id`, `trial_id`, `score: 1`, `max_score: 1`, `attempts`, `replay_count`, `duration_seconds` |
| `session_completed` | The final trial reaches complete | `lang`, `trial_count`, `duration_seconds` |

`sequence_replayed` is emitted for lever plays after the first demonstration because a new demonstration is a purposeful replay. The first lever pull is not counted as a replay. No event shall be emitted for every square selection.

Every envelope contains exactly:

```ts
interface CrEventPayload {
  payload_id: string;
  cr_user_id: string;
  sub_app_id: string;
  payload_version: 1;
  collection: "user_sessions_data";
  timestamp: string;
  data: Record<string, unknown>;
  options: Record<string, never>;
}
```

`sub_app_id` is an external deployment configuration value agreed with Curious Learning. It is build-time configuration, not a user-input field.

**Exit criterion:** Unit tests verify exact shape, unique IDs, no bridge in a browser, no duplicate milestone, and bridge exceptions isolated from gameplay.

### 5.6 `ui`

**Goal:** Render all states in `UISPEC.md` using semantic native controls.

**Tasks:**

- render loading, ready, demonstrating, awaiting, correction, reward, complete, and fatal content error;
- keep the board at exactly 3 by 3;
- implement all effects as cancellable;
- keep focus on meaningful controls after state transitions;
- support pointer, touch, and keyboard activation.

**Exit criterion:** Component and browser tests pass with all nine buttons, the lever, no source-revealing answer sequence, and no Better/Great features.

## 6. State model

```ts
type GameStatus =
  | "loading"
  | "ready"
  | "demonstrating"
  | "awaiting-input"
  | "correct-feedback"
  | "incorrect-feedback"
  | "reward"
  | "complete"
  | "content-error"
  | "runtime-error";

interface GameState {
  status: GameStatus;
  currentTrialIndex: number;
  learnerIndex: number;
  attemptNumber: number;
  replayCount: number;
  highlightedSquare: number | null;
  completedTrialKeys: string[];
  diagnostics: readonly Diagnostic[];
}
```

Allowed transitions:

```text
loading -> ready | content-error
ready -> demonstrating
demonstrating -> awaiting-input | demonstrating | ready
awaiting-input -> correct-feedback | incorrect-feedback | demonstrating | reward
correct-feedback -> awaiting-input | reward
incorrect-feedback -> awaiting-input
reward -> ready | complete
complete -> ready (only Start again)
* -> runtime-error (uncaught invariant failure)
```

`runtime-error` is visible and reloadable; internal cancellation and normal media denial do not enter this state.

## 7. Runtime and configuration

### 7.1 Launch parameters

| Parameter | Required | Behavior |
| --- | --- | --- |
| `cr_lang` | Yes in Curious Reader | Supports `english`; reject any other non-empty value |
| `cr_user_id` | Container-provided | Pass opaque value to reporting; otherwise `""` |
| `cr_book` | No | Layout A ignores it |

Every origin shall default a missing or empty `cr_lang` to `english`. An explicitly unsupported non-empty value shall fail clearly so that malformed container configuration is not silently reinterpreted.

### 7.2 Build-time configuration

```env
VITE_SUB_APP_ID=
VITE_ENGINE_SLUG=
```

The build shall fail a release packaging command if either value is absent. Unit and HTTP preview builds may use `pick-sequence-in-x-preview` only; this preview value shall never be emitted in a release ZIP.

### 7.3 Vite

- `base: "./"`;
- `index.html` at build-output root;
- source maps disabled in the standalone output;
- static imports and dynamic imports resolved relatively;
- no service-worker registration;
- no remote manifest, font, script, analytics, or asset URL;
- a dedicated `standalone` build may tree-shake development-only diagnostics.

## 8. Offline loader

Under `window.location.protocol === "file:"`, all data and binary loading shall use XHR:

```ts
function loadText(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("GET", url, true);
    xhr.onload = () =>
      xhr.status === 0 || xhr.status === 200
        ? resolve(xhr.responseText)
        : reject(new Error(`XHR ${xhr.status} for ${url}`));
    xhr.onerror = () => reject(new Error(`XHR error for ${url}`));
    xhr.send();
  });
}
```

The loader shall never call `fetch`, Cache Storage, or a service worker on `file:`. Preflight multiple assets with `Promise.allSettled` so one missing image produces diagnostics rather than an indefinite loading state.

## 9. Error handling

| Condition | User behavior | Technical behavior |
| --- | --- | --- |
| Invalid/missing JSON | Controlled content-error screen | Structured diagnostics in console and no gameplay |
| Missing reward image | Controlled content error before play | Release-blocking media diagnostic |
| Audio context blocked/failed | Visual gameplay and replay remain available | Status announces unavailable audio; reporting continues |
| Reporting throws | No gameplay impact | Catch and discard |
| localStorage denied | In-memory play continues | No retry loop or user crash |
| Invariant violation | Runtime-error screen with Reload | Console error containing state/action context |
| Unsupported language under `file:` | Configuration/content error | No fallback to English that mislabels the session |

Broad catches shall be limited to explicit browser-boundary resilience. They shall log or preserve a diagnostic; they shall not shape failure into false success.

# Part II - Non-Functional Requirements

## 10. Performance and reliability

| ID | Requirement |
| --- | --- |
| DEV-NFR-01 | First playable state shall appear within 10 seconds on a packaged `file://` launch with the network offline. |
| DEV-NFR-02 | Normal initial memory use shall remain below 80 MB. |
| DEV-NFR-03 | Audio and animation timers shall be cancellable; repeated lever pulls shall not create overlapping demonstrations. |
| DEV-NFR-04 | A single broken asset shall not leave the UI permanently loading. |
| DEV-NFR-05 | Production behavior shall require no web server. |

## 11. Accessibility and compatibility

- Target evergreen Chrome/Android WebView and current Safari/WKWebView used by Curious Reader.
- Native buttons provide keyboard activation and touch target semantics.
- `prefers-reduced-motion` removes translation/scale; highlight, tone, and textual status remain.
- Text and controls remain usable at 200% browser zoom.
- English-only copy is local source code, not fetched remotely.

## 12. Security and privacy

- Never persist or derive a user/device identifier.
- Do not interpolate raw query values into paths without allowlisting.
- Reject path traversal and URL schemes in derived asset names.
- Do not use `dangerouslySetInnerHTML`.
- Do not include credentials, tokens, CMS URLs, or user data in build artifacts or specifications.
- The engine may inspect `cr_user_id` only for the reporting envelope.

## 13. Risks and mitigations

| Risk | Mitigation |
| --- | --- |
| Board letters need to be visually and auditorily memorable | Use a clearly distinct highlight and a 620 Hz tone |
| Lever replay can overlap timers | Central cancellation token and `stopAll()` |
| Child taps rapidly | Reducer locks input during feedback/demonstration and events happen once |
| Reward images are missing | Release validation blocks package |
| Android `file://` rejects fetch | XHR-only local loader |
| Slugs are external irreversible identities | Explicit release-gate open questions and human confirmation |
| Cross-spec constants drift | Automated consistency checks in testspec and pre-scaffold audit |

# Part III - Implementation Guide

## 14. Technology stack

| Technology | Required use | Rationale |
| --- | --- | --- |
| TypeScript 5.x strict mode | All application code | Typed parser, state, reporting, and tests |
| React 19 or current maintained React | UI/state integration | User-requested stack |
| Vite 7 or maintained compatible Vite | HTTP dev and relative production build | User-requested stack and local `file://` support |
| Vitest | Unit/integration/component tests | Fast TypeScript tests |
| React Testing Library | User-observable component tests | Avoid implementation-coupled tests |
| Playwright | HTTP and `file://` E2E | Validates WebView-like loading constraints |
| Web Audio API | Tones and negative/completion audio | Local and dependency-free |

No UI framework, animation engine, analytics package, service-worker plugin, or state library is required.

## 15. Recommended directory structure

```text
.
|-- docs/
|   `-- specs/
|       |-- PRD.md
|       |-- DEVSPEC.md
|       |-- UISPEC.md
|       `-- TESTSPEC.md
|-- content/
|   |-- assets/
|   |   `-- images/
|   |       |-- dip.svg
|   |       |-- cab.svg
|   |       |-- flag.svg
|   |       `-- flag.svg
|   `-- lang/
|       `-- english/
|           `-- pick_sequence.json
|-- scripts/
|   |-- audit-offline.mjs
|   |-- package-zips.mjs
|   `-- test-zips.mjs
|-- src/
|   |-- app/
|   |   `-- App.tsx
|   |-- content/
|   |   |-- loader.ts
|   |   |-- parser.ts
|   |   `-- types.ts
|   |-- game/
|   |   |-- progression.ts
|   |   |-- persistence.ts
|   |   `-- timing.ts
|   |-- media/
|   |   |-- audio.ts
|   |   `-- reward.ts
|   |-- reporting/
|   |   `-- events.ts
|   |-- ui/
|   |   |-- Game.tsx
|   |   |-- Machine.tsx
|   |   |-- Board.tsx
|   |   |-- Lever.tsx
|   |   `-- Reward.tsx
|   |-- main.tsx
|   `-- styles.css
|-- tests/
|   |-- fixtures/
|   `-- e2e/
|-- index.html
|-- package.json
|-- tsconfig.json
|-- vite.config.ts
`-- vitest.config.ts
```

### 15.1 Artifact lifecycle

| Path | Lifecycle | Source control |
| --- | --- | --- |
| `docs/specs/` | Durable source of truth | Versioned |
| `content/`, `src/`, `scripts/`, tests | Durable project source | Versioned |
| `node_modules/` | Ephemeral/regenerated | Gitignored |
| `dist/` | Ephemeral build output | Gitignored |
| `release/` | Regenerable distribution artifacts | Gitignored unless release process requires archive |
| `.vite/`, coverage output, Playwright traces | Ephemeral diagnostics | Gitignored |
| Uploaded CMS ZIPs and manifests | External durable release history | Not committed; inventory recorded externally |

## 16. Packaging

Use Curious Reader Layout A (engine + language only).

### 16.1 Engine ZIP

Filename after engine slug approval:

```text
<engine>-core.zip
```

ZIP root, with no wrapping directory:

```text
index.html
assets/index-*.js
assets/index-*.css
assets/images/dip.<ext>
assets/images/cab.<ext>
assets/images/flag.<ext>
```

The engine ZIP shall contain no `lang/` directory, source map, or language-specific JSON.

### 16.2 Language ZIP

Filename:

```text
<engine>-lang-english.zip
```

ZIP root:

```text
lang/
  english/
    pick_sequence.json
```

No file from the language ZIP may overwrite an engine file. A true PNG square tile icon is uploaded beside the language ZIP and is not required inside it.

### 16.3 Merge and offline audit

The build and package tests shall extract engine and English ZIPs together, launch `index.html?cr_lang=english`, disable networking, and complete the supplied content. Any external request, missing local path, `.map`, or overwritten file is a release failure.

## 17. Runbook from a clean machine

```powershell
npm ci
npm run typecheck
npm run lint
npm run test
npm run build
npm run audit:offline
npm run test:e2e
npm run package
npm run test:packages
```

Expected clean-machine prerequisites:

- current Node.js LTS;
- npm;
- Chromium-compatible browser installed by the Playwright setup;
- image files that pass true-format inspection;
- configured immutable release engine slug and `sub_app_id` for packaging.

## 18. Milestones and implementation order

1. Scaffold Vite, TypeScript, React, test tooling, and offline base config.
2. Implement normalized content types, parser, diagnostics, fingerprint, and canonical fixture tests.
3. Implement progression and persistence as pure/testable modules.
4. Implement Web Audio, cancellation, and reward media resolver.
5. Implement reporting bridge and event tests.
6. Implement accessible board, lever, machine, states, and reward.
7. Add HTTP and `file://` E2E tests.
8. Add offline audit and Layout A ZIP package tests.
9. Perform human pedagogy, accessibility, privacy, architecture, and Curious Reader review.

# Part IV - Appendices

## 19. Open questions

| ID | Question | Blocks | Required owner |
| --- | --- | --- | --- |
| OQ-01 | What permanent lowercase engine slug shall be reserved? | Packaging/upload | Curious Learning + release owner |
| OQ-02 | What stable `sub_app_id` shall be used? | Production reporting | Curious Learning data team |
| OQ-03 | Are all target reward images named by the supplied JSON approved for release, and in which format? | Completion gameplay/release | Product/content owner |
| OQ-04 | Which square icon and PNG tile image shall identify the English pack? | Curious Reader delivery | Product/design owner |

None of OQ-01 through OQ-04 permits a guessed value in a release build.

## 20. Resolved decisions

| ID | Decision | Rationale | Date |
| --- | --- | --- | --- |
| RD-01 | Use TypeScript, React, and Vite | Explicit user requirement and compatible with `file://` relative builds | 2026-12-07 |
| RD-02 | Process all trials in JSON array order | Source provides trial/level IDs but no runtime selection rule; deterministic order is testable and complete | 2026-12-07 |
| RD-03 | Preserve authored board positions | `target_sequence` indexes the supplied board and must not be invalidated by a second runtime shuffle | 2026-12-07 |
| RD-04 | Interpret `target_sequence` as one-based | Supplied `dip` sequence `1,2,5` maps to `d,i,p`; zero-based interpretation would not spell the target | 2026-12-07 |
| RD-05 | Use Web Audio-generated tones | Offline, local, lightweight, and no audio files are specified by the MVP brief | 2026-12-07 |
| RD-06 | Reset to sequence position 0 after an incorrect active square; do not force a lever pull | "Started over" permits immediate retry and avoids an unnecessary action | 2026-12-07 |
| RD-07 | Persist completed trial keys, not a mid-demonstration position | Reload returns to a stable, replayable boundary | 2026-12-07 |
| RD-08 | Use Curious Reader Layout A | No language-independent shared core content is defined | 2026-12-07 |

## 21. Out of scope

See the PRD non-goals. In particular, no blank-slot word display, pre-completion target picture, multi-word list, lever removal, larger final celebration, points, or network service is part of this implementation.

## 22. Changelog and lessons log

### Changelog

| Version | Date | Summary |
| --- | --- | --- |
| 1.0.0 | 2026-12-07 | Initial reproducible MVP development baseline. |

### Lessons log

This baseline has no implementation lessons yet. Add raw observations as development proceeds. At a major transition, integrate necessary lessons into the normative sections and remove them from this log.
