# Codex Evidence Pack

Every entry below comes from the saved Codex session files and run logs for this project. Times are UTC. All sessions used Codex CLI 0.174.0 through `codex exec`. The commands were launched, and the specs and prompts written, with Claude Code under the author's direction. Codex did the work inside each session.

## Sessions

| # | Stage | Session ID | Time | Model · effort | Tool calls | Tokens |
|---|---|---|---|---|---|---|
| 1 | Build, Test | `01a2bb46-e978-7320-828e-c8bd4e037214` | 06:11–06:36 | gpt-6.3-astra · xhigh | 53 | 192,335 |
| 2 | Review | `01a2bb56-a914-75c0-9444-d4418698f391` | 06:29–06:30 | gpt-6.3-astra · xhigh | 11 | 69,134 |
| 3 | Build, Test, Document | `01a2bb5d-4758-7983-a0f2-f9d6e07e5d93` | 06:36–06:58 | gpt-6.3-astra · xhigh | 79 | 231,481 |
| 4 | Review | `01a2bb6c-f866-71c2-a405-18b3bfdb715f` | 06:53–06:54 | gpt-6.3-astra · xhigh | 9 | 76,932 |
| 5 | Build, Test | `01a2bbb4-ed21-7772-9bdc-238e371a971e` | 08:12–08:22 | gpt-6.3-astra · xhigh | 30 | 162,657 |
| 6 | Understand | `01a2c52f-80f0-70e1-bb79-7eb63303427f` | 04:22–04:23 | gpt-6-luna · low | 5 | 55,129 |
| 7 | Automate | `01a2c52f-80f0-7f92-8f48-f4ba010538c3` | 04:22–04:23 | gpt-6.2-sol · medium | 8 | 18,469 |
| 8 | Plan | `01a2c530-6d8e-7af0-8e4e-a425083c264e` | 04:23–04:25 | gpt-6.3-astra · high | 8 | 70,553 |
| 9 | Build, Test, Document, Fix | `01a2c532-2ce8-7ae2-a944-525c0b625531` | 04:25–04:32 | gpt-6.2-sol · medium | 32 | 57,517 in total, including the resumed fix |
| 10 | Review | `01a2c535-538d-7bd2-a665-9813ff8e0025` | 04:28–04:31 | gpt-6.3-astra · high | 10 | 61,426 |
| 11 | Deploy checklist | `01a2c53b-c2b0-7250-a764-d3790cd56e8b` | 04:35–04:36 | gpt-6-luna · low | 6 | 19,419 |

Tokens exclude cached input. Codex started sessions 2 and 4 itself, as review subagents of sessions 1 and 3.

Sessions 1–5 ran on 28 December 2026 and sessions 6–11 on 30 December 2026.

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

### 6 to 11. One feature through the whole lifecycle

These sessions took one improvement from reading the code to release.

- **Understand (6):** explained how an interview runs and listed the five riskiest parts. Output: [understand.md](codex/understand.md).
- **Plan (8):** checked those notes against the code and corrected one: candidates could finish early only when feedback was shown after each answer. It proposed "Finish after this question". Output: [plan.md](codex/plan.md).
- **Build and test (9):** built it with six new tests. Codex could not open a browser in its sandbox and said so.
- **Review (10):** a separate session found two real problems. The checkbox could be changed after submitting, and it appeared on some final questions where it did nothing. Output: [review.md](codex/review.md).
- **Fix (9, resumed):** fixed both findings and added a test. 136 tests pass. Commit `79cbb9c`.
- **Automate (7):** wrote [test.yml](../.github/workflows/test.yml), which runs the tests on every push and pull request. Commit `59bac9d`.
- **Deploy (11):** wrote the [release checklist](RELEASE.md). Its sandbox had no network access, so it reported the live checks as not run. They were run afterwards with Claude Code and passed, along with browser tests of the new feature.

## Codex capabilities used

| Capability | Sessions |
|---|---|
| Non-interactive runs with `codex exec` | All except the two subagents |
| Subagents for independent review | 1 started 2, and 3 started 4 |
| Skills: planning, test-driven development, code review, debugging, PDF, frontend testing | 1–5 and 8–10 |
| Image generation for the first visual design | 1 |
| Web lookups for current documentation | 1, 3, 7 |
| Browser tests and viewing screenshots | 1, 3, 5 |
| Resuming a session to fix review findings | 9 |
| Read-only sandbox for work that must not change code | 6, 8, 10 |
| GitHub Actions | 7 |

## Model and effort

| Work | Choice | Why |
|---|---|---|
| Large builds from a spec (1, 3, 5) | gpt-6.3-astra · xhigh | Many files and strict constraints |
| Early reviews (2, 4) | gpt-6.3-astra · xhigh | The default setting; lower effort would probably have been enough |
| Reading code, writing a checklist (6, 11) | gpt-6-luna · low | Simple work for a small model |
| Workflow and a small planned feature (7, 9) | gpt-6.2-sol · medium | The plan had already settled the hard choices |
| Planning and review (8, 10) | gpt-6.3-astra · high | Judgement matters most here |

## What Codex did not do

Claude Code wrote the original spec and change requests, finished and committed Codex's work, and built most of the later features: the video interview, Learn page, voice-first redesign, coding and aptitude rounds, and shared AI. The `Co-Authored-By` lines in the commit history show this. [AGENTS.md](../AGENTS.md) lists which tool did what.
