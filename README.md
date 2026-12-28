# InterviewPilot

InterviewPilot is a browser-based mock interview coach for data and analytics jobs. Pick a role, answer timed questions by voice or text, and review your technique and delivery. You can complete a whole session without an account or an API key.

Built for the GeeksforGeeks × OpenAI **Build with Codex** contest.

![InterviewPilot setup with four roles, experience level, question count and round controls](docs/screenshot.png)

## Run locally

Serve this folder over HTTP. The browser loads native ES modules and needs no build step, package installation or application backend.

```sh
python -m http.server 8000
```

Open [localhost:8000](http://localhost:8000). Alternatively, run `npx serve .` and open the address it prints. For GitHub Pages, publish this folder as the site root. The app uses relative URLs, so it can run under a repository subpath.

Use localhost or HTTPS for microphone access. Support for browser speech recognition and available read-aloud voices varies. If permission is denied or speech recognition is unavailable, type in the answer box.

## Try a round

1. Choose **Power BI Developer**, **SQL / Data Analyst**, **Data Engineer**, or **Behavioural / HR**. Set experience, choose 5, 8 or 12 questions and select a Technical, HR or Mixed round. The behavioural track starts with HR. Its technical questions span the three data tracks.
2. Start with **Offline scoring** or configure an AI provider below. For a tailored round, expand **Tailor to your resume**, paste redacted experience and a job description, or try the fictional sample.
3. Listen to the question or turn off **Read aloud**. Type, or choose **Start mic** and watch the live transcript. Stop the microphone to edit. Hands-free mode submits after four seconds of silence following speech. When time runs out, the current answer is submitted.
4. Review the score, covered and missed points and **Say it better**. With AI enabled, you can accept one optional follow-up if the answer lacks depth.
5. Finish to see the score radar, question breakdown, delivery statistics, strongest answer and three coaching tips. Expand a question to inspect it. Download a Markdown report, print or save a PDF, or retry weak questions immediately.

### How feedback works

- **Offline** uses 64 original questions, 16 per track, with reference answers, timing, difficulty and synonym patterns. Topics include DAX, Power Query, modelling, row-level security, SQL, pandas, ETL, Snowflake and behavioural scenarios. Longer sets draw on adjacent difficulty levels.
- **Rubric** scores accuracy (45%), depth (25%), structure (15%) and communication (15%) on a ten-point scale. Behavioural structure checks for situation, task, action and result (STAR). Offline matching can miss valid paraphrases or reward isolated terms. It provides a reference response to practise against.
- **Delivery** counts words, common fillers and elapsed time locally. Words per minute uses the voice transcript and speech timing. A dash means no spoken sample was available. Skipped questions score zero and count in the overall average.
- **Review** queues built-in questions below 7/10 after one day. Successful reviews extend the interval to three days, then seven days. A third success retires the question. A miss restarts the sequence. AI-generated questions are available for immediate retry while the report is open.
- **Accessibility** includes native keyboard controls, focus indicators, live feedback, reduced-motion support, automatic light and dark themes and layouts down to 360 px. Use Tab to move between groups, arrow keys to change a radio selection and Escape to close a dialog.

## Optional AI scoring

1. Sign in to [Google AI Studio](https://aistudio.google.com/apikey). Create a free API key using a new or existing eligible project, following [Google’s key guide](https://ai.google.dev/gemini-api/docs/api-key). Check [free-tier availability and pricing](https://ai.google.dev/gemini-api/docs/pricing) for your account before use.
2. In **Settings**, leave **Google Gemini** selected, paste the key and save. The app requests `gemini-2.5-flash` through the REST [generateContent endpoint](https://ai.google.dev/api/generate-content). Google [documents automatic routing of this deprecated model](https://ai.google.dev/gemini-api/docs/deprecations#gemini-2.5-flash-models) to a replacement, so the serving model and rates can differ.
3. To use OpenAI instead, select **OpenAI** and save your own [API key](https://platform.openai.com/api-keys). The app calls [GPT-4.1 mini](https://developers.openai.com/api/docs/models/gpt-4.1-mini) through Chat Completions. Provider charges and quotas may apply.

The badge changes to **AI scoring** when a key is saved. An authentication, rate-limit, timeout, network or response-format error switches the round to offline scoring. Tailoring falls back to the built-in question bank. A new interview retries the configured provider. To return to offline mode, select **Clear key**, then **Save settings**.

AI feedback is practice guidance. The prompt limits rewrites to the candidate’s answer and the reference, and asks for placeholders where experience is missing. Check any suggested wording against your own experience.

## Privacy

- The site has no application server, analytics or tracking. A pasted key is saved only in this browser’s `localStorage` and sent directly to the selected provider for authentication. Browser storage is readable by scripts on the same origin. Use a trusted, private device and origin, limit the key’s permissions and quota, and clear it after use. Never include a key in source files.
- AI scoring sends the question, rubric, reference and answer to the provider. Tailoring also sends the text supplied for that purpose. Remove names, contact details, secrets and client information first. Browser speech services may process audio online, even when scoring is offline. Use typing and disable read-aloud for local-only practice.
- History keeps up to 100 session summaries, question categories and scores, plus built-in question IDs and review dates. Raw answers, resume text, job descriptions and generated question text stay out of saved progress. **History → Clear history** removes progress separately from settings. Downloaded or printed reports include your answers.

## Architecture

```mermaid
flowchart TD
    Page["index.html + css/app.css"] --> App["js/app.js · session and views"]
    App --> Setup["js/setup.js + js/ui.js · controls"]
    App --> Bank["data/questions.js · question bank"]
    App --> Voice["js/speech.js · browser speech APIs"]
    App --> Score["js/scoring.js · rubric and delivery"]
    App --> AI["js/ai.js · complete(prompt, options)"]
    AI -->|HTTPS with user key| Provider["Gemini or OpenAI"]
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

Tests cover rubric matching, STAR structure, fillers, speaking pace, JSON parsing, both provider request formats, simulated API errors, bank selection, reports, review scheduling, privacy and simulated microphone events. No key or network connection is needed for the tests.

## Built with Codex

Codex translated the specification into native browser modules, wrote the question bank and offline rubric, and built the interface around a paper-plane illustration. It exercised timed practice, AI fallback, keyboard controls, report downloads, printing and saved history in Chromium. Regression tests cover interrupted speech recognition and prevent generated private text from entering saved progress.

## Roadmap

- Add more scenario questions and alternate reference answers for each role.
- Let candidates filter past sessions by role and compare individual dimensions.
- Add configurable pacing targets and language preferences for voice practice.

## License

[MIT](LICENSE) © 2026 Vishnu S
