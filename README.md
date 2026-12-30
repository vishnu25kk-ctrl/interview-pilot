# ZapInterview

**Upload your resume. Get interviewed for the job you want.**

ZapInterview is a browser-based mock interview coach for any occupation or career stage. Practise timed questions by voice or text, get feedback on each answer and review your delivery. You can complete a tailored interview without an account or an API key.

Built for the GeeksforGeeks × OpenAI **Build with Codex** contest.

**[▶ Try it live](https://vishnu25kk-ctrl.github.io/interview-pilot/)** · [Codex evidence](docs/CODEX-EVIDENCE.md) · [52-second practice demo](docs/demo.mp4) · no sign-up or API key needed

The demo uses the fictional teacher profile and a typed answer with offline scoring. The screenshots show the optional shared AI mode.

![ZapInterview setup screen](docs/screenshot.png)

### Why it exists

Candidates need a way to rehearse answers out loud, see what they missed and try again. A nurse can practise explaining a handover, a teacher can discuss a lesson plan and an engineer can practise coding. ZapInterview keeps resume text and answers out of saved history. For local scoring, turn off shared AI, clear any personal key and type your answers.

| Resume in, role detected | Tailored question | Feedback | Report |
|---|---|---|---|
| ![Detected role and skills](docs/gallery/2-resume-detected.png) | ![Resume-based question](docs/gallery/3-question.png) | ![Answer feedback with covered and missed points](docs/gallery/4-ai-feedback.png) | ![Report with radar chart](docs/gallery/5-report.png) |

**What it does**

- **Resume upload** supports PDF, DOCX, TXT and Markdown. The browser reads the file and suggests a role, experience level and skills for you to check.
- **Any job:** 180 built-in questions across 12 role packs, resume-based templates, and an "Other" option for any title. With AI on, questions are generated from your own resume and the job description.
- **Feels like a real interview:** questions are read aloud, you answer by speaking against a timer with live captions, your answer is submitted when you stop talking, and a follow-up is asked when an answer is shallow.
- **Coding round:** 26 problems (17 algorithm, 9 SQL) with a code editor. Write JavaScript, Python or SQL, run the examples, then submit against hidden tests. Code runs only in your browser, in a worker that stops endless loops.
- **Aptitude round:** timed quantitative, logical and verbal multiple-choice questions for campus placements, with full working for every answer. Most are generated with calculated answers, so long sessions do not run out.
- **Choose your interviewer:** Friendly, Standard or Tough changes the tone, the time and how often you are probed. The scoring standard stays the same.
- **Difficulty that adapts:** questions step up after a strong answer and down after a weak one. Turn it off to stay at one level.
- **Answer feedback** covers accuracy, depth, structure (STAR) and communication. Review missed points, check suggested wording against your experience and track filler words and speaking pace.
- **Two good answers:** 25 workplace scenarios, at least two for every role pack, show a second strong answer so you can see more than one right approach.
- **Compare your progress:** filter past sessions by role and compare the first and latest score for accuracy, depth, structure and communication.
- **Voice practice your way:** choose a relaxed, standard or fast pace target and an Indian, American or British interviewer voice where your device has one.
- **Gets you better over time:** a report with a radar chart and the top three fixes, Markdown and PDF export, history, and spaced repetition for weak questions.
- **Shows the correct answer:** every question ends with a verdict, a full correct answer and a how-to-answer tip, so a wrong answer still teaches you something.
- **Try again:** re-answer the same question straight away and see your improvement ("Attempt 2 · 7.7/10, +7.4"). The report keeps your best attempt.
- **Answer playback** keeps a temporary recording in memory so you can hear yourself. Browser speech recognition may process audio online, and AI scoring sends the transcript to the selected provider.
- **Job match:** paste a job description to see a match score, the skills you already show and the ones you are missing, then get questions on those gaps.
- **Prep kit:** a "Tell me about yourself" pitch built from your resume, five smart questions to ask the interviewer for your field, and a printable study sheet of every question with its correct answer.
- **Answer in your language:** speak in English (India, US or UK), Hindi, Tamil, Telugu, Kannada, Malayalam, Marathi or Bengali. With AI on, the answer is judged on meaning and feedback comes back in simple English.
- **Interview length** ranges from 1 to 1,000 questions. With AI on, the app requests large sets in batches. Without AI, every different built-in and resume-based question comes first, then the rest return as labelled "Practice again" rounds in a new order. Finish early in either feedback mode. Only submitted and skipped questions count toward your score.
- **Learn for free:** a Learn page gives 30+ free links for any skill: ad-free courses from 40+ trusted sites (Microsoft Learn, Kaggle, Khan Academy, freeCodeCamp, MIT OpenCourseWare, Harvard CS50, NPTEL, SWAYAM, Cisco, Google, AWS and more), YouTube full courses, playlists, interview questions and projects in 29 listed languages or any language you type, official university and vendor YouTube channels, and free-to-audit courses on Coursera, edX and Class Central. Missing job skills and weak answers link straight to it.
- **Video interview with body-language feedback:** turn on Video interview and the ZapInterview AI interviewer asks each question aloud in a video-call layout next to your webcam. Face tracking (Google MediaPipe, running only in your browser) gives live hints and a body-language score for each answer: eye contact, face in view, centring, head steadiness, head level, smiling and lighting, with tips. No video is recorded or uploaded. If face tracking cannot load, a basic mode still checks lighting and movement. You can upload your own interviewer photo in Settings (kept only in your browser); the app picks the most natural voice your device has (for example Edge "Natural" or Chrome "Google" voices); and face tracking downloads in the background as soon as video mode is chosen.
- **Practice streak:** "🔥 3-day practice streak · 12 sessions · best score 7.4" keeps you coming back.

## Run locally

Serve this folder over HTTP. The browser loads native ES modules and needs no build step or package installation. The only server part is the optional shared AI in `server/`.

```sh
python -m http.server 8000
```

Open [localhost:8000](http://localhost:8000). Alternatively, run `npx serve .` and open the address it prints. For GitHub Pages, publish this folder as the site root. The app uses relative URLs, so it can run under a repository subpath.

Use localhost or HTTPS for microphone access. Support for browser speech recognition and available read-aloud voices varies. If permission is denied or speech recognition is unavailable, type in the answer box.

### Releasing a change

Run `npm run stamp`, then `npm test`. The stamp adds a version to every script and stylesheet address, so browsers never mix old and new files. A test fails if it is missing.

## Try a round

1. Drop a **PDF, DOCX, TXT or MD** resume on the upload area or select **browse files**. You can also choose **Paste resume text** or **Try a sample**. Add a job description or a target title if you have one.
2. Check the estimated experience and top skills. Edit **Target role** or select a **Role pack** to change direction. To practise without a resume, pick a pack, enter a job title, choose **Other (type a role)** or leave the form empty for general practice.
3. Set your experience and choose **5, 8 or 12** questions. Pick **Technical / role-specific**, **Behavioural / HR**, **Mixed**, **Resume deep-dive**, **Coding** or **Aptitude**. Use the resume option to practise explaining your contributions, choices and results. Then pick an interviewer style.
4. Allow the microphone on the check screen, then choose **Start interview**. Each question is read aloud and the app starts listening by itself. After 6 seconds of silence (4, 6 or 10 in Settings) a countdown submits your answer. Keep talking to cancel it. **Mute**, **Repeat**, **Type**, **Camera** and **Skip** are always available. To hold all feedback until the report, choose **At the end** under Feedback. Check **Finish after this question** before submitting or skipping to see your report early. With feedback after each answer, choose **Finish & see report** on the feedback screen.
5. Review the score, covered and missed points and **Say it better**. With AI enabled, you can accept one optional follow-up if the answer lacks depth.
6. Finish to see the score radar, question breakdown, delivery statistics, strongest answer and three coaching tips. Expand a question to inspect it. Download a Markdown report, print or save a PDF, or retry weak questions immediately.

### Resume parsing and question selection

The browser reads plain text and Markdown directly. For DOCX, it unpacks `word/document.xml` using a small ZIP reader and the browser’s `DecompressionStream`. Selecting a PDF loads the PDF.js 4 module and worker from jsDelivr on demand. That download needs a connection even in offline scoring mode. The PDF bytes stay in the browser. For scans, password-protected files, unsupported browsers or a blocked CDN, use **Paste resume text**. Images need OCR before pasting.

Without a key, local rules find job titles, keywords, listed skills, work highlights and stated years of experience. A target title takes priority over the role in the resume. Check the result before starting, especially when changing careers or using a resume with dates alone.

The offline bank has **180 questions** with timing, difficulty, reference answers and synonym patterns. It includes 26 shared behavioural questions, 15 general questions and 12 role packs with at least eight questions each. Templates add questions about your own work and skills. Longer rounds use adjacent difficulty levels and general scenarios to fill remaining places.

| Role packs | | |
| --- | --- | --- |
| Software Engineer | Data/BI Analyst | Sales/Business Development |
| Customer Support | Marketing | Finance/Accounting |
| Healthcare/Nursing | Teaching | Design/UX |
| Mechanical/Civil Engineering | HR/Recruiter | Project Manager |

The data pack has 51 specialist questions. Set a more specific title such as **SQL Analyst** or **Data Engineer** to focus the round. For other occupations, enter a custom title and include a line such as `Skills: sourdough, pastry decoration` in the resume.

### How feedback works

- **Rubric** scores accuracy (45%), depth (25%), structure (15%) and communication (15%) on a ten-point scale. Behavioural structure checks for situation, task, action and result (STAR). Offline matching can miss valid paraphrases or reward isolated terms. It provides a reference response to practise against.
- **Delivery** counts words, common fillers and elapsed time locally. Words per minute uses the voice transcript and speech timing, and is compared with the pace target in Settings (110–165 by default). A typed answer has no measured speaking pace. Skipped questions score zero and count in the overall average.
- **Review** queues built-in questions below 7/10 after one day. Successful reviews extend the interval to three days, then seven days. A third success retires the question. A miss restarts the sequence. Resume templates and AI-generated questions are available for immediate retry while the report is open. They stay out of the saved queue.
- **Accessibility** includes native keyboard controls, focus indicators, live feedback, reduced-motion support, automatic light and dark themes and layouts down to 360 px. Use Tab to move between groups, arrow keys to change a radio selection and Escape to close a dialog.

## Optional AI scoring

1. Sign in to [Google AI Studio](https://aistudio.google.com/apikey). Create a free API key using a new or existing eligible project, following [Google’s key guide](https://ai.google.dev/gemini-api/docs/api-key). Check [free-tier availability and pricing](https://ai.google.dev/gemini-api/docs/pricing) for your account before use.
2. In **Settings**, leave **Google Gemini** selected, paste the key and save. The app requests `gemini-3.5-flash-lite` (falling back to other Gemini Flash models if it is busy, stuck, out of quota or retired) through the REST [generateContent endpoint](https://ai.google.dev/api/generate-content).
3. To use OpenAI instead, select **OpenAI** and save your own [API key](https://platform.openai.com/api-keys). The app calls [GPT-4.1 mini](https://developers.openai.com/api/docs/models/gpt-4.1-mini) through Chat Completions. Provider charges and quotas may apply.

**Without a key**, visitors can use a free shared AI with daily limits. It runs on the small Cloudflare Worker in [`server/`](server/worker.js), which keeps the site's own Gemini key secret. It is off in the EEA, UK and Switzerland, where Google does not allow its unpaid service to be offered, and anyone can turn it off in **Settings**. To host your own, run `npx wrangler deploy` and `npx wrangler secret put GEMINI_KEY` in `server/`, add your site to `origins` in `worker.js`, then set `sharedAI` in `js/ai.js`.

The badge changes to **AI scoring** when AI is available. The app makes one structured profile request for the current resume and optional job, then a separate request at interview start for the selected number of questions. Changing the source text can trigger a new analysis. Changing the role, round or question count reuses the profile. A manual role selection takes priority over the AI suggestion.

If an assessment fails, the app scores that answer locally. A rejected key, a daily limit or two consecutive failures switch the rest of the round to offline scoring. The report explains the switch. If the resume check fails, the app detects the role locally and still tries AI for questions and scoring. If question generation fails, built-in questions fill the gaps and AI scoring is still tried.

For offline scoring, open **Settings**, select **Clear key**, uncheck **Use the free shared AI when I have no key** and save. Confirm the **Offline scoring** badge before uploading. If a shared AI availability check finishes after you start adding a resume or job description, that draft stays offline until you opt in. Turning off **Answer by speaking** skips the microphone check. If browser storage is blocked, settings apply until you reload.

AI feedback is practice guidance. The prompt limits rewrites to the candidate’s answer and the reference, and asks for placeholders where experience is missing. Check any suggested wording against your own experience.

## Privacy

- The site has no analytics or tracking. The only server is the shared AI: it passes prompts to Google Gemini, does not store or log them, and keeps only daily use counts against a scrambled visitor ID that changes every day. On Google's unpaid service, Google may use the text to improve its products. A pasted key is saved only in this browser’s `localStorage` and sent directly to the selected provider for authentication. Browser storage is readable by scripts on the same origin. Use a trusted, private device and origin, limit the key’s permissions and quota, and clear it after use. Never include a key in source files.
- Resume and job text stay in the browser unless AI is on, through your own key or the shared AI. The AI provider then receives text for profile detection on upload, when you finish editing, or when you enable AI with a resume already loaded. It also receives the text for question generation. Scoring sends the question, rubric, reference and answer. Remove names, contact details, secrets and client information before uploading or pasting.
- The app uses an on-device English voice for personalised prompts and falls back to the screen if none is available. Microphone recognition may process audio online, even during offline scoring. Type your answers to avoid sending audio.
- History keeps up to 100 session summaries, question categories and scores, plus built-in question IDs and review dates. Raw answers, resume text, job descriptions and generated question text stay out of saved progress. **History → Clear history** removes progress separately from settings. Downloaded or printed reports include your answers and may contain details from personalised questions.

## Architecture

```mermaid
flowchart TD
    Page["index.html + css/app.css"] --> App["js/app.js · session and views"]
    App --> Setup["js/setup.js + js/ui.js · controls"]
    Setup --> Resume["js/resume.js · local file extraction"]
    Resume -->|PDF uploads only| CDN["jsDelivr · PDF.js and worker"]
    Setup --> Roles["js/roles.js · packs and local profiles"]
    Setup --> Bank["data/questions.js · bank and templates"]
    Setup --> AI
    App --> Rounds["js/rounds.js + js/practical.js · styles, coding, aptitude"]
    Rounds --> Runner["js/runner.js · sandboxed code runner"]
    Runner -->|Python and SQL only| Engines["jsDelivr · Pyodide and sql.js"]
    App --> Voice["js/speech.js · browser speech APIs"]
    App --> Score["js/scoring.js · rubric and delivery"]
    App --> AI["js/ai.js · complete(prompt, options)"]
    AI -->|HTTPS with user key| Provider["Gemini or OpenAI"]
    AI -->|No key| Worker["server/worker.js · shared AI with limits"] --> Provider
    App --> Report["js/report.js · feedback, Markdown, print"]
    Report --> Charts["js/charts.js · inline SVG"]
    Setup --> Charts
    App --> Storage["js/storage.js · settings and progress"]
    Storage --> Local["Browser localStorage"]
```

## Tests

Use a recent Node.js release with built-in test runner support for directory discovery and ES modules. The project was checked with Node 26.

```sh
node --test tests/
```

Tests cover TXT and Markdown extraction, invalid files, role and experience detection, templates, question counts across packs and rounds, AI profiles, rubric matching, STAR structure, fillers, speaking pace, JSON parsing, both provider request formats, simulated API errors, bank selection, reports, review scheduling, privacy and simulated microphone events. Every coding reference solution is run against its own tests, and aptitude answers are calculated a second way. No key or network connection is needed for the Node tests.

For a browser smoke test, upload [the fictional TXT resume](tests/fixtures/mira-vale.txt) and [the matching PDF](tests/fixtures/mira-vale.pdf) separately. Both should show **Registered Nurse**, **4 years** and **Triage**. Try a five-question resume deep-dive, submit an answer, finish the round and open History. The saved summary should contain the role and scores without the resume or answer text.

## Built with Codex

Vishnu S directed the project, reviewed the results and tested the app. OpenAI Codex implemented the first version, extended resume support and later helped test and fix the release. Claude Code helped write the specifications, launch the original Codex sessions and build later features.

1. **Spec to working app.** The product was written up as [SPEC.md](SPEC.md): constraints (static site, no backend, works offline), features in priority order, and a quality bar. Codex turned it into native ES modules, a 64-question bank, the offline rubric, the interface and a Node test suite. It also checked the flow in Chromium from 360 px to desktop.
2. **Change request: any job, resume first.** Testing showed the first version only served data roles. [CHANGE-1-ALL-JOBS.md](CHANGE-1-ALL-JOBS.md) asked Codex to rebuild around resume upload. It added in-browser PDF/DOCX parsing, role detection, 12 role packs (155 questions), resume templates and a resume deep-dive round, all with fictional test fixtures.
3. **Human review caught what tests could not.** Live testing found three real problems, each fixed with a regression test:
   - Google had retired `gemini-2.5-flash` for new keys, so AI scoring would have failed for new users. The app now uses `gemini-3.5-flash-lite` and falls back automatically when a model is retired or overloaded.
   - The offline rubric only matched exact phrases, so a partly right answer scored 0. It now matches word variants and gives partial credit.
   - A resume pasted into the job field made the candidate's **name** the job title. Titles are now only taken from lines that read like one, and the resume box opens in the right place.

4. **Change request: stand out from paid tools.** Comparing ZapInterview with commercial interview coaches showed what candidates still pay for or cannot get at all. [CHANGE-2-UNIQUE.md](CHANGE-2-UNIQUE.md) asked Codex for six features: try again with score change, answer playback, resume-to-job match, a prep kit, Indian-language answers and a practice streak. Codex wrote them test-first. Review then found that its job matcher counted ordinary words such as "Summary" and "Highly" as skills, split "Machine Learning" and listed "BI" next to "Power BI". These were fixed with regression tests.
5. **Later additions with Claude Code.** After the Codex build, the video interview with body-language feedback, the Learn page of free courses and videos, sessions of up to 1000 questions, the voice-first redesign, the coding and aptitude rounds, interviewer styles, adaptive difficulty and the shared AI server were built with the Claude Code AI assistant, with the same test-first approach and live browser checks.

6. **One feature through the whole lifecycle.** Codex read the code, planned "Finish after this question", built it, reviewed it in a separate session, fixed what the review found, and added automatic tests on GitHub. The [Codex Evidence Pack](docs/CODEX-EVIDENCE.md) lists the original sessions with their models and effort levels.

7. **Release testing and fixes.** Codex reproduced issues in the browser and corrected upload privacy, sample role selection, microphone and camera controls, coding submissions, report printing, AI fallback and quota accounting. See the [release changes](https://github.com/vishnu25kk-ctrl/interview-pilot/commit/124db9c1073f02f3ef47365574f017f550f3208b).

The 30 December 2026 release passed **143 automated tests**. In a separate browser check, all 43 reference solutions passed 219 cases across JavaScript, Python and SQL. The [evidence pack](docs/CODEX-EVIDENCE.md) separates the original session records from this release verification.

## Roadmap

- Add a second good answer to the rest of the question bank.
- Export and import practice history, so it can move between devices.

## License

[MIT](LICENSE) © 2026 Vishnu S
