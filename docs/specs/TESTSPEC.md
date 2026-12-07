# Pick Sequence in X - Test Specification

**Document:** TESTSPEC  
**Version:** 1.0.0  
**Status:** Baseline for implementation  
**Date:** 2026-12-07

This document verifies `PRD.md`, `DEVSPEC.md`, and `UISPEC.md`. Tests implement and observe the specifications; they do not redefine them.

## 1. Release quality gates

No release candidate is ready until all applicable gates pass:

1. strict TypeScript and lint;
2. content and asset validation;
3. progression, persistence, media, and reporting unit tests;
4. React component and accessibility tests;
5. HTTP and local `file://` end-to-end tests;
6. zero-network offline audit;
7. engine/language ZIP integrity and extracted-package E2E;
8. Curious Reader bridge contract verification;
9. human pedagogy, accessibility, privacy, security, and architecture review;
10. Curious Learning preview, promotion, and staff publish workflow.

## 2. Required commands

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

Default tests shall not depend on the internet. Curious Reader CMS and device validation is a separately recorded acceptance phase.

## 3. Tooling

- Vitest for parser, state, media, persistence, and reporting tests;
- React Testing Library and `user-event` for component behavior;
- browser accessibility rules for DOM violations;
- Playwright for responsive, input, HTTP, and `file://` tests;
- Node.js ZIP inspection scripts;
- a true-file-format check for PNG/JPEG/WebP assets;
- fake timers and controllable Web Audio mocks for deterministic timing;
- TypeScript `strict: true`.

## 4. Traceability

| Requirement set | Test cases |
| --- | --- |
| PR-G-01 through PR-G-08 | T-E2E-001 through T-E2E-008, all release gates |
| PR-FR-01 through PR-FR-16 | T-PROG-001 through T-PROG-018, T-UI-001 through T-UI-016 |
| PR-CR-01 through PR-CR-07 | T-CONT-001 through T-CONT-021 |
| PR-INT-01 through PR-INT-08 | T-OFF-001 through T-OFF-012, T-PKG-001 through T-PKG-012 |
| PR-UX-01 through PR-UX-08 | T-A11Y-001 through T-A11Y-012, T-UI-001 through T-UI-016 |
| DEV-DATA-01 through DEV-DATA-16 | T-CONT-001 through T-CONT-021 |
| Reporting module | T-EVT-001 through T-EVT-014 |
| UI-01 through UI-11 | T-UI-001 through T-UI-022 |

## 5. Fixture strategy

### 5.1 Canonical content

The test suite shall always retain an immutable copy of the supplied three-record file under `tests/fixtures/pick_sequence.canonical.json`.

Required synthetic fixtures:

| Fixture | Purpose |
| --- | --- |
| `valid-three-letter.json` | One three-letter target with at least one foil |
| `valid-four-letter.json` | One four-letter target with at least one foil |
| `valid-repeated-letter.json` | Repeated target letter in different squares |
| `valid-repeated-position.json` | Deliberate repeated sequence index, if policy remains supported |
| `malformed-json.txt` | Syntax failure |
| `missing-property.json` | Required field omitted |
| `invalid-root.json` | Non-array root |
| `invalid-board-length.json` | Non-nine board arrays |
| `invalid-token.json` | Unsupported boolean/index token |
| `invalid-word.json` | Invalid length/case/character |
| `inactive-sequence.json` | Sequence points to inactive square |
| `sequence-length.json` | Sequence length differs from target length |
| `sequence-spelling.json` | Sequence letters do not spell target |
| `unknown-reward.json` | No reward image |
| `duplicate-trial-key.json` | Duplicate level/trial combination |
| `unsafe-language.json` | Path traversal/unsupported language |

### 5.2 Canonical board assertions

Every run against the supplied file shall assert:

```text
001/001 -> dip  -> [1,2,5]
001/002 -> cab  -> [1,8,5]
002/003 -> flag -> [3,7,8,5]
```

The `cab` board includes duplicate `m` foil letters. The `dip` board contains nine active letters, including five foils outside its target sequence.

### 5.3 Timing and randomness

The application has no runtime board randomization. Tests shall assert preservation of authored order and positions.

Use fake timers for 600 ms demonstration, 180 ms gap, 300 ms correct feedback, 450 ms incorrect feedback, and 1200 ms reward. Do not infer timing from test flakiness or real sleeps.

## 6. Content tests

### T-CONT-001 - Canonical file loads

Parse the exact supplied `content/lang/english/pick_sequence.json`.

Assert:

- eleven records in the current canonical fixture;
- no diagnostics;
- strings normalized to booleans/numbers;
- exact level, trial, word, and sequence values.

