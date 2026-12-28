// Match job titles separately from skills so a clear title outweighs incidental keywords.
export const packs = {
  software: {label:'Software Engineer', title:'Software Engineer',
    titles:/\b(?:(?:software|web|front[ -]?end|back[ -]?end|full[ -]?stack|mobile|devops|cloud|qa|application|java|python|android|ios) (?:developer|engineer|programmer)|programmer)\b/i,
    skills:['JavaScript','TypeScript','React','Node.js','Python','Java','C++','C#','Git','Docker','Kubernetes','REST','APIs','HTML','CSS','Spring','AWS','Unit testing']},
  data: {label:'Data/BI Analyst', title:'Data Analyst',
    titles:/\b(?:(?:data|business intelligence|bi|power bi|sql) (?:analyst|engineer|scientist|developer)|analytics engineer|database administrator)\b/i,
    skills:['SQL','Tableau','Power BI','DAX','Power Query','ETL','Data modelling','Dashboards','Snowflake','Pandas','Data analysis','Data visualization','Excel']},
  sales: {label:'Sales/Business Development', title:'Sales Representative',
    titles:/\b(?:sales(?: (?:executive|representative|associate|manager|director|engineer))?|account executive|business development(?: (?:manager|representative|executive))?)\b/i,
    skills:['Prospecting','Cold calling','Salesforce','CRM','Lead generation','Negotiation','B2B','Account management','Sales pipeline','Closing']},
  support: {label:'Customer Support', title:'Customer Support Specialist',
    titles:/\b(?:(?:customer (?:support|service|success)|technical support|help desk)(?: (?:agent|specialist|representative|manager|associate))?|support engineer)\b/i,
    skills:['Zendesk','Ticketing','Troubleshooting','Live chat','De-escalation','CSAT','Help desk','Customer service','Freshdesk','Conflict resolution']},
  marketing: {label:'Marketing', title:'Marketing Specialist',
    titles:/\b(?:(?:digital |content |product |growth )?marketing(?: (?:specialist|manager|coordinator|executive))?|marketer|social media manager|copywriter)\b/i,
    skills:['SEO','SEM','Copywriting','Google Ads','Content strategy','Email marketing','Social media','Campaigns','Google Analytics','A/B testing','Paid search']},
  finance: {label:'Finance/Accounting', title:'Accountant',
    titles:/\b(?:accountant|accounting|finance(?: manager)?|auditor|financial analyst|bookkeeper|controller)\b/i,
    skills:['Bookkeeping','Reconciliation','Payroll','Accounts payable','Accounts receivable','Auditing','Budgeting','GAAP','IFRS','General ledger','Tax','QuickBooks','Financial reporting']},
  healthcare: {label:'Healthcare/Nursing', title:'Registered Nurse',
    titles:/\b(?:(?:(?:registered|staff|practical|clinical|graduate|icu|emergency|pediatric) )?nurse(?: practitioner)?|nursing|rn|doctor|physician|medical assistant|healthcare assistant)\b/i,
    skills:['Patient care','Triage','Wound care','Patient education','Clinical assessment','Vital signs','CPR','EHR','Medication administration','Infection control','Bedside care','Care planning']},
  teaching: {label:'Teaching', title:'Teacher',
    titles:/\b(?:(?:(?:primary|secondary|elementary|maths?|science|english|art|school) )?teacher|educator|tutor|lecturer|instructor|professor|teaching assistant)\b/i,
    skills:['Lesson planning','Classroom management','Curriculum','Assessment','Teaching','Lesson plans','Differentiation','Tutoring','Student engagement','Pedagogy']},
  design: {label:'Design/UX', title:'UX Designer',
    titles:/\b(?:(?:ux|ui|product|graphic|visual|interaction|user experience|ui\/ux|ux\/ui) designer|ux researcher|designer)\b/i,
    skills:['Figma','Wireframing','Wireframes','Prototyping','User research','Usability testing','Design systems','Typography','Illustrator','Photoshop','Accessibility']},
  engineering: {label:'Mechanical/Civil Engineering', title:'Mechanical Engineer',
    titles:/\b(?:mechanical|civil|structural|manufacturing|site|construction) engineer(?:ing)?\b/i,
    skills:['AutoCAD','Structural analysis','SolidWorks','CAD','GD&T','Finite element analysis','Thermodynamics','Construction','BIM','Surveying','Machining','Revit','Manufacturing']},
  recruiting: {label:'HR/Recruiter', title:'Recruiter',
    titles:/\b(?:recruiter|recruitment|human resources|talent acquisition|hr(?: (?:manager|generalist|specialist|business partner|executive))?)\b/i,
    skills:['Sourcing','Interviewing','Candidate screening','Onboarding','Employee relations','Recruiting','ATS','HRIS','Performance management','Talent acquisition']},
  project: {label:'Project Manager', title:'Project Manager',
    titles:/\b(?:(?:project|program|programme|delivery) (?:manager|coordinator|lead)|scrum master)\b/i,
    skills:['Project planning','Risk management','Scrum','Agile','Jira','Stakeholder management','Project management','Kanban','Scheduling','PMP','Milestones']}
};

const entries = Object.entries(packs);
const matchers = entries.flatMap(([id, pack]) => pack.skills.map(skill => ({
  id, skill, pattern:new RegExp('(?:^|[^a-z0-9])'+skill.replace(/[.*+?^{}()|[\]\\]/g,'\\$&')+'(?![a-z0-9])','i')
})));

