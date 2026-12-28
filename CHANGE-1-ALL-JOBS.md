# Change request 1: InterviewPilot is for ALL jobs, driven by the uploaded resume

The product must not be a Power BI / data-only tool. It is a mock-interview coach for ANY job
(software engineer, nurse, sales, teacher, accountant, designer, customer support, marketing, mechanical engineer, fresher, etc.).

## Required changes
1. Landing / setup screen leads with "Upload your resume" (drag-and-drop or file picker) as the main path:
   - Accept .pdf, .docx, .txt, .md. Extract text fully in the browser:
     - PDF: load pdf.js from a CDN as an ES module (https://cdn.jsdelivr.net/npm/pdfjs-dist@4/build/pdf.min.mjs, worker pdf.worker.min.mjs) lazily only when a PDF is chosen.
     - DOCX: unzip with the browser DecompressionStream / a tiny inline zip reader, read word/document.xml, strip tags (no npm deps). If that fails, ask the user to paste text.
     - Also keep a "paste resume text" textarea as fallback.
   - Optional "Job description or target job title" field.
   - Show a short parsed preview: detected name-free summary (target role, years of experience, top skills) so the user can confirm or edit the role.
2. Role detection:
   - With an AI key: one AI call returns JSON {targetRole, seniority, industry, skills[], highlights[]} from the resume (+JD).
   - Without a key: local heuristic: skill/keyword dictionary across many fields + years-of-experience regex; user can edit the role in a free-text input.
3. Question generation for any role:
   - With AI key: generate N questions tailored to resume + JD + chosen round (Technical/role-specific, Behavioural/HR, Mixed, Resume deep-dive). Mix: about the candidate's own projects/experience from the resume, role-specific skills, situational, behavioural (STAR). Each with keyPoints, modelAnswer, timeSec.
   - Without key: build questions from a GENERIC bank + templates filled from the resume, e.g. "Walk me through your work on {highlight}", "How have you used {skill} in a real project?", "What would you do in your first 90 days as a {role}?". Keep the existing data questions but as only ONE of many role packs.
4. Rewrite data/questions.js into: common behavioural/HR bank (25+), generic role-agnostic (15+), template questions, and small role packs: Software Engineer, Data/BI Analyst, Sales/Business Development, Customer Support, Marketing, Finance/Accounting, Healthcare/Nursing, Teaching, Design/UX, Mechanical/Civil engineering, HR/Recruiter, Project Manager (6+ each). The role dropdown becomes "Detected from resume" + these packs + "Other (type a role)".
5. AI prompts and offline scoring must be role-agnostic. Remove "Power BI" from title, tagline, README and defaults. Tagline idea: "Upload your resume. Get interviewed for the job you want."
6. Privacy: resume text never leaves the browser except the AI call to the provider the user configured; show this note near upload. Never store the raw resume in history, only role + scores.
7. Update tests (resume parsing of txt, role heuristic, template question fill) and README. Run node --test tests/ and fix failures. Do not commit.
