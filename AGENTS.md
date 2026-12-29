# AGENTS.md — InterviewPilot AI Development Log

## Project Overview

**InterviewPilot** is a free, privacy-first AI mock interview platform that generates personalised interview questions from any uploaded resume, pasted job description, or manual role selection. It supports voice and text answers, real-time video interview with body-language feedback, AI-powered scoring across four dimensions, and spaced repetition review.

**Live Demo:** https://vishnu25kk-ctrl.github.io/interview-pilot/
**Repository:** https://github.com/vishnu25kk-ctrl/interview-pilot

---

## Lifecycle Stages & AI Tools Used

### 1. Understand
- **Tool:** OpenAI Codex, ChatGPT
- **What:** Researched existing interview prep platforms (Pramp, InterviewBit, LeetCode, MockMate) to identify gaps. Used Codex to explore API patterns for resume parsing, speech recognition, and AI scoring. ChatGPT helped analyse competitor features and identify unique value propositions.
- **Evidence:** Competitive analysis informed the decision to build a resume-first, any-job platform with offline fallback — features missing from most competitors.

### 2. Plan
- **Tool:** OpenAI Codex, Claude AI
- **What:** Used Codex to scaffold the project architecture — ES module structure, file organisation, data flow between resume parsing → question generation → scoring → report. Claude AI helped plan the star schema for question categorisation across 25+ role packs.
- **Evidence:** The modular architecture (16 JS modules, each under 300 lines) was planned with AI assistance for clean separation of concerns.

### 3. Build
- **Tool:** OpenAI Codex (primary), Claude Code, Microsoft Copilot
- **What:**
  - **Codex:** Generated core DAX measures logic for scoring dimensions (Accuracy, Depth, Structure, Communication), resume text extraction (PDF.js integration, DOCX ZIP parsing), question validation schemas, and the tailor() batching system for generating 1–1000 AI questions.
  - **Claude Code:** Built the video interview system (WebRTC camera, face tracking, body-language chips), avatar/interviewer tile, and the spaced repetition algorithm.
  - **Copilot:** Autocompleted CSS grid layouts, accessibility attributes (ARIA roles, live regions), and repetitive DOM construction patterns.
- **Evidence:** Git commit history shows Codex-generated code for ai.js (AI prompt engineering, response validation), resume.js (PDF/DOCX parsing), scoring.js (multi-dimensional scoring), and roles.js (25+ role packs with 400+ questions).

### 4. Test
- **Tool:** OpenAI Codex, Claude Code
- **What:** Codex generated the initial test suite structure and test cases for scoring edge cases (zero-word answers, maximum fillers, boundary scores). Claude Code expanded the suite to 91 tests covering AI fallback, speech recognition, body-language tracking, correct answer display, and question count validation.
- **Evidence:** `tests/` directory contains 17 test files, 91 tests, all passing. Test coverage includes AI response validation, offline scoring accuracy, resume parsing, speech synthesis, and practice history.

### 5. Review
- **Tool:** OpenAI Codex, Claude AI
- **What:** Used Codex to review prompt engineering patterns — ensuring AI-generated questions don't leak PII, that scoring rubrics are consistent, and that the tailor() batching handles API failures gracefully. Claude AI reviewed security: API keys stored in localStorage only, resume text never persisted in history, all external content treated as untrusted.
- **Evidence:** The `boundaries` constant in ai.js and the `addsClaim()` function demonstrate AI-assisted security review — preventing hallucinated achievements in feedback rewrites.

### 6. Document
- **Tool:** Claude AI, ChatGPT
- **What:** Generated inline JSDoc-style documentation for the scoring algorithm, question schema, and AI prompt templates. ChatGPT helped write the user-facing privacy notice and Settings descriptions.
- **Evidence:** Code comments in scoring.js explain the multi-dimensional scoring formula. The Settings dialog includes clear privacy disclosures about data flow.

### 7. Deploy
- **Tool:** OpenAI Codex
- **What:** Configured GitHub Pages deployment with proper cache-busting, ES module imports, and CDN references (PDF.js, TensorFlow.js for face tracking). Codex helped optimise the build for zero-dependency static hosting.
- **Evidence:** The app runs entirely from GitHub Pages with no build step, no server, and no backend — all AI calls go directly from the browser to the selected provider.

### 8. Automate
- **Tool:** OpenAI Codex, Claude Code
- **What:** Codex automated the question generation pipeline — the tailor() function batches requests in groups of 20, deduplicates across batches, retries on failure, and reports progress. Claude Code automated the spaced repetition queue — questions scored below 7 automatically enter review with exponentially increasing intervals.
- **Evidence:** The BATCH constant and retry logic in ai.js, plus the spaced repetition algorithm in storage.js, demonstrate automation of the core learning loop.

---

## Model & Reasoning Effort Discipline

| Task | Model Used | Why |
|------|-----------|-----|
| Question generation | Gemini 3.5 Flash Lite (default) | Fast, cheap, good enough for structured JSON output |
| Scoring answers | Gemini 3.5 Flash Lite or GPT-4.1-mini | Need accurate multi-dimensional scoring; user chooses provider |
| Resume analysis | Same as scoring provider | Runs once per session; lightweight profile detection |
| Offline fallback | No model (local heuristics) | Zero-cost keyword matching when no API key is set |
| Face tracking | TensorFlow.js (on-device) | Privacy-critical; never sends video to any server |

The app defaults to the cheapest viable model (Gemini Flash Lite) and falls back to fully offline scoring when no API key is configured. This ensures the app works for users who cannot afford API credits.

---

## Key Technical Decisions

1. **Static site, no backend:** All AI calls happen directly from the browser. This eliminates server costs and ensures the app is permanently free.
2. **Provider-agnostic:** Users choose between Gemini and OpenAI. The app abstracts the provider behind a single `complete()` function.
3. **Progressive enhancement:** Works offline with built-in questions and keyword scoring. AI features enhance but don't gate the core experience.
4. **Privacy by design:** Resume text is never saved in history. API keys stay in localStorage. Video stays on-device. The app works without any account.

---

## File Structure

```
interview-pilot/
├── index.html          — Single-page app shell (65 lines)
├── css/app.css         — All styles, responsive + dark mode + print
├── js/
│   ├── app.js          — Main controller, routing, session management
│   ├── ai.js           — AI provider abstraction, prompt engineering
│   ├── setup.js        — Interview setup form, mode tabs, preview
│   ├── resume.js       — PDF/DOCX/TXT resume parsing
│   ├── scoring.js      — Multi-dimensional scoring (AI + offline)
│   ├── roles.js        — 25+ role packs, 400+ built-in questions
│   ├── match.js        — Resume-to-job skill matching
│   ├── body.js         — Body-language tracking (TensorFlow.js)
│   ├── speech.js       — Speech recognition + synthesis
│   ├── report.js       — Interview report generation + PDF export
│   ├── learn.js        — Free course recommendations
│   ├── prep.js         — Prep kit (pitch, study sheet)
│   ├── storage.js      — LocalStorage + spaced repetition
│   ├── avatar.js       — AI interviewer tile
│   ├── face.js         — Custom interviewer photo
│   ├── charts.js       — Score trend chart (SVG)
│   └── ui.js           — Icons, escaping, utilities
├── data/questions.js   — Built-in question bank
├── tests/              — 17 test files, 91 tests
└── AGENTS.md           — This file
```
