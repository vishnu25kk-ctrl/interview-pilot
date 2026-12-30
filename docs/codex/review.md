### Medium

**1. The finish checkbox remains editable after submission has committed its value.**  
[js/app.js:657–665](../../js/app.js#L657-L665), [js/app.js:457–469](../../js/app.js#L457-L469)

- **Scenario:** Check “Finish after this question,” submit code, then uncheck it while tests run. The interview still ends. Conversely, checking it while a timeout waits for the microphone to stop still advances to another question. I reproduced both cases in memory.
- **Cause:** `submit()` captures the checkbox value before asynchronous work. Coding disables only buttons, and voice submission disables inputs after microphone shutdown.
- **Fix:** Disable the checkbox immediately when capturing its value. Re-enable it if validation or grading fails and the question remains active.

### Low

**2. The finish checkbox appears on the final question when no follow-up is possible.**  
[js/app.js:437](../../js/app.js#L437), [js/app.js:651–652](../../js/app.js#L651-L652), [js/scoring.js:137–138](../../js/scoring.js#L137-L138)

- **Scenario:** Start a one-question offline interview with Hindi selected, deferred feedback and follow-ups enabled. The checkbox appears, although submitting always opens the report regardless of its state. The same occurs on a final repeated offline question.
- **Cause:** `mayFollowUp()` checks the follow-up quota but omits the language and repeat restrictions enforced by `offlineFollowUp()`.
- **Fix:** Include those restrictions when determining whether an offline follow-up is possible before rendering the checkbox.

All 135 tests passed. I found no additional supported regressions in hands-free submission, timeout scoring, duplicate submission protection, aptitude scoring, privacy or accessibility. No files were changed.
