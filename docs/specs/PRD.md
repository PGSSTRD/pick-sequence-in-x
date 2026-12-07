# Pick Sequence in X - Product Requirements Document

**Document:** PRD  
**Version:** 1.0.0  
**Status:** Baseline for implementation  
**Date:** 2026-12-07

## 1. Purpose

Pick Sequence in X is an offline children's literacy game in which a learner watches a letter sequence play across a 3 by 3 machine, then repeats that sequence by selecting the corresponding squares. The completed sequence spells a three- or four-letter English word and triggers a picture reward.

This PRD defines the MVP's product goals, scope, users, success criteria, and exclusions. Behavior belongs in `DEVSPEC.md`; presentation belongs in `UISPEC.md`; verification belongs in `TESTSPEC.md`.

## 2. Product objective

The game shall help a child:

- attend to an ordered sequence;
- associate letters with their positions in a word;
- reproduce a three- or four-letter word in order;
- receive immediate, understandable correction without a teacher interpreting the interface.

The game is a short interactive practice activity, not a typing game, a reading lesson, or a points-based rewards platform.

## 3. Users and delivery context

### 3.1 Primary user

The learner is a child using Curious Reader on an Android or iOS device. Connectivity may be absent, and the child may not be able to interpret lengthy written instructions.

### 3.2 Content producer

The content producer authors and validates the English trial file and the word-reward images. The producer needs deterministic diagnostics and must not need to change React code to add or revise a trial.

### 3.3 Release operator

The release operator builds the Vite application, verifies it from a local `file://` URL, packages the engine and English language pack, and uploads them to Curious Reader.

## 4. Authoritative product sources

This baseline is based on:

1. The **MVP Implementation** section of the Pick Sequence in X specification brief.
2. The Curious Reader third-party game developer specification.
3. The supplied `content/lang/english/pick_sequence.json`.
4. The spec-driven development practices of the linked SDAD article: specification first, one source of truth, built-in testability, traceable iteration, and mandatory human review.

Source links:

