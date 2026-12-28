# Change request 2: features that make InterviewPilot stand out

Context: InterviewPilot is a static site (no build step, no backend). Plain ES modules in `js/`,
question bank in `data/questions.js`, styles in `css/app.css`, tests with `node --test tests/`.
Read the existing code first and follow its style (small functions, `esc()` for every user or AI
string put into HTML, accessible labels, works offline, works without an API key, Gemini optional).
Do not add dependencies or a build step. Do not break any existing test. Keep the UI copy short and plain.

Comparable tools (paid desktop/mobile coaches) offer resume-based questions, delivery metrics and
follow-ups, which we already have. Add these six features, which they mostly lack or charge for.

## 1. Try again (improvement loop)
On the answer feedback screen add a secondary button **Try again**. It re-asks the same question
with a fresh timer. When the new answer is scored, the feedback shows the change against the
first attempt, e.g. "Attempt 2 · 6.4/10 (+2.1 since attempt 1)". Keep only the best attempt in
`session.results` for the report and history, and record `attempts` (number) on that result.
The report question breakdown shows "Best of N attempts" when N > 1.

## 2. Listen to your answer
When the user answers with the mic, also record audio with `MediaRecorder` (if available) for that
answer. On the feedback screen show an `<audio controls>` player labelled "Listen to your answer".
Audio stays in memory as an object URL only: never saved to localStorage, never uploaded,
revoked when the session ends or the user leaves the page. If MediaRecorder or mic permission is
unavailable, silently skip it.

## 3. Resume ↔ job match
When both a resume and a job description are present, show a **Job match** block in the setup
preview: a percentage, matched skills and missing skills (max 8 each), computed locally by
comparing skills/keywords found in the job text against the resume text (reuse the skill lists in
`js/roles.js`, plus capitalised/technical terms that appear in the job text, case-insensitive,
ignore stop words). Missing skills are passed in `profile.gaps`; in Technical and Mixed rounds,
offline selection adds up to 2 questions of the form "The job asks for {gap}. How would you get
up to speed with it, and what related experience can you show?" with sensible key points and a
concrete model answer. With an AI key, include `gaps` in the tailor prompt data and ask for at
least one gap question. Put the pure function in a new `js/match.js` with tests.

## 4. Prep kit
A **Prep kit** button on the setup screen (enabled once a role is set) opens a panel with:
- **Tell me about yourself**: a 60–90 second pitch built from the profile (role, years, top skills,
  first resume highlight), present → past → why this role. Offline template; with an AI key ask the
  AI for a better version using only resume facts (no invented numbers; brackets for unknowns).
- **Questions to ask the interviewer**: 5 smart questions chosen from a curated list by role pack
  (write ~4 per pack for the 12 packs plus 6 generic ones).
- **Study sheet**: every question of the planned session with its correct (model) answer and the
  how-to-answer tip, with a **Download** (Markdown) and **Print** button.
Put the logic in a new `js/prep.js` with tests.

## 5. Answer in your language
Settings gets **Speaking language** with: English (India) `en-IN`, English (US) `en-US`,
English (UK) `en-GB`, Hindi `hi-IN`, Tamil `ta-IN`, Telugu `te-IN`, Kannada `kn-IN`,
Malayalam `ml-IN`, Marathi `mr-IN`, Bengali `bn-IN`. Default `en-IN`. Use it for
`SpeechRecognition.lang`. Question read-aloud stays English. When the language is not English and an
AI key is set, the scoring prompt says the answer may be in that language, must be judged on
meaning, and feedback (better/ideal) must be in simple English. Offline scoring for non-English
answers: show a note "Offline scoring understands English only. Add a Gemini key to score answers
in <language>." and still record delivery metrics.

## 6. Practice streak
Store, in the existing progress storage, the dates (YYYY-MM-DD local) on which a session was
completed. Show on the History page and on the setup screen footer a small line:
"🔥 3-day practice streak · 12 sessions · best score 7.4". Pure function `streak(dates, today)` in
`js/storage.js` with tests (consecutive days ending today or yesterday).

## Done when
- All new pure logic has tests in `tests/`; `node --test tests/` passes.
- No console errors; mobile at 360px has no horizontal overflow.
- README "What it does" list gains one line per feature, and the "Built with Codex" section
  mentions this second change request.
- Do not commit; leave changes in the working tree.
