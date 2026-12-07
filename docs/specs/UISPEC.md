# Pick Sequence in X - User Interface Specification

**Document:** UISPEC  
**Version:** 1.0.0  
**Status:** Baseline for implementation  
**Date:** 2026-12-07

This document defines every MVP user-facing surface and presentation state. System behavior is authoritative in `DEVSPEC.md`; verification is defined in `TESTSPEC.md`.

## 1. Product surface

The MVP is one full-screen machine interaction. It shall not present:

- a main menu;
- a level picker;
- account or profile controls;
- the target word before completion;
- blank spelling slots;
- a list of words;
- points, stars, badges, streaks, or a leaderboard;
- an online link.

The visual hierarchy is:

1. compact progress/status header;
2. a large radio-style Random toggle beneath the game title;
3. machine body and target artwork;
4. 3 by 3 board;
5. visible physical lever control;
6. green machine status display;
7. a completion/start-again panel only after the final trial.

Random is off by default. Activating it shall not change the current board; it prepares a randomized layout for the next trial. While it remains active, each subsequently reached trial is randomized once and remains stable during that visit.

## 2. Visual design

### 2.1 Character

The visual language should evoke a friendly letter machine similar in purpose to the referenced Unlock the Food example, without copying unavailable source art. Use simple, high-contrast, child-friendly shapes.

Design constraints:

- the machine reads as a single physical object;
- the board appears mounted on the machine;
- the lever is unmistakable and visible before instructions are read;
- the completion picture emerges from an opening at the top;
- decorative detail shall not compete with the letters or create additional apparent buttons.

### 2.2 Tokens

The following values are baseline tokens, not brand-approval requirements:

| Token | Value | Use |
| --- | --- | --- |
| `--canvas` | `#eaf3f5` | page background |
| `--machine` | `#6e4d8a` | machine body |
| `--machine-dark` | `#3c2850` | outlines/shadows |
| `--surface` | `#fffaf0` | letter tiles |
| `--ink` | `#18212f` | text and tile labels |
| `--active` | `#f2b544` | highlight/lever accent |
| `--correct` | `#2f7d4a` | correct state |
| `--incorrect` | `#a33b2b` | incorrect state |
| `--inactive` | `#b9c3ca` | disabled board square |
| `--focus` | `#006ea6` | keyboard focus ring |

Text and letters use a local system sans-serif stack. No web font is loaded.

### 2.3 Typography

- Board letters: bold, readable, responsive, minimum 32 CSS pixels.
- Status text: minimum 18 CSS pixels.
- Heading: responsive 28-40 CSS pixels.
- Use sentence case for copy and preserve lower-case target letters from content.

## 3. Page layout

### 3.1 Portrait

```text
+----------------------------------+
| Trial 1 of 3                     |
| Pull the lever...                |
+----------------------------------+
|          reward opening          |
|  +---------------------------+   |
|  |  machine display frame   |   |
|  |  [ 1 ] [ 2 ] [ 3 ]       |   |
|  |  [ 4 ] [ 5 ] [ 6 ]       |   |
|  |  [ 7 ] [ 8 ] [ 9 ]       |   |
|  +---------------------------+   |
|                  [ LEVER ]        |
+----------------------------------+
| status and live feedback         |
+----------------------------------+
```

### 3.2 Landscape

The machine may center on screen with the status to the side only if all nine buttons and the lever remain visible without scrolling. Otherwise retain a vertically stacked layout.

### 3.3 Layout requirements

- Use `min-height: 100dvh` with `100vh` fallback.
- Add safe-area padding for device notches.
- No horizontal overflow at 320 CSS-pixel width.
- Nine board squares always occupy exactly three columns and three rows.
- Board cells use equal dimensions and remain at least 44 by 44 CSS pixels.
- Gaps are fixed but responsive, not authored board coordinates.
- The lever control is at least 56 by 56 CSS pixels.
- Reserve a status region so feedback copy does not move the machine.

## 4. Persistent elements

### 4.1 Header

Show:

- `Trial <current> of <total>`, if a loaded trial exists;
- no target word;
- no score;
- no points, star count, or success percentage.

### 4.2 Machine

The machine body contains:

- a top reward opening;
- the board;
- the visible lever;
- no pre-answer picture;
- no blank spelling slots.

### 4.3 Lever

The lever is a native `<button>` with:

- accessible name `Play the letter sequence`;
- visible label `Play sequence`;
- an arrow/lever illustration;
- the same identity in ready, demonstrating, and awaiting-input states;
- no extra state copied from Better or Great implementation.

When activated during demonstration, the visible copy may change to `Play again` but the accessible behavior remains "restart sequence from the beginning."

### 4.4 Board

Every position is represented by a native `<button>`, including inactive positions. There are exactly nine board buttons.

Active square:

- displays the lower-case `obj_ids` letter;
- has an accessible name such as `Letter d, row 1, column 1`;
- is enabled during learner input;
- is focusable but disabled during active demonstration and short feedback lockout.

Inactive square:

- displays a neutral blank/debossed treatment;
- has accessible name `Inactive square, row 1, column 2`;
- is disabled.

## 5. State specification

### UI-01 Loading

Show:

- machine-shaped or centered progress indicator;
- `Loading game…`;
- no board choices or lever.

Behavior:

- validate all current content and reward images before ready;
- display a controlled error if loading cannot finish.

Acceptance:

```gherkin
Given a valid English pack and offline packaged files
When the game starts
Then Loading game is shown
And no trial control is interactive
And the first trial becomes ready within the performance limit
```

### UI-02 Ready

Show:

- populated 3 by 3 board;
- lever;
- status `Pull the lever to watch the sequence.`;
- no highlighted board square;
- no reward image.

Behavior:

- the lever is enabled;
- all active board squares are disabled until the demonstration completes;
- the accessible name of the target word is not present in the page.

Acceptance:

```gherkin
Given the first trial is loaded
When the ready state is shown
Then exactly nine board buttons exist
And the lever is enabled
And active square input is disabled
And no element reveals "dip", "cab", or "flag" as a pre-completion target
```

### UI-03 Demonstrating

Show:

- exactly one target square highlighted at a time;
- a distinct outline, inset glow, and non-color movement/pattern on the highlighted square;
- status `Watch the squares in order.`;
- lever remains visible and operable.

Timing:

- square highlight/tone: 600 ms;
- gap: 180 ms.

Behavior:

- learner board input is disabled;
- pulling the lever stops the current timers/tones and starts from the first sequence position;
- only the board location, not the whole word, is announced visually.

Acceptance:

```gherkin
Given the learner pulls the lever
When the configured sequence is played
Then the configured positions highlight in order
And no two positions are highlighted by the game at once
And pulling the lever again cancels the earlier playback
And the restarted demonstration begins with the first configured position
```

### UI-04 Awaiting learner input

Show:

- no sequence highlight;
- active square controls enabled;
- `Touch the squares in the same order.`;
- optional progress indication as neutral text `Letter <n> of <length>` without showing expected letters.

Behavior:

- native board buttons accept one activation at a time;
- inactive buttons remain disabled;
- replay remains available.

Acceptance:

```gherkin
Given the demonstration has finished
When the learner sees the board
Then all active buttons can be activated by touch or keyboard
And inactive buttons cannot be activated
And the page does not reveal the expected next square
```

### UI-05 Correct square feedback

Show:

- selected correct square highlighted for 300 ms;
- check-like non-color marker or shape treatment;
- status `Correct — keep going.`;
- no full target word.

Behavior:

- lock additional board input until feedback ends;
- then move to the next expected position.

Acceptance:

```gherkin
Given an expected square is selected
When the selection is accepted
Then the expected square receives correct visual feedback
And no second selection can change state during that feedback
And the next input resumes at the next sequence position
```

### UI-06 Incorrect square feedback

Show:

- selected square with a cross/incorrect shape treatment;
- status `Not that square. Start the sequence again.`;
- no reveal of the correct next square and no reveal of the full word.

Behavior:

- play negative audio;
- retain the board;
- reset learner progress to the first position;
- after a brief 450 ms lockout, allow an immediate retry or lever replay.

Acceptance:

```gherkin
Given an active square is selected out of order
When the game evaluates it
Then incorrect feedback and negative audio occur
And progress returns to the first sequence position
And the learner may start another attempt immediately or replay with the lever
```

### UI-07 Reward

Show:

- the target-word picture leaves the machine's top opening and comes into the content area;
- status `You spelled <word>!`;
- board controls locked for the animation.

Animation:

- normal motion: vertical upward travel with slight scale from 0.8 to 1.0 over 1200 ms;
- the image remains visible after the animation long enough for the next-trial transition;
- reduced motion: image appears at its final location with no translation or scale.

