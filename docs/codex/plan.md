# Recommended improvement — Finish after this question

Add a **“Finish after this question”** checkbox for candidates who choose feedback at the end of an interview.

### Why this improvement?

It lets job seekers cut a long practice session short without losing their completed work, while automatic session recovery would introduce additional privacy and storage concerns. A pause button would help with interruptions, but it would leave candidates dependent on keeping the tab open and complicate timers, microphone capture and camera handling.

## 1. Repository verification

The earlier notes are broadly accurate. I checked the relevant implementation and found several important details.

| Earlier observation | Verified behaviour |
|---|---|
| Candidates can finish early | **Only with per-answer feedback.** The Finish button is rendered in `showFeedback()` at `js/app.js:719`. |
| Feedback can be deferred | Confirmed in `js/setup.js:17`. Both ordinary and practical submissions automatically advance in this mode at `js/app.js:694` and `466`. |
| Leaving loses session answers | Confirmed. There is already a browser unload warning at `js/app.js:861`, but no session recovery. |
| History is saved at completion | Confirmed in `advance()` at `js/app.js:726–742`. |
| History excludes raw answers | Confirmed in `saveSession()` at `js/storage.js:96–108`. |
| Offline scoring is approximate | Confirmed. `offlineScore()` uses weighted rubric matching and explicitly warns about non-English answers. |

The README also advertises stopping after any answer at `README.md:38`, although the end-only feedback mode currently lacks that capability.

**This is a genuine missing feature that can reuse existing functionality.**

## 2. User-visible behaviour

When the candidate selects **At the end, like a real interview**, display an unchecked checkbox immediately above the question controls.

> ☐ **Finish after this question**  
> Submit or skip this question to see your report. Remaining questions won't affect your score.

When checked:

- The candidate continues answering normally.
- Submission scores the current answer using the existing scoring method.
- The interview ends immediately after that result is recorded.
- The report includes only completed and explicitly skipped questions.
- Unasked questions receive no score or penalty.
- No additional follow-up question is inserted.

The candidate can uncheck the option before submission.

The existing per-answer feedback experience remains unchanged.

## 3. Implementation plan

**Estimated size:** 70–110 production lines plus tests. No new dependencies, server changes or build step.

| File | Functions or sections | Planned change | Estimated lines |
|---|---|---|---:|
| `js/app.js` | `questionPanel()`, `askPractical()` | Render the shared finish option when eligible. | 12–18 |
| `js/app.js` | `submit()`, `submitPractical()` | Capture the selection before asynchronous processing and finish after successfully recording the result. | 18–25 |
| `js/app.js` | `actions.finish`, new `finishSession()` | Extract and reuse the existing early-completion logic. | 6–10 |
| `js/rounds.js` | New `canFinishEarly()` and `finishAfterCurrent()` helpers | Keep eligibility and question-list truncation independently testable. | 12–18 |
| `js/practical.js` | `practicalPanel()` | Accept the optional control for coding and aptitude rounds. | 4–8 |
| `css/app.css` | Interview controls | Add spacing and responsive checkbox layout. | 10–15 |
| `README.md` | Question count and interview instructions | Explain early completion in both feedback modes. | 3–5 |

### Step 1 — Define completion rules

Add two small, DOM-independent helpers in `js/rounds.js`.

- `canFinishEarly(session, followUpPossible)` determines whether the option should appear. Require end-only feedback and either remaining questions or a possible follow-up.
- `finishAfterCurrent(session)` truncates the question list immediately after the current question, preserving recorded results and their order.

Keep the helpers independent of scoring, storage and browser APIs.

### Step 2 — Add the checkbox

Create a shared rendering helper in `js/app.js` and use it for ordinary and practical questions.

- Default to unchecked.
- Hide it when completion is already guaranteed.
- Place it before the submission controls.
- Keep it independent of microphone, camera and typing mode.

### Step 3 — Integrate submission

In `submit()` and `submitPractical()`:

1. Capture the checkbox state before awaiting microphone shutdown or scoring.
2. Preserve existing validation and duplicate-submission guards.
3. Suppress AI and offline follow-up generation when finishing.
4. Record the result through the existing `bestAttempt()` logic.
5. If finishing was requested, call the shared completion function and return.
6. Otherwise, continue with existing navigation.

### Step 4 — Reuse existing report generation

Extract the existing `actions.finish` behaviour at `js/app.js:790` into `finishSession()`.