### T-CONT-002 - Root shape

Reject object, string, empty array, and `null` roots.

### T-CONT-003 - Required fields

Omit each required field in turn and assert a named diagnostic.

### T-CONT-004 - IDs

Reject blank IDs and invalid path-like tokens. Preserve leading zeroes.

### T-CONT-005 - Unique trial key

Reject duplicate `(level_id, trial_id)` while permitting repeated `trial_id` in different levels.

### T-CONT-006 - Target word range

Reject lengths 0, 1, 2, 5+, upper-case, digits, punctuation, spaces, and non-English letters. Accept three and four lower-case letters.

### T-CONT-007 - Board array length

Reject 0, 8, 10, or non-array active/letter boards. Accept exactly nine.

### T-CONT-008 - Boolean normalization

Accept `true`, `false`, `"true"`, and `"false"`. Reject `"TRUE"`, `1`, `0`, `" yes "`, and empty values.

### T-CONT-009 - Object ID normalization

Accept one lower-case English letter for active squares and an empty string for inactive. Reject blank active, two-character active, invalid inactive letter, and uppercase letter.

### T-CONT-010 - Sequence positions

Accept integers/strings 1 through 9. Reject 0, 10, decimal, `NaN`-like, blank, encoded, and partial numeric strings.

### T-CONT-011 - Sequence length

Reject sequence length unequal to target length.

### T-CONT-012 - Active positions

Reject any sequence position whose active flag is false.

### T-CONT-013 - Spelling invariant

Resolve position letters and assert exact joined string equality with target word. Reject all other orders.

### T-CONT-014 - One-based interpretation

For `dip`, assert sequence letters at one-based `[1,2,5]` are `d`, `i`, `p`; a zero-based variant must not pass.

### T-CONT-015 - Duplicate foils

The duplicate `m` entries in `cab` remain valid distinct board positions.

### T-CONT-016 - Repeated letters

A word with repeated target letters succeeds when supported by different target-position squares.

### T-CONT-017 - Repeated sequence index

If a trial intentionally repeats a valid active square, parser and progression accept it and require repeated input. Remove this test only through a documented spec revision.

### T-CONT-018 - Reward path

Resolve every target word to local `assets/images/<word>.<supported-ext>`. Reject absolute, URL-like, encoded traversal, separator, or `..` derived paths.

### T-CONT-019 - Reward inventory

Each supplied target has exactly one selected local reward source. A missing or undecodable file blocks release content.

### T-CONT-020 - Diagnostics

On a multi-error fixture, collect all independent board/content errors with stable codes and source locations.

### T-CONT-021 - Fingerprint

Equivalent canonical content produces a stable fingerprint. A sequence, word, board, active flag, or trial-order change changes it.

## 7. Progression tests

### T-PROG-001 - Nine squares

Every normalized trial produces nine squares with one-based indexes 1-9 and row/column coordinates 0-2.

### T-PROG-002 - File order

Initial trial is `dip`; progression follows the complete top-level JSON order and ends after `pan`.

### T-PROG-003 - Initial learner index

New and restored current trials begin with `learnerIndex = 0`.

### T-PROG-004 - Correct sequence

Input `[1,2,5]` for `dip` reaches reward exactly on the third accepted input.

### T-PROG-005 - Four-letter sequence

Input `[3,7,8,5]` for `flag` does not complete at three and completes at four.

### T-PROG-006 - Position equality

If duplicate foil letters are present, selecting the wrong position is incorrect even when its displayed letter matches the expected letter.

### T-PROG-007 - Incorrect resets

After one or more correct inputs, selecting an active foil resets `learnerIndex` to 0 and increments `attemptNumber`.

### T-PROG-008 - Inactive selection

Selecting an inactive square is rejected or unreachable and emits no attempt/retry event.

### T-PROG-009 - Duplicate activation

Rapid duplicate activation in the feedback-locked state is ignored and emits no second state/event change.

### T-PROG-010 - Lever starts demonstration

Lever action from ready enters demonstrating and resets learner index.

### T-PROG-011 - Lever cancels demonstration

Lever action during an active demonstration cancels the current token and restarts at target position 1 with no stale completion.

### T-PROG-012 - Lever replay from input

Lever replay during input resets progress and increments replay count only after a demonstration is initiated.

### T-PROG-013 - Demonstration order

The controller traverses the exact target sequence and never emits overlapping start completions.

### T-PROG-014 - Trial advance

Reward-complete advances only one trial and clears all transient highlight/feedback.

### T-PROG-015 - Final complete

