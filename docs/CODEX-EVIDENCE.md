# Codex Evidence Pack

Every entry below comes from the saved Codex session files and run logs for this project. Times are UTC on 28 December 2026. All sessions used Codex CLI 0.174.0 through `codex exec`.

## Sessions

| # | Stage | Session ID | Time | Model · effort | Tool calls | Tokens |
|---|---|---|---|---|---|---|
| 1 | Build, Test | `01a2bb46-e978-7320-828e-c8bd4e037214` | 06:11–06:36 | gpt-6.3-astra · xhigh | 53 | 192,335 |
| 2 | Review | `01a2bb56-a914-75c0-9444-d4418698f391` | 06:29–06:30 | gpt-6.3-astra · xhigh | 11 | not logged |
| 3 | Build, Test, Document | `01a2bb5d-4758-7983-a0f2-f9d6e07e5d93` | 06:36–06:58 | gpt-6.3-astra · xhigh | 79 | 231,481 |
| 4 | Review | `01a2bb6c-f866-71c2-a405-18b3bfdb715f` | 06:53–06:54 | gpt-6.3-astra · xhigh | 9 | not logged |
| 5 | Build, Test | `01a2bbb4-ed21-7772-9bdc-238e371a971e` | 08:12–08:22 | gpt-6.3-astra · xhigh | 30 | 162,657 |

## What each session did

### 1. First version, from a written spec

> Read SPEC.md in this folder and build the complete project it describes, in this folder. Follow every hard constraint. When done, run node --test tests/ and fix any failures, then summarise what you built.

Input: [SPEC.md](../SPEC.md). Result: 64 questions, voice and typed answers, Gemini and OpenAI scoring with an offline fallback, reports and spaced repetition. 20 tests passed. Commit `73b35f7`.

### 2. Review of the first version

Codex reviewed the code against the spec without changing files. Its main findings:

- Full AI-generated questions were saved in the review queue, so private project names could persist.
- Hands-free submission was cancelled when speech recognition ended naturally.
- A damaged history entry could stop the setup screen from loading.
- The transcript could be edited while scoring was in progress, and the edits were lost.

### 3. Any job, resume first

> Implement every item in CHANGE-1-ALL-JOBS.md in this project (it supersedes the role-limited parts of SPEC.md). Keep all existing working features. Verify the full flow in a browser as before, including uploading a .txt and a .pdf resume […]

Input: [CHANGE-1-ALL-JOBS.md](../CHANGE-1-ALL-JOBS.md). Result: PDF, DOCX, TXT and Markdown resumes, 155 questions in 12 role packs and an updated README. 37 tests passed. Commit `961a52c`.

### 4. Review of the resume change

A static review. Its findings:

- Some resume headings could put the candidate's name in the job title and history.
- The sample resume left its teacher job target in place for the next upload.
- AI was switched off for valid custom roles such as "Pastry Chef".

### 5. Features that paid tools charge for

> Implement the change request in CHANGE-2-UNIQUE.md exactly. Read the existing code and tests first. Run node --test tests/ until all tests pass. Do not commit.

Input: [CHANGE-2-UNIQUE.md](../CHANGE-2-UNIQUE.md). Result: try again, answer playback, job match, prep kit, Indian-language answers and practice streak. The log ends before a final summary, and the work was reviewed and finished before commit `c1f5de0`.

## Model and effort

All five sessions used one model at `xhigh` effort. That suited the three large builds. The two short reviews could probably have used lower effort.

## What Codex did not do

Later features were built with Claude Code, as the `Co-Authored-By` lines in the commit history show. [AGENTS.md](../AGENTS.md) lists which tool did what.