It should truncate the remaining questions through the new helper and call `advance()` once.

This preserves the existing:

- Report calculations and coaching.
- Markdown and PDF exports.
- History and spaced-practice scheduling.
- Audio, camera and worker cleanup.
- Storage failure handling.

No changes are required to `js/report.js`, `js/storage.js`, `js/scoring.js` or `js/ai.js`.

## 4. Edge cases

| Scenario | Expected behaviour |
|---|---|
| Finish on question 1 of 20 | Produce a valid one-question report. |
| Finish on question 3 of 10 | Score only the three recorded results. |
| Candidate unchecks before submission | Continue normally. |
| Empty answer submitted manually | Existing validation appears. Remain on the question with the selection preserved. |
| Explicit Skip while checked | Record the normal skipped result and finish. |
| Timer expires while checked | Apply existing timeout rules and finish. |
| Hands-free submission | Honour the checkbox automatically. |
| Weak answer qualifies for a follow-up | Finish without generating or inserting one. |
| Coding tests fail | Record the normal test-based score and finish. |
| Coding engine cannot start | Preserve the existing recoverable error and allow another submission. |
| Candidate clicks Submit twice | Save one result and one history entry. |
| Browser storage is unavailable | Display the report with the existing download warning. |
| Per-answer feedback selected | Preserve the existing Finish & see report button. |

## 5. Privacy and accessibility

### Privacy

- Keep the checkbox state in the current question's memory only.
- Introduce no new local storage keys, cookies or network requests.
- Preserve existing AI consent and offline scoring behaviour.
- Never persist raw answers, resume text, job descriptions or generated question text in history.
- Continue using existing escaping helpers for untrusted content.
- Preserve the existing restriction on which questions enter spaced practice.

### Accessibility

- Use a native checkbox with an associated visible label.
- Associate the explanatory text through `aria-describedby`.
- Support Tab navigation and Space to toggle.
- Reuse existing visible focus indicators.
- Ensure the label and explanation wrap at 360 px without horizontal scrolling.
- Preserve the existing report heading focus and screen-reader announcements.
- Avoid an additional confirmation dialog that could interfere with timed answers.

## 6. Tests to add

### Automated tests

| Test file | Coverage |
|---|---|
| `tests/rounds.test.mjs` | Eligibility, first/middle/final question completion, follow-up eligibility, unchanged result order and question truncation. |
| `tests/project.test.mjs` | Partial-session averages, skipped results, saved history count, privacy and exclusion of unasked questions from the review queue. |
| `tests/practice.test.mjs` | Best-attempt preservation and report/export consistency after early completion. |
| `tests/aptitude.test.mjs` | Partial aptitude round with correct, incorrect and skipped answers. |
| `tests/coding.test.mjs` | Partial coding round with incomplete test success and accurate scores. |

### Browser checks

- Complete three questions of a ten-question offline interview and finish early.
- Repeat using hands-free voice submission.
- Verify the checkbox can be toggled using only the keyboard.
- Verify timeout, validation failure and double-click behaviour.
- Repeat for coding and aptitude rounds.
- Confirm that History, Markdown and print output contain the same completed questions.
- Confirm microphone and camera indicators stop after completion.
- Check light mode, dark mode and a 360 px viewport.

After implementation, run the repository-required commands in order.

```bash
npm run stamp
npm test
```

## 7. Acceptance criteria

- [ ] Candidates using end-only feedback can finish after any submitted question.
- [ ] A ten-question interview finished after three results produces exactly three report entries.
- [ ] Scores of 8, 6 and 7 produce an overall score of 7.0, regardless of the seven unasked questions.
- [ ] Unasked questions never enter history or spaced practice.
- [ ] Early completion works with AI disabled.
- [ ] Typed, voice, video, coding and aptitude submissions support the option.
- [ ] No unwanted follow-up appears after early completion.
- [ ] Exactly one history entry is created per completed session when storage is available.
- [ ] Existing per-answer feedback and retry behaviour remain unchanged.
- [ ] No new dependencies, persistent sensitive data or network requests are introduced.
- [ ] Production changes remain within approximately 150 lines.
- [ ] All existing and new tests pass.

**Scope boundary:** This improvement supports intentional early completion. Recovery after a browser crash, accidental refresh or tab closure remains outside scope.

**Repository status:** Read-only inspection completed. No files were changed, and no implementation or test execution was performed.