The last `reward-complete` action enters session complete and cannot advance beyond the array.

### T-PROG-016 - Start again

Start again clears completed keys and returns to `dip`; no other action clears completion.

### T-PROG-017 - Runtime randomization guardrails

Without Random mode, no action mutates square positions, sequence, active flags, or file order.

### T-PROG-018 - Repeated target position

An intentional repeated sequence position requires the same square at both steps and counts correctly.

### T-PROG-019 - Next-trial randomization

Enabling Random leaves the current board unchanged, shuffles only the upcoming active-letter multiset, preserves the target word, and recomputes a sequence that spells it. Persisted random state restores the same prepared layout.

## 8. Persistence tests

### T-PERSIST-001 - Current trial restore

After `dip` completes and `cab` becomes current, reload restores `cab` ready state.

### T-PERSIST-002 - Completion restore

After final completion, reload displays completion and not `dip`.

### T-PERSIST-003 - Fingerprint mismatch

Changed content discards the incompatible save safely and starts from the first trial.

### T-PERSIST-004 - Corruption

Invalid JSON, schema, key prefix, or ordered key set is discarded without crash.

### T-PERSIST-005 - Storage denial

Throw from `getItem`, `setItem`, and `removeItem` independently; gameplay remains functional in memory.

### T-PERSIST-006 - Privacy

No saved object/key contains `cr_user_id`.

### T-PERSIST-007 - Transient state

Restored game does not claim a half-demonstrated or half-entered sequence; it returns to ready.

## 9. Media tests

### T-MEDIA-001 - Tone frequencies

Demonstration/correct touch uses the specified positive tone and incorrect input uses the distinct negative tone.

### T-MEDIA-002 - Cancellation

Starting a second demonstration or unmounting stops all existing oscillators/timers.

### T-MEDIA-003 - Unsupported Web Audio

Removing `AudioContext` produces a visible audio-unavailable status but allows visual completion.

### T-MEDIA-004 - Blocked resume

If `AudioContext.resume()` rejects, do not leave an unhandled promise or stop gameplay.

### T-MEDIA-005 - Relative reward URL

Returned image paths are relative and remain inside engine assets.

### T-MEDIA-006 - True formats

Every image's real encoded format matches its extension.

## 10. Reporting tests

### T-EVT-001 - Exact envelope

Bridge argument parses into `{ type: "cr_event", payload }` and the payload has exactly the documented keys.

### T-EVT-002 - UUID

Two event calls have valid, distinct UUID v4 payload IDs.

### T-EVT-003 - User ID

`cr_user_id` comes from launch query. Missing query produces empty string and never a generated/persisted ID.

### T-EVT-004 - Timestamp

Timestamp is ISO-8601 UTC from event-emission time.

### T-EVT-005 - Collection

Only `user_sessions_data` is emitted by the MVP.

### T-EVT-006 - Catalog

Every documented event uses the required fields and stable snake_case type.

### T-EVT-007 - Score pairing

Every `score` occurs with `max_score`.

### T-EVT-008 - Duration unit

Durations use whole non-negative `duration_seconds` consistently.

### T-EVT-009 - No per-square event

Correct or incorrect square selections cause no generic per-tap event; one `trial_retried` is emitted only for an incorrect attempt.

### T-EVT-010 - Once semantics

Session start, each trial start, each completion, and final session completion emit once.

### T-EVT-011 - Replay count

The initial demonstration is not a replay. Each later completed lever demonstration increments and reports `replay_count` deterministically.

### T-EVT-012 - Browser no-op

When the bridge is absent, gameplay completes with zero `postMessage` attempts and zero bridge errors.

### T-EVT-013 - Exception isolation

A throwing `postMessage` does not change state and produces no unhandled rejection.

### T-EVT-014 - Envelope size

Normal event messages are less than 64 KB; a generated oversize test refuses to send and records a local diagnostic.

## 11. Component and UI tests

### T-UI-001 - Loading

Loading copy appears before controls and transitions to ready only after content/media validation.

### T-UI-002 - Nine controls

Ready state has exactly nine board buttons and exactly one lever button.

### T-UI-003 - Canonical board

The `dip` board renders row-major `d,i,f,l,p,g,h,b,n`; all nine squares are active and only positions 1, 2, and 5 are part of the target sequence.

### T-UI-004 - No pre-answer

Target word, reward `<img>`, blank slots, and word list are absent before trial success.

### T-UI-005 - Lever state

Lever is visible/enabled in ready and awaiting input; it restarts a demonstration.

### T-UI-006 - Demonstration sequence