- [Pick Sequence in X specification brief](https://docs.google.com/document/d/1u-gdNv-zdmlcz3Q_6efe6_m3z_kIzvjH6RzU5qiVLAk/edit?tab=t.0)
- [Curious Reader third-party game developer specification](https://docs.google.com/document/d/1GHSxckarR4x6ERPmKJlM3IL34-3LuplQ/edit#heading=h.xbi1mcqif22u)
- [Spec-Driven AI Development: Engineering Discipline for the AI Coding Era](https://medium.com/@guruduth.banavar/spec-driven-ai-development-engineering-discipline-for-the-ai-coding-era-22a678067b1c)

The Better Implementation and Great Implementation sections of the game brief are out of scope.

If these documents differ:

1. The explicit MVP requirements control product scope.
2. `content/lang/english/pick_sequence.json` controls the supplied board data.
3. The Curious Reader specification controls offline delivery, packaging, and reporting.
4. `DEVSPEC.md`, `UISPEC.md`, and `TESTSPEC.md` control their respective implementation concerns.

## 5. Product goals

| ID | Goal |
| --- | --- |
| PR-G-01 | Reproduce the MVP interaction from the product brief without requiring an existing Unlock the Food codebase. |
| PR-G-02 | Run completely offline from the Curious Reader `file://` WebView. |
| PR-G-03 | Drive target words, board letters, active squares, and ordered selections from the supplied English JSON file. |
| PR-G-04 | Support both three-letter and four-letter target words. |
| PR-G-05 | Make the guided sequence replayable and the learner's progress through that sequence explicit. |
| PR-G-06 | Provide correction and completion feedback through local visual and audio output. |
| PR-G-07 | Package reproducibly as a two-tier Curious Reader game: engine ZIP plus English language ZIP. |
| PR-G-08 | Provide enough traceable specifications and tests for a new team to build and release the product from an empty project. |

## 6. MVP scope

### 6.1 Core interaction

| ID | Requirement |
| --- | --- |
| PR-FR-01 | The game shall display a machine-like play area with exactly nine square interaction points arranged in a 3 by 3 grid. |
| PR-FR-02 | The machine shall display a visible lever control that starts or replays the current guided sequence. |
| PR-FR-03 | A trial shall load a target word of exactly three or four English letters. |
| PR-FR-04 | The game shall populate the nine board positions from the trial's `obj_ids` array and shall enable only positions whose corresponding `active_squares` value is `true`. |
| PR-FR-05 | Tapping the lever shall play the square order in `target_sequence`; the target square is highlighted while its tone plays, then unhighlighted before the next square begins. |
| PR-FR-06 | After a demonstration completes, the learner shall select the same ordered squares one at a time; the learner may replay the demonstration before or during input. |
| PR-FR-07 | Correct input shall cause the selected square to highlight and play a tone. |
| PR-FR-08 | The game shall remember the current input position so that the learner continues with the next expected square. |
| PR-FR-09 | Selecting an incorrect active square shall play negative audio, cancel the current learner sequence, reset progress to the first position, and allow another attempt. |
| PR-FR-10 | The learner shall be able to pull the lever again at any time while a trial is available, canceling the current demonstration and restarting it from the first square. |
| PR-FR-11 | Completing the full correct sequence shall show the target-word picture flying out of the top of the machine. |
| PR-FR-12 | The nine-position board and lever shall remain the primary controls; there shall be no alternate word-entry mechanism. |

### 6.2 Trial progression

The supplied JSON contains eleven records:

| Level | Trial | Word | Length | Target square sequence |
| --- | --- | --- | --- | --- |
| `001` | `001` | `dip` | 3 | `1, 2, 5` |
| `001` | `002` | `cab` | 3 | `1, 8, 5` |
| `002` | `003` | `flag` | 4 | `3, 7, 8, 5` |
| `003` | `004` | `bat` | 3 | `2, 6, 9` |
| `004` | `005` | `can` | 3 | `4, 1, 7` |
| `005` | `006` | `cap` | 3 | `8, 3, 5` |
| `006` | `007` | `cat` | 3 | `2, 9, 4` |
| `007` | `008` | `man` | 3 | `6, 1, 8` |
| `008` | `009` | `map` | 3 | `3, 7, 2` |
| `009` | `010` | `mat` | 3 | `9, 4, 1` |
| `010` | `011` | `pan` | 3 | `5, 2, 9` |

For this MVP:

| ID | Requirement |
| --- | --- |
| PR-FR-13 | Trials shall be presented in JSON file order. |
| PR-FR-14 | A successfully completed trial shall advance to the next record after the reward animation. |
| PR-FR-15 | Completion of the final JSON record shall display a session-complete state and emit completion telemetry. |
| PR-FR-16 | A deliberate start-again action shall reset all trial progress; reload alone shall not silently begin again. |

### 6.3 Content-driven behavior

| ID | Requirement |
| --- | --- |
| PR-CR-01 | English is the only MVP language. |
| PR-CR-02 | The engine shall not hardcode target words, positions, foils, or sequence indices into UI components. |
| PR-CR-03 | The supplied JSON's array order, board arrays, active flags, target word, and target sequence shall be parsed and validated before play. |
| PR-CR-04 | Board positions are one-based in `target_sequence`; board arrays are zero-based in their natural array order. |
| PR-CR-05 | The runtime shall preserve the JSON's board positions. Randomized target placement is an authoring/content-generation property because changing positions at runtime would make the authoritative `target_sequence` inconsistent. |
| PR-CR-06 | Invalid content shall produce a controlled, explicit content-error state and shall not start gameplay with repaired or guessed values. |
| PR-CR-07 | Every target word shall have a local reward image at `assets/images/<target_word>.<supported extension>`, packaged in the engine tier. |

## 7. Curious Reader integration

| ID | Requirement |
| --- | --- |
| PR-INT-01 | The production entry point shall work from `file://.../index.html`. |
| PR-INT-02 | Playable state shall require zero network requests. |
| PR-INT-03 | Assets and URLs shall be relative to the extracted game directory. |
| PR-INT-04 | `cr_lang` and `cr_user_id` shall be read from `window.location.search`. The MVP supports `cr_lang=english`. |
| PR-INT-05 | Reporting shall use only the `ReactNativeWebView.postMessage` Curious Reader bridge. |
| PR-INT-06 | The app shall use no remote analytics, error reporting, feature flags, service worker, remote fonts, CDN, or online speech service. |
| PR-INT-07 | The release shall use Layout A: one `<engine>-core.zip` engine pack and one `<engine>-lang-english.zip` language pack. |
| PR-INT-08 | Engine and language slugs, once approved and reserved with Curious Learning, shall be treated as immutable. |

## 8. Usability and accessibility

| ID | Requirement |
| --- | --- |
| PR-UX-01 | Controls shall be operable by touch, pointer, Enter, Space, and assistive technology activation. |
| PR-UX-02 | All nine grid positions shall have non-overlapping touch targets of at least 44 by 44 CSS pixels. |
| PR-UX-03 | Active, inactive, highlighted, correct, incorrect, focus, and disabled states shall not rely on color alone. |
| PR-UX-04 | A written status shall explain loading, start/replay, incorrect input, success, and completion without displaying the answer sequence in advance. |
| PR-UX-05 | Letter tiles shall have useful accessible names that identify the letter and board position without announcing the target sequence. |
| PR-UX-06 | Motion shall respect `prefers-reduced-motion`, while equivalent tone and text feedback remain available. |
| PR-UX-07 | A visible audio replay control is required because the lever is the sequence replay control. |
| PR-UX-08 | The game shall remain usable after Web Audio playback is blocked; it shall expose an audio-unavailable status without crashing. |

## 9. Non-goals

The MVP excludes all Better and Great Implementation features:

- removing the lever;
- showing a picture before the word is completed;
- showing blank letter slots filled as the child selects;
- loading three target words into a list simultaneously;
- striking through or otherwise marking a visible word list;
- a larger multi-word reward sequence;
- points, badges, stars, leaderboards, currency, purchases, or accounts;
- non-English content;
- speech synthesis, speech recognition, camera, microphone, or network synchronization;
- runtime editing or repair of invalid JSON;
- multiplayer, teacher dashboard, or cloud progress.

## 10. Success criteria

### 10.1 Product release criteria

A release is acceptable only when:

- all supplied trials play from first lever pull through final completion;
- both three-letter and four-letter sequences are proven by tests;
- incorrect selections reset the learner sequence and produce negative feedback;
- the lever can cancel/restart a demonstration;
- the correct completion image animates from the machine;
- progress survives a reload and a deliberate Start again resets it;
- the game opens from the packaged `file://` output and reaches a playable state offline within 10 seconds;
- no external network attempt and no uncaught JavaScript error occurs;
- all mandatory `DEVSPEC.md` and `TESTSPEC.md` gates pass;
- human pedagogy, privacy, accessibility, architecture, and release reviews pass.

### 10.2 Product metrics

The product shall support aggregate measurement of:

- sessions started and completed;
- trials started and completed;
- trial-completion duration;
- incorrect attempts and replay use at trial granularity;
- the supported language.

No directly identifying learner data is collected beyond the opaque container-provided `cr_user_id`, and that value shall not be copied into local storage.

## 11. Constraints and risks

| Risk | Impact | Mitigation |
| --- | --- | --- |
| The reference Unlock the Food UI is not provided as source | Visual replication can drift | Define visual behavior and structure in `UISPEC.md`; do not depend on unavailable source code |
| `file://` fetch and Cache Storage fail in Android WebView | Content cannot load | Use the XHR local-data loader defined in `DEVSPEC.md` |
| Browser autoplay blocks Web Audio | Guided sequence produces no sound | Pulling the lever is a user gesture; report blocked playback and keep visual highlighting functional |
| The supplied file uses strings for booleans and indices | A naive parser can misbehave | Normalize only exact supported tokens and reject all others |
| Reward-image files are not supplied with the JSON | Completion cannot be reproduced | Require explicit local reward assets and block release on missing images |
| Engine and `sub_app_id` identities are not yet agreed | Upload/reporting integration is blocked | Treat both as release gates; do not guess production identifiers |

## 12. Change control

- PRD changes require a version increment and a dated changelog entry.
- A behavior change first updates this document or the applicable authoritative spec; implementation and tests then follow.
- Tests shall trace to stable requirement IDs, not prose position.
- A human engineer remains accountable for every generated implementation.

## 13. Changelog

| Version | Date | Summary |
| --- | --- | --- |
| 1.0.0 | 2026-12-07 | Initial MVP-only baseline derived from the attached product, container, SDAD, and supplied-content sources. |