function detect(text) {
  const skills = [];
  const scores = {};
  for (const {id,skill,pattern} of matchers) {
    if (!pattern.test(text)) continue;
    skills.push(skill);
    scores[id] = (scores[id] || 0) + 1;
  }
  let best = 0, role = 'other', title = '';
  for (const [id,pack] of entries) {
    const match = pack.titles.exec(text);
    // Prefer an explicit, early job title over broad words such as "sales".
    const score = (scores[id] || 0) + (match ? (match[0].includes(' ') ? 12 : 5) + 3/(1+match.index/100) : 0);
    if (score <= best) continue;
    best = score;
    role = id;
    title = match && !/^(rn|hr|nursing|accounting|sales|marketing|finance|recruitment|human resources)$/i.test(match[0])
      ? match[0].replace(/\b[a-z]/g, c=>c.toUpperCase()) : pack.title;
  }
  skills.sort((a,b)=>Number(packs[role].skills.includes(b))-Number(packs[role].skills.includes(a)));
  return {role,title,skills};
}

export function packFor(title) {
  return entries.find(([,p])=>p.label === title)?.[0] ?? detect(title).role;
}

export function levelFor(years, description = '') {
  if (years !== null) return years >= 5 ? 3 : years >= 2 ? 2 : 1;
  if (/\b(fresher|entry[- ]level|graduate|intern|junior|student|beginner)\b/i.test(description)) return 1;
  if (/\b(senior|lead|director|principal|expert)\b/i.test(description)) return 3;
  if (/\b(mid|intermediate)\b/i.test(description)) return 2;
  return null;
}

function achievements(text) {
  const lines = text.split(/[\n•]|(?<=[.!?])\s+/);
  const result = [];
  for (const line of lines) {
    const clean = line.replace(/^[\s*#–-]+/,'').trim();
    if (/@|https?:|www\.|\d[\d ()+-]{7,}\d/i.test(clean)) continue;
    const match = clean.match(/^(?:project|achievement|highlight)\s*[:–-]\s*(.+)|^(?:I )?((?:led|built|ran|made|won|created|launched|managed|delivered|implemented|developed|designed|taught|supported|trained|organised|organized|coordinated|improved|increased|decreased|reduced|maintained|assisted|planned|provided|helped|conducted|worked|achieved|introduced|prepared|resolved|mentored|automated|oversaw|cared for|collaborated|served|handled)\b.+)/i);
    const item = (match?.[1] || match?.[2])?.slice(0,150).replace(/[.!,;:\s]+$/,'');
    if (item && !result.includes(item)) result.push(item);
    if (result.length === 5) break;
  }
  return result;
}

// Keep niche skills that the built-in packs do not know about. Only use
// short labels from an explicit skills section, never arbitrary resume lines.
function listedSkills(resume) {
  const line = resume.match(/^[ \t#*]*(?:(?:key|technical|core) )?skills[ \t]*:[ \t]*(.+)$/im)?.[1];
  if (!line) return [];
  return line.split(/[,;•|]|\s+and\s+/i).map(s=>s.trim())
    .filter(s=>s.length <= 40 && /^[\p{L}][\p{L}\d +#&./()-]*$/u.test(s) && !/www\.|\d{5}/i.test(s));
}

// Look for a short occupational heading without treating an arbitrary
// first line (often the candidate's name) as a job title.
export function resumeHeading(resume) {
  return resume.trim().split(/[\r\n|,•–—]|\s-\s/)[0].replace(/[*_#]/g,'').trim().replace(/^name:\s*/i,'');
}

const occupation = /^(?:(?:senior|junior|head|lead|chief|executive|pastry|museum|school|public|maintenance|field|operations|office|legal|medical|research|laboratory|dental|physical|occupational|flight|delivery|event|business|product|technical|content|copy|creative|retail|store|administrative|clinical|financial|art|music|managing|assistant|production|line) )*(?:chef|baker|conservator|librarian|technician|electrician|plumber|mechanic|driver|manager|officer|assistant|specialist|coordinator|operator|consultant|engineer|analyst|therapist|pharmacist|architect|artist|lawyer|writer|editor|scientist|pilot|photographer|translator|supervisor|director|administrator|researcher|veterinarian|carpenter|receptionist|paralegal|barista|coach|florist|planner)$/i;

export function isRoleHeading(text) {
  return occupation.test(text);
}

export function localProfile(resume, job = '') {
  const candidate = detect(resume), target = detect(job);
  const first = job.trim().split('\n')[0].replace(/^(?:target )?(?:job )?(?:title|role|position)\s*:\s*/i,'').trim();
  const shortTitle = first && first.length <= 70 && first.split(/\s+/).length <= 7 &&
    /^[\p{L}][\p{L}\d /&+#().-]*$/u.test(first) && !/[.!?]$|\b(?:we|our|you|seeking|looking|must|experience|required|years?|skills|will)\b/i.test(first) &&
    // A single-line entry is taken at its word. In multi-line text the first line is
    // only a title if it reads like one, so a pasted resume's name never becomes the role.
    (!job.trim().includes('\n') || isRoleHeading(first) || detect(first).role !== 'other');
  const heading = resumeHeading(resume);
  const targetRole = (shortTitle ? first : target.title) || (isRoleHeading(heading) ? heading : candidate.title);
  const tenure = resume.match(/\b(\d{1,2}(?:\.\d+)?)\s*\+?\s*(?:years?|yrs?)\b/i);
  const years = tenure ? Number(tenure[1]) : null;
  const skills = candidate.skills;
  for (const extra of listedSkills(resume)) {
    if (!skills.some(skill=>skill.toLowerCase() === extra.toLowerCase())) skills.push(extra);
    if (skills.length >= 8) break;
  }
  return {targetRole,years,level:levelFor(years,resume),skills:skills.slice(0,8),highlights:achievements(resume)};
}