Fake timers observe highlighting `[1,2,5]` with exactly one highlighted square at a time.

### T-UI-007 - Demonstration cancellation

Second lever click cancels prior timer; only the second run completes.

### T-UI-008 - Correct feedback

Expected position receives text/icon feedback and is locked for 300 ms.

### T-UI-009 - Incorrect feedback

Foil receives incorrect shape/text for 450 ms, progress resets, and the target square is not highlighted.

### T-UI-010 - Complete first trial

Following 1,2,5 for `dip` shows the `dip` reward, then `cab` ready state.

### T-UI-011 - Complete four-letter trial

Following 3,7,8,5 for `flag` reaches reward and then completion.

### T-UI-012 - Reward semantics

Reward image has a meaningful alt text and no asset filename.

### T-UI-013 - Completion

Final screen has exactly one Start again action and no lever.

### T-UI-014 - Reload completion

Reload fixture with completed save renders completion.

### T-UI-015 - Content error

Invalid content renders error, zero board controls, and no playable fallback.

### T-UI-016 - Runtime error

Injected reducer invariant error renders a Reload action and no false success.

### T-UI-017 - Audio blocked

Rejected playback keeps highlights/input usable and displays audio-unavailable status.

### T-UI-018 - Focus transitions

Focus moves according to the UISPEC transition table.

### T-UI-019 - Native keyboard

Enter and Space activate a focused lever/square exactly once.

### T-UI-020 - Reduced motion

Under reduced motion the reward does not translate or scale, but appears and is announced.

### T-UI-021 - Responsive overflow

At 320 px wide, 768 px wide, and short landscape, no horizontal overflow occurs and all controls remain visible/operable.

### T-UI-022 - No excluded features

The DOM/source build contains no word list, blank spelling slots, pre-completion target image, points, stars, badges, leaderboard, or Better/Great flow.

## 12. Accessibility tests

### T-A11Y-001

Automated rules report no serious or critical violations in loading, ready, demonstration, input, correct, incorrect, reward, completion, and error states.

### T-A11Y-002

Every button has an accessible name.

### T-A11Y-003

The board's nine buttons are arranged in a 3 by 3 semantic presentation without false table claims.

### T-A11Y-004

Inactive squares are announced as inactive and disabled.

### T-A11Y-005

Every button has a visible focus outline.

### T-A11Y-006

Keyboard-only interaction completes one three-letter and one four-letter trial.

### T-A11Y-007

Live status announces correct, incorrect, transition, and completion messages without announcing the next expected answer.

### T-A11Y-008

Target-word text is absent from accessibility exposure before completion.

### T-A11Y-009

Minimum board and lever targets are at least 44 and 56 CSS pixels respectively.

### T-A11Y-010

Correct and incorrect feedback remain distinguishable in forced grayscale.

### T-A11Y-011

At 200% zoom, controls do not overlap or clip.

### T-A11Y-012

Fatal error uses an alert role and is not exposed as routine status.

## 13. End-to-end offline tests

### T-E2E-001 - HTTP smoke

Run `vite preview`, load with `cr_lang=english`, pull the lever, complete every JSON record, and assert completion.

### T-E2E-002 - Wrong then right

On `cab`, select a foil after one correct square, observe reset, then complete `[1,8,5]`.

### T-E2E-003 - Replay

Activate lever twice rapidly; observe only one complete final demonstration and report a replay.

### T-E2E-004 - Persistence

Complete `dip`, reload on `cab`, and continue; complete the final JSON trial, reload, and see completion.

### T-E2E-005 - Network offline

Block all network after build; packaged content loads from local files and the entire game completes.

### T-E2E-006 - `file://` startup

Open the extracted `index.html` from `file://` without query parameters; it behaves as `cr_lang=english` and reaches playable state in less than 10 seconds.

### T-E2E-007 - No external requests

Browser request log contains zero `http:`, `https:`, WebSocket, or external worker requests.

### T-E2E-008 - No console errors

No uncaught exception, unhandled rejection, failed game asset request, or bridge error occurs.

## 14. Offline build audit

### T-OFF-001 - Relative public path

Built JS/CSS references are `./` or relative filenames, never `/assets/...` or an origin.

### T-OFF-002 - Absolute HTML paths

No critical `src` or `href` value starts with `/`.

### T-OFF-003 - CSS URLs

No critical `url(/...)` reference exists.

### T-OFF-004 - JSON URLs

The language JSON contains no URL and all resolver-derived media paths are local.

### T-OFF-005 - Source maps

No `.map` file exists in the shipped output.

### T-OFF-006 - Service worker

No registration call, Workbox runtime, or service-worker dependency exists.