Image semantics:

- the image has meaningful alt text naming the object/word, not a filename.
- The accessible name `You spelled <word>` is announced only after completion.

Acceptance:

```gherkin
Given the full correct sequence was selected
When the trial completes
Then the matching local picture flies from the top opening
And the completed word is announced
And a reward image from another target is never displayed
```

### UI-08 Transition

If another trial exists, after reward:

- show the next populated board in ready state;
- announce `Trial <n> of <total>`;
- focus the lever;
- clear all previous highlights and lockouts.

### UI-09 Session complete

Show:

- `You completed all the activities!`;
- short neutral completion copy;
- one `Start again` button;
- no automatic restart and no automatic sequence loop.

Behavior:

- Start again is the only visible reset action;
- it clears persisted completion after activation;
- reload continues to show completion.

Acceptance:

```gherkin
Given the final JSON trial was completed
When the session complete screen appears
Then Start again is the only new session action
And reloading keeps the completed state
And no trial or lever control restarts automatically
```

### UI-10 Content error

Show:

- heading `The game content could not be loaded.`;
- plain-language summary;
- `Reload` button;
- no board or lever.

For development builds only, an expandable diagnostic list may expose validation messages. Production copy shall not reveal internal paths or stack traces.

### UI-11 Runtime error

Show:

- heading `The game stopped unexpectedly.`;
- `Reload` button;
- no misleading "correct" or success content.

## 6. Keyboard and focus

| Transition | Focus target |
| --- | --- |
| First ready | Lever |
| Next trial ready | Lever |
| Demonstration complete | First active board square |
| Correct feedback complete | First active board square, or current selected control if retained |
| Incorrect feedback complete | First active board square |
| Reward | Reward heading/status region |
| Session complete | Completion heading |
| Error | Error heading |
| Start again | Lever after first trial is ready |

All focus movement shall be explicit. No focus outline shall be removed without replacement. Native Enter and Space activation shall be used; custom `keydown` handlers are not required.

## 7. Feedback semantics

- Correct, incorrect, loading, and completion status use a polite `aria-live="polite"` region.
- Fatal error uses `role="alert"` and does not masquerade as routine feedback.
- A highlighted square has visible and non-color shape treatment.
- Tone/audio is supplemental, not the sole source of visible state.
- The full target word is not present in the accessibility tree until reward.

## 8. Audio UX

- Lever action produces the sequence tones because it is the sequence play/replay control.
- The learner gets a tone on each accepted correct square and a lower negative tone on an incorrect square.
- Completion may use a short local success flourish.
- Repeated lever activation stops the currently active oscillator before starting a new one.
- If Web Audio cannot start, status includes `Audio is unavailable. Follow the square highlights.` and the interaction remains completable.

## 9. Responsive and reduced-motion behavior

### Reduced motion

With `prefers-reduced-motion: reduce`:

- remove lever swing;
- remove machine shake;
- remove reward image translation and scale;
- retain highlight outline, text, tone, and final reward image.

### Small viewport

At 320 CSS-pixel width and a short landscape viewport:

- board remains 3 by 3;
- no clipping or horizontal scrolling;
- board and lever remain operable;
- decorative machine details may collapse before controls are reduced.

## 10. UI quality checklist

- Nine board buttons, no more and no fewer.
- One visible lever.
- Target picture appears only after success.
- No Better/Great blank-slot or word-list UI.
- Inactive squares stay visible but disabled.
- Target sequence is never shown as text in advance.
- Correctness and error are not color-only.
- Focus, hover, pressed, disabled, and highlighted treatments are distinguishable.
- All images are local and have meaningful alternatives.

## 11. Gherkin summary

```gherkin
Scenario: Complete the canonical first trial
  Given the "dip" trial is ready
  When the learner pulls the lever
  And the sequence 1, 2, 5 is demonstrated
  And the learner selects square 1
  And the learner selects square 2
  And the learner selects square 5
  Then the dip picture appears from the machine top
  And the trial advances to cab

Scenario: Retry after an incorrect square
  Given the "flag" trial is ready
  And the demonstration completes
  When the learner selects square 3
  And the learner selects an active foil square
  Then negative feedback is shown
  And the next expected position returns to the first square in the sequence
  And no target sequence text is revealed
```

## 12. Changelog

| Version | Date | Summary |
| --- | --- | --- |
| 1.0.0 | 2026-12-07 | Initial MVP-only UI contract. |
