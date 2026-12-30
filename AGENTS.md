# ZapInterview: how AI was used

ZapInterview is a free mock interview coach for any job. It reads a resume, asks questions by voice, scores the answers and shows how to improve them.

- **Live:** https://vishnu25kk-ctrl.github.io/interview-pilot/
- **Codex proof:** [docs/CODEX-EVIDENCE.md](docs/CODEX-EVIDENCE.md) has session IDs, models, effort and prompts

OpenAI Codex built the first version and its two largest early changes, then took a later feature through every lifecycle stage. Claude Code wrote the specs, launched the Codex sessions, finished that work and built most of the later features. Commits made with Claude Code are marked `Co-Authored-By`.

## Lifecycle stages

| Stage | What happened | Tool | Evidence |
|---|---|---|---|
| Understand | Compared paid interview coaches to find what candidates pay for or cannot get | Claude Code | [CHANGE-2-UNIQUE.md](CHANGE-2-UNIQUE.md) |
| Plan | Wrote the spec and two change requests, with constraints and a quality bar | Claude Code | [SPEC.md](SPEC.md), [CHANGE-1-ALL-JOBS.md](CHANGE-1-ALL-JOBS.md), [CHANGE-2-UNIQUE.md](CHANGE-2-UNIQUE.md) |
| Understand | Mapped how an interview runs and its riskiest parts | Codex | Session 6, [understand.md](docs/codex/understand.md) |
| Plan | Chose and planned "Finish after this question" | Codex | Session 8, [plan.md](docs/codex/plan.md) |
| Build | First version, resume support for any job, job match, prep kit and Indian languages | Codex | Sessions 1, 3 and 5 |
| Build | "Finish after this question" for interviews with feedback at the end | Codex | Session 9 |
| Build | Video interview, Learn page, voice-first redesign, coding and aptitude rounds, shared AI | Claude Code | Commit history |
| Test | Node tests and browser checks: 20 tests in session 1, 37 in session 3, seven new tests in session 9 | Codex | Sessions 1, 3, 5 and 9 |
| Test | Extended the suite, which reached 129 tests before session 9, plus live checks in Chrome, Edge and Firefox | Claude Code | [tests/](tests/) |
| Review | Three code reviews that found privacy, voice, data-loss and form problems | Codex | Sessions 2, 4 and 10, [review.md](docs/codex/review.md) |
| Document | First README and later updates | Codex | Sessions 1, 3 and 9 |
| Deploy | Release checklist | Codex | Session 11, [RELEASE.md](docs/RELEASE.md) |
| Deploy | Initial GitHub Pages site and Cloudflare Worker | Claude Code | [server/](server/) |
| Review, fix and test | Corrected upload privacy, media controls, coding submissions, reports and shared AI quotas. The release passed 143 tests. | Codex | [Release changes](https://github.com/vishnu25kk-ctrl/interview-pilot/commit/124db9c1073f02f3ef47365574f017f550f3208b) |
| Deploy | Published the reviewed frontend and shared AI quota fixes | Codex | [GitHub Actions](https://github.com/vishnu25kk-ctrl/interview-pilot/actions) and Worker version `5786f072` |
| Automate | Tests on every push and pull request | Codex | Session 7, [test.yml](.github/workflows/test.yml) |
| Automate | Version stamp on every release, with a test that fails when it is stale | Claude Code | [scripts/stamp.mjs](scripts/stamp.mjs) |

## Models used inside the app

| Task | Model | Why |
|---|---|---|
| Questions, scoring and resume analysis | Gemini 3.5 Flash-Lite, then other Flash models if it is busy | Fast, low cost and good at structured output |
| The same tasks with an OpenAI key | GPT-4.1 mini | The visitor's choice |
| No AI available | None: a local rubric | The app always works |
| Coding and aptitude scoring | None: tests and calculated answers | Exact results do not need AI |
| Face tracking | MediaPipe, on the device | Video never leaves the browser |

## Rules for agents working on this project

- Keep it a static site with native ES modules and no build step. The only server code is in `server/`.
- Never put an API key in the project. The shared key is a Cloudflare secret.
- Treat resume, job and AI text as untrusted. Escape it before showing it.
- Never save resume text or answers in history.
- Every feature must work without AI.
- After changing `css/`, `js/` or `data/`, run `npm run stamp`, then `npm test`.
