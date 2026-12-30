## How one interview runs

1. The page loads `js/app.js`, which imports the setup, AI, scoring, speech, storage and report modules.
2. The candidate chooses a role and round, optionally adds a resume or job description, and sets question count and interview style. `js/setup.js` extracts uploaded resume text through `js/resume.js`, detects a profile and selects built-in questions. With AI enabled, it can tailor questions and build a prep sheet. Submitting waits for analysis and preparation, then calls `start()`.
3. `js/app.js` creates in-memory session state. It may generate tailored questions, fall back to built-ins on failure, then shows a ready screen. Voice sessions check microphone availability before the first question.
4. Each question gets a timer. Answers may be typed or transcribed from speech; coding and aptitude rounds use their own inputs. Submission records timing and answer method. Interview answers go to AI scoring when available, otherwise `offlineScore()` scores them locally. Coding and aptitude are marked against tests or known answers.
5. The app stores each result in session memory, keeps the best retry attempt, and may insert a follow-up or adapt difficulty. The candidate continues or finishes early.
6. At the end, `js/report.js` calculates summaries and renders scores, delivery metrics, coaching and question details. `js/storage.js` saves only a compact history entry and eligible built-in weak questions to browser storage. The full report can be downloaded or printed.

## Main files

- `index.html` — Static shell, settings dialog, privacy text and module entry point.
- `js/app.js` — Session lifecycle, question UI, answer submission, navigation and report handoff.
- `js/setup.js` — Setup form, resume/job analysis, question preview, prep kit and start handler.
- `js/resume.js` — Extracts text from PDF, DOCX, TXT and Markdown uploads.
- `data/questions.js` — Built-in interview question bank and selection.
- `js/ai.js` — AI requests, question/score validation, tailoring and answer assessment.
- `server/worker.js` — Shared Gemini proxy and request limits; keeps its key server-side.
- `js/speech.js` — Speech recognition, question read-aloud and answer audio capture.
- `js/scoring.js` — Offline rubric, answer delivery metrics and retry comparison.
- `js/practical.js` / `js/runner.js` — Coding and aptitude UI, scoring and local code execution.
- `js/rounds.js` — Interview pacing, adaptive difficulty and question styles.
- `js/report.js` — Summary calculations, feedback rendering and Markdown export.
- `js/storage.js` — Settings, compact history and spaced-practice queue in local storage.
- `js/ui.js` — HTML escaping, shared display helpers and download utility.

## Data flow

`index.html` → `app.js` → `setup.js` → resume/job text and settings → built-in question bank or `ai.js` → in-memory `session` → per-question answer → AI or offline/practical scoring → `session.results` → `report.js` rendering/export and `storage.js` compact history. Answers and resume text are passed to an AI provider when configured; history saves scores and categories, not answer text.

## Five riskiest parts

1. **Sensitive text leaves the browser with AI enabled.** Resume/job prompts include their contents (`js/ai.js:130–137`, `187–196`); answer text is sent for scoring (`js/ai.js:216–228`). The shared route also forwards prompts (`server/worker.js:79–80`). Setup explains this behavior (`js/setup.js:350–354`).
2. **AI output influences feedback and model answers.** Validation bounds fields and indices, but accepted prose still feeds the candidate report (`js/ai.js:113–121`, `js/report.js:97–103`). This can produce misleading coaching despite schema checks.
3. **Offline scoring is approximate.** Keyword/stem coverage and a fixed weighted rubric determine scores (`js/scoring.js:101–134`); nuanced or non-English answers can be misjudged.
4. **Session answers are volatile until completion.** Results live in memory (`js/app.js:199–202`); persistence occurs only at the final advance (`js/app.js:733–740`). Closing or losing the page can discard the session.
5. **Local code execution processes candidate code.** Coding submissions are run through `runTests()` (`js/practical.js:109–117`) and the browser worker (`js/runner.js:56–59`). Worker isolation and resource limits are important to inspect for hangs or abuse.
