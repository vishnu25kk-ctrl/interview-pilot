# InterviewPilot — build spec (for Codex)

An AI voice mock-interview coach for data/analytics job seekers (Power BI, SQL, Data Analyst, Data Engineer, HR rounds).
Entry for the GeeksforGeeks x OpenAI "Build with Codex" contest. Must look polished and demo well in 2 minutes.

## Hard constraints
- Pure static site: index.html + css/app.css + js/*.js (ES modules) + data/questions.js. No build step, no npm deps, no backend.
  Must work when served from GitHub Pages and from `npx serve .` / `python -m http.server`.
- AI calls go straight from the browser to an LLM API using a key the user pastes into Settings (stored only in localStorage, never committed).
  Providers: Google Gemini (default; free key from aistudio.google.com; model `gemini-3.5-flash-lite` with fallbacks, REST generateContent endpoint)
  and OpenAI (Chat Completions, model `gpt-4.1-mini`). Wrap both behind one `ai.js` with `complete(prompt, {json:true})`.
- EVERYTHING must still work with NO key: offline mode scores answers with a keyword/key-point rubric and uses the built-in bank. Show a clear badge "Offline scoring" vs "AI scoring".
- No personal data. No real company names of the author's employers. Generic sample resume only.
- Accessible: keyboard operable, visible focus, aria-live for feedback, works in light and dark (prefers-color-scheme), responsive down to 360px.

## Features (in priority order)
1. Setup screen: pick role (Power BI Developer, SQL / Data Analyst, Data Engineer, Behavioural/HR), seniority (Fresher, 2-5 yrs, 5+ yrs), number of questions (5/8/12), round type (Technical, HR, Mixed).
   Optional: paste resume text + job description -> AI generates tailored questions (JSON: [{q, category, keyPoints[], modelAnswer, timeSec}]). Fallback: built-in bank.
2. Interview screen: interviewer avatar (simple CSS/SVG orb that pulses while speaking/listening), question read aloud with speechSynthesis (toggle), countdown timer per question,
   answer by voice (Web Speech API SpeechRecognition, continuous, interim text shown live) or typing. Buttons: Start/Stop mic, Skip, Submit. Hands-free option: auto-submit after 4s silence.
3. Delivery analytics computed locally for every answer: words per minute (from speech timing), filler-word count (um, uh, like, basically, actually, you know, so), answer length, time used vs limit.
4. Scoring per answer (AI JSON or offline rubric): score 0-10, sub-scores for Accuracy, Depth, Structure (STAR for behavioural), Communication; covered vs missed key points; "Say it better" improved answer (AI only uses facts from the candidate's answer + reference, never invents experience).
5. Optional AI follow-up question (one) when the answer is shallow, like a real interviewer.
6. Report screen: overall score, radar chart (hand-drawn SVG, no library) of the 4 sub-scores, per-question table, delivery stats, top 3 things to fix, strongest answer. Buttons: Download report (Markdown file), Print / Save PDF (print stylesheet), Practice weak questions again.
7. History: past sessions saved in localStorage with a small SVG line chart of score over time on the home screen; weak-question spaced repetition queue.
8. Question bank in data/questions.js: at least 60 high-quality original questions across the 4 roles (DAX, data modelling, Power Query, RLS, performance, SQL joins/window functions/CTEs, ETL, Snowflake/warehouse basics, Python pandas basics, behavioural STAR). Each with keyPoints (with regex-ish synonyms for offline matching), modelAnswer, timeSec, difficulty.

## Quality bar
- Distinctive, professional design (not generic bootstrap): calm dark-navy + one accent colour, good typography (system fonts or one Google font), smooth but subtle transitions.
- Clean modular JS: js/app.js (router/state), js/ai.js, js/speech.js, js/scoring.js, js/report.js, js/storage.js, js/charts.js.
- Graceful errors: mic denied, browser without SpeechRecognition (Firefox) -> typing still works with a notice; API 429/401 -> friendly message and offline fallback.
- tests/scoring.test.mjs runnable with `node --test tests/` covering offline scoring, filler counting, WPM, and JSON parsing of AI output (including fenced ```json blocks).
- README.md: what it is, screenshot placeholder `docs/screenshot.png`, features, how to run locally, how to get a free Gemini key, privacy note (key stays in browser), architecture diagram (mermaid), "Built with Codex" section describing how Codex was used, roadmap, MIT license.
- LICENSE (MIT, "Vishnu S", 2026). .gitignore.

Work through all of it. Run the tests at the end and fix failures. Do not commit.