### T-OFF-007 - Network modules

No remote analytics, feature flags, Sentry, CDN script, manifest dependency, dynamic network config, or WebSocket appears in standalone code.

### T-OFF-008 - Loader protocol

The `file:` path uses XMLHttpRequest rather than `fetch` or Cache Storage for JSON.

### T-OFF-009 - Failed preload

One missing file produces a bounded error state, not indefinite loading.

### T-OFF-010 - Progress

localStorage survives a page reload from the same `file://` output.

### T-OFF-011 - Plain browser bridge

No bridge is attempted in a normal browser.

### T-OFF-012 - Image formats

All declared extensions match encoded image formats.

## 15. Packaging tests

Use placeholder `<engine>` replaced only by the configured approved slug.

### T-PKG-001 - Engine filename

Engine archive is exactly `<engine>-core.zip`.

### T-PKG-002 - Language filename

English archive is exactly `<engine>-lang-english.zip`.

### T-PKG-003 - Entry point

`index.html` exists at engine ZIP root; there is no wrapping directory.

### T-PKG-004 - Disjoint tiers

Engine ZIP contains no `lang/`; language ZIP contains only `lang/english/...`.

### T-PKG-005 - No overwrite

Extracting engine then language produces no duplicate paths.

### T-PKG-006 - Required engine assets

Engine contains bundled JS, CSS, and every reward image referenced by the English pack.

### T-PKG-007 - Required language data

English ZIP contains the canonical validated `pick_sequence.json`.

### T-PKG-008 - Icon

The separately uploaded tile icon is a true PNG, square, and at least 192 by 192 pixels; 512 by 512 is preferred.

### T-PKG-009 - Zip extraction

ZIP archive has no absolute, drive-letter, or `..` entry paths.

### T-PKG-010 - Merged offline play

Extracted tiers complete all supplied trials from `file://` with network offline.

### T-PKG-011 - No source maps

Neither ZIP contains `.map` output.

### T-PKG-012 - Immutable names

Package and scripts fail when engine slug or release `sub_app_id` is absent, placeholder, or changed from the reserved release value.

## 16. Manual review protocol

### Pedagogy

- A reviewer confirms that letter order is discernible from sequential highlighting.
- A child can understand lever replay without reading a long instruction.
- Negative feedback does not reveal the target answer or shame the learner.
- Three- and four-letter examples remain fair.

### Accessibility

- Keyboard, screen reader, touch, reduced motion, and grayscale review complete the same flow.
- Status announcements do not expose the hidden next position.

### Privacy and security

- No network analytics or direct identifiers are stored.
- Bridge messages contain only documented opaque/container fields.
- CMS token and endpoint credentials are absent from repo, ZIP, logs, and specs.

### Architecture

- Specs and code agree on constants and transitions.
- `DEVSPEC.md` drives code order.
- `UISPEC.md` owns visual/state presentation.
- `TESTSPEC.md` covers every normative requirement.

### Curious Reader

Curious Learning verifies:

- in-container `file://` playback;
- offline event storage/sync;
- manifest and ZIP extraction;
- one-time payload-ID storage;
- preview, promotion, and final staff Publish.

## 17. Pre-scaffold consistency audit

Before implementation starts, compare all four documents and assert:

- board size is 3 by 3 / 9 everywhere;
- sequence lengths are 3 or 4;
- supplied sequences are `[1,2,5]`, `[1,8,5]`, and `[3,7,8,5]`;
- every target word is a 3- or 4-letter lower-case token and has a matching local SVG;
- demonstration timing is 600 ms with a 180 ms gap;
- correct/incorrect feedback is 300/450 ms;
- reward timing is 1200 ms;
- trial order is file order;
- positions are one-based in `target_sequence`;
- array positions are zero-based internally;
- Better and Great features are absent;
- every DEVSPEC module has a corresponding test section;
- every UI state has component/E2E coverage;
- all referenced directories/files are represented in the planned tree or marked external.

## 18. Definition of done

The implementation is done only when:

- all automated mandatory tests pass without ignored failures;
- the merged ZIP runs fully offline;
- no external network request occurs;
- the canonical trial set completes by touch and keyboard;
- reward and negative feedback function;
- the three JSON records are the single behavior source;
- reporting is bridge-only and bounded;
- specs are updated to describe the implemented reality;
- a human engineer records approval and resolves external deployment identifiers.

## 19. Changelog

| Version | Date | Summary |
| --- | --- | --- |
| 1.0.0 | 2026-12-07 | Initial traceable test plan for the MVP-only Pick Sequence in X product. |
