// Free learning links for any skill. Curated links point to official, non-profit, university
// or vendor training sites that are free and carry no ads. YouTube links are searches (full
// courses, playlists, interview questions, projects and official channels) in the chosen
// language, because a fixed video can be deleted or replaced at any time.

export const videoLanguages = ['English','Tamil','Hindi','Telugu','Kannada','Malayalam','Marathi','Bengali',
  'Gujarati','Punjabi','Urdu','Odia','Assamese','Sinhala','Nepali','Spanish','French','German','Portuguese',
  'Arabic','Indonesian','Japanese','Chinese','Korean','Russian','Italian','Turkish','Vietnamese','Filipino'];

// Map the speaking-language setting (e.g. "ta-IN") to a video language.
export function videoLanguageFor(code = '') {
  const map = {hi:'Hindi', ta:'Tamil', te:'Telugu', kn:'Kannada', ml:'Malayalam', mr:'Marathi', bn:'Bengali',
    gu:'Gujarati', pa:'Punjabi', ur:'Urdu', or:'Odia', as:'Assamese', si:'Sinhala', ne:'Nepali', es:'Spanish',
    fr:'French', de:'German', pt:'Portuguese', ar:'Arabic', id:'Indonesian', ja:'Japanese', zh:'Chinese',
    ko:'Korean', ru:'Russian', it:'Italian', tr:'Turkish', vi:'Vietnamese', fil:'Filipino'};
  const c = String(code).toLowerCase();
  return map[c.slice(0,3)] ?? map[c.slice(0,2)] ?? 'English';
}

// Any language name the user types is allowed: keep letters, spaces and hyphens only.
export function cleanLanguage(raw) {
  const text = String(raw ?? '').replace(/[^\p{L}\s-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 30);
  if (!text) return 'English';
  return videoLanguages.find(l => l.toLowerCase() === text.toLowerCase()) ?? text;
}

const course = (title, provider, url) => ({title, provider, url});

const SQL = [
  course('Interactive SQL lessons','SQLBolt','https://sqlbolt.com/'),
  course('Intro to SQL','Kaggle Learn','https://www.kaggle.com/learn/intro-to-sql'),
  course('Intro to SQL: Querying and managing data','Khan Academy','https://www.khanacademy.org/computing/computer-programming/sql'),
  course('Relational Database certification','freeCodeCamp','https://www.freecodecamp.org/learn/relational-database/'),
  course('PostgreSQL tutorial, beginner to advanced','PostgreSQL Tutorial','https://www.postgresqltutorial.com/')];
const POWER_BI = [
  course('Power BI training paths','Microsoft Learn','https://learn.microsoft.com/en-us/training/powerplatform/power-bi'),
  course('DAX reference and guides','Microsoft Learn','https://learn.microsoft.com/en-us/dax/'),
  course('Power Query documentation','Microsoft Learn','https://learn.microsoft.com/en-us/power-query/')];
const DATA = [
  course('Statistics and probability','Khan Academy','https://www.khanacademy.org/math/statistics-probability'),
  course('Pandas','Kaggle Learn','https://www.kaggle.com/learn/pandas'),
  course('Intro to SQL','Kaggle Learn','https://www.kaggle.com/learn/intro-to-sql'),
  course('All free Kaggle courses','Kaggle Learn','https://www.kaggle.com/learn'),
  course('R for Data Science (free book)','r4ds','https://r4ds.hadley.nz/')];
const WEB = [
  course('Responsive Web Design certification','freeCodeCamp','https://www.freecodecamp.org/learn/2022/responsive-web-design/'),
  course('Learn web development','MDN','https://developer.mozilla.org/en-US/docs/Learn'),
  course('Full web development path','The Odin Project','https://www.theodinproject.com/'),
  course('Full Stack Open (University of Helsinki)','Full Stack Open','https://fullstackopen.com/en/')];
const CLOUD_GOOGLE = [
  course('Google Cloud Skills Boost catalogue','Google Cloud','https://www.cloudskillsboost.google/catalog'),
  course('Google Cloud training','Google Cloud','https://cloud.google.com/learn/training')];

const catalogue = [
  [/^(quantitative aptitude|aptitude)$/, [
    course('Arithmetic: percentages, ratios and averages','Khan Academy','https://www.khanacademy.org/math/arithmetic'),
    course('Statistics and probability','Khan Academy','https://www.khanacademy.org/math/statistics-probability')]],
  [/^logical reasoning$/, [course('Logic I','MIT OpenCourseWare','https://ocw.mit.edu/courses/24-241-logic-i-fall-2009/')]],
  [/^english (vocabulary|grammar)$/, [
    course('English grammar lessons','British Council','https://learnenglish.britishcouncil.org/free-resources/grammar'),
    course('English vocabulary lessons','British Council','https://learnenglish.britishcouncil.org/vocabulary')]],
  [/^(data structures and algorithms|dsa|algorithms|data structures)$/, [
    course('Algorithms','Khan Academy','https://www.khanacademy.org/computing/computer-science/algorithms')]],
  [/^(sql|mysql|postgresql|postgres|t-sql|sql server|queries|database|databases|rdbms|pl\/sql|oracle)$/, SQL],
  [/^(python|pandas|numpy)$/, [
    course('Python','Kaggle Learn','https://www.kaggle.com/learn/python'),
    course('Pandas','Kaggle Learn','https://www.kaggle.com/learn/pandas'),
    course('The official Python tutorial','Python.org','https://docs.python.org/3/tutorial/'),
    course('Scientific Computing with Python','freeCodeCamp','https://www.freecodecamp.org/learn/scientific-computing-with-python/'),
    course('CS50x: Introduction to Computer Science','Harvard','https://cs50.harvard.edu/x/'),
    course('Python track with mentoring','Exercism','https://exercism.org/tracks')]],
  [/^(power bi|power bi desktop|dashboards?|data visuali[sz]ation|reporting)$/, POWER_BI],
  [/^(dax|advanced dax)$/, POWER_BI],
  [/^(power query|etl|m language)$/, POWER_BI],
  [/^(power platform|power apps|power automate)$/, [
    course('Power Platform training','Microsoft Learn','https://learn.microsoft.com/en-us/training/powerplatform/')]],
  [/^(excel|microsoft excel|spreadsheets?|pivot tables?|vba|google sheets|ms office|microsoft office|word|powerpoint)$/, [
    course('Excel tutorials, beginner to advanced','GCFGlobal','https://edu.gcfglobal.org/en/excel/'),
    course('Microsoft 365 training (Excel, Word, PowerPoint)','Microsoft Learn','https://learn.microsoft.com/en-us/training/m365/'),
    course('Excel courses on Microsoft Learn','Microsoft Learn','https://learn.microsoft.com/en-us/training/browse/?terms=excel'),
    course('Google Workspace learning center','Google','https://support.google.com/a/users/answer/9282664')]],
  [/^(tableau|tableau desktop)$/, [
    course('Get started with Tableau Desktop','Tableau Help','https://help.tableau.com/current/guides/get-started-tutorial/en-us/get-started-tutorial-home.htm'),
    course('How-to videos','Tableau Public','https://public.tableau.com/app/learn/how-to-videos')]],
  [/^(looker|looker studio|google data studio|bigquery|gcp|google cloud)$/, CLOUD_GOOGLE],
  [/^(google analytics|google ads|analytics 4|ga4)$/, [
    course('Google Analytics and Ads courses','Google Skillshop','https://skillshop.withgoogle.com/'),
    course('Google Career Certificates','Grow with Google','https://grow.google/certificates/')]],
  [/^(snowflake)$/, [course('Snowflake University','Snowflake','https://learn.snowflake.com/')]],
  [/^(databricks|spark|pyspark|apache spark|big data)$/, [
    course('Databricks Academy free training','Databricks','https://www.databricks.com/learn/training/home'),
    course('Spark quick start','Apache Spark','https://spark.apache.org/docs/latest/quick-start.html')]],
  [/^(data engineering|data engineer|airflow|data pipelines?|data warehousing|dbt)$/, [
    course('Data Engineering Zoomcamp (free, full course)','DataTalksClub','https://github.com/DataTalksClub/data-engineering-zoomcamp'),
    course('dbt free courses','dbt Learn','https://learn.getdbt.com/catalog'),
    course('Databricks Academy free training','Databricks','https://www.databricks.com/learn/training/home')]],
  [/^(mongodb|nosql)$/, [course('MongoDB University (free)','MongoDB','https://learn.mongodb.com/')]],
  [/^(data analysis|data analytics|statistics|analytics|data analyst|r|r programming)$/, DATA],
  [/^(machine learning|ml|ai|artificial intelligence|data science|deep learning|generative ai|gen ai)$/, [
    course('Machine Learning Crash Course','Google','https://developers.google.com/machine-learning/crash-course'),
    course('Intro to Machine Learning','Kaggle Learn','https://www.kaggle.com/learn/intro-to-machine-learning'),
    course('All free Kaggle courses','Kaggle Learn','https://www.kaggle.com/learn'),
    course('Free AI and data courses','IBM SkillsBuild','https://skillsbuild.org/')]],
  [/^(javascript|js)$/, [
    course('The Modern JavaScript Tutorial','javascript.info','https://javascript.info/'),
    course('Learn web development: JavaScript','MDN','https://developer.mozilla.org/en-US/docs/Learn'),
    course('Full web development path','The Odin Project','https://www.theodinproject.com/')]],
  [/^(typescript|ts)$/, [course('TypeScript Handbook','TypeScript','https://www.typescriptlang.org/docs/handbook/intro.html')]],
  [/^(html|css|web development|web design|frontend|front end|full stack|fullstack)$/, WEB],
  [/^(react|react\.js|reactjs)$/, [
    course('Learn React','React.dev','https://react.dev/learn'),
    course('Full Stack Open (University of Helsinki)','Full Stack Open','https://fullstackopen.com/en/')]],
  [/^(node\.js|node|nodejs|express)$/, [
    course('Learn Node.js','Node.js','https://nodejs.org/en/learn'),
    course('Full Stack Open (University of Helsinki)','Full Stack Open','https://fullstackopen.com/en/')]],
  [/^(java|spring|spring boot)$/, [course('Learn Java','dev.java','https://dev.java/learn/')]],
  [/^(c\+\+|cpp|c)$/, [course('Learn C++','LearnCpp','https://www.learncpp.com/'),
    course('CS50x: Introduction to Computer Science','Harvard','https://cs50.harvard.edu/x/')]],
  [/^(go|golang)$/, [course('A Tour of Go','Go','https://go.dev/tour/')]],
  [/^(rust)$/, [course('The Rust Programming Language (free book)','Rust','https://doc.rust-lang.org/book/')]],
  [/^(php|laravel)$/, [course('PHP tutorial','PHP.net','https://www.php.net/manual/en/tutorial.php')]],
  [/^(kotlin|android|android development)$/, [
    course('Android courses','Android Developers','https://developer.android.com/courses'),
    course('Kotlin getting started','Kotlin','https://kotlinlang.org/docs/getting-started.html')]],
  [/^(swift|swiftui|ios|ios development)$/, [course('SwiftUI tutorials','Apple Developer','https://developer.apple.com/tutorials/swiftui')]],
  [/^(flutter|dart)$/, [course('Flutter codelab','Flutter','https://docs.flutter.dev/get-started/codelab')]],
  [/^(c#|\.net|dotnet|asp\.net)$/, [course('C# documentation and tutorials','Microsoft Learn','https://learn.microsoft.com/en-us/dotnet/csharp/')]],
  [/^(git|github|version control)$/, [course('Pro Git book','git-scm.com','https://git-scm.com/book/en/v2')]],
  [/^(linux|unix|bash|shell scripting)$/, [course('Linux Journey','Linux Journey','https://linuxjourney.com/')]],
  [/^(docker|containers?)$/, [course('Docker: Get started','Docker','https://docs.docker.com/get-started/')]],
  [/^(kubernetes|k8s)$/, [course('Kubernetes basics','Kubernetes','https://kubernetes.io/docs/tutorials/kubernetes-basics/')]],
  [/^(devops|ci\/cd)$/, [course('Docker: Get started','Docker','https://docs.docker.com/get-started/'),
    course('Kubernetes basics','Kubernetes','https://kubernetes.io/docs/tutorials/kubernetes-basics/'),
    course('Pro Git book','git-scm.com','https://git-scm.com/book/en/v2')]],
  [/^(aws|amazon web services|cloud|cloud computing)$/, [course('AWS Skill Builder (free courses)','AWS','https://skillbuilder.aws/'),
    ...CLOUD_GOOGLE]],
  [/^(azure|microsoft azure)$/, [course('Azure training','Microsoft Learn','https://learn.microsoft.com/en-us/training/azure/')]],
  [/^(cyber ?security|security|ethical hacking|information security|owasp)$/, [
    course('Introduction to Cybersecurity','Cisco Networking Academy','https://www.netacad.com/courses/introduction-to-cybersecurity'),
    course('OWASP Top 10 web risks','OWASP','https://owasp.org/www-project-top-ten/')]],
  [/^(networking|ccna|computer networks)$/, [course('Free networking courses','Cisco Networking Academy','https://www.netacad.com/')]],
  [/^(testing|software testing|qa|selenium|automation testing)$/, [course('Selenium documentation','Selenium','https://www.selenium.dev/documentation/')]],
  [/^(dsa|data structures|algorithms|programming|computer science|coding)$/, [
    course('CS50x: Introduction to Computer Science','Harvard','https://cs50.harvard.edu/x/'),
    course('Algorithms','Khan Academy','https://www.khanacademy.org/computing/computer-science/algorithms'),
    course('Practice tracks in 70+ languages','Exercism','https://exercism.org/tracks')]],
  [/^(figma|ui|ux|ui\/ux|ui ux|product design)$/, [
    course('Figma learning','Figma Help','https://help.figma.com/hc/en-us/categories/360002051613'),
    course('Web accessibility fundamentals','W3C','https://www.w3.org/WAI/fundamentals/')]],
  [/^(salesforce|crm)$/, [course('Trailhead','Salesforce','https://trailhead.salesforce.com/')]],
  [/^(marketing|digital marketing|seo|sem|content marketing|inbound|email marketing|social media|sales)$/, [
    course('Free marketing and sales courses','HubSpot Academy','https://academy.hubspot.com/'),
    course('Google Analytics and Ads courses','Google Skillshop','https://skillshop.withgoogle.com/')]],
  [/^(finance|accounting|economics|budgeting|personal finance|banking)$/, [
    course('Economics and finance','Khan Academy','https://www.khanacademy.org/economics-finance-domain'),
    course('Personal finance','Khan Academy','https://www.khanacademy.org/college-careers-more/personal-finance')]],
  [/^(nursing|patient care|healthcare|medical|pharmacy)$/, [
    course('Health and medicine','Khan Academy','https://www.khanacademy.org/science/health-and-medicine')]],
  [/^(english|spoken english|english speaking|grammar|business english)$/, [
    course('Free English courses','BBC Learning English','https://www.bbc.co.uk/learningenglish/')]],
  [/^(communication|customer service|teamwork|leadership|interview|interview skills|soft skills|project management|hr|time management)$/, [
    course('Work and career skills','GCFGlobal','https://edu.gcfglobal.org/en/subjects/work-and-career/'),
    course('Free courses from Harvard','Harvard','https://pll.harvard.edu/catalog/free')]]
];

// Free, ad-free places that cover almost any subject, searched for the skill where possible.
function general(skill) {
  const q = encodeURIComponent(skill);
  return [
    course(`Search “${skill}” on Microsoft Learn`,'Microsoft Learn',`https://learn.microsoft.com/en-us/search/?terms=${q}`),
    course(`Search “${skill}” on Khan Academy`,'Khan Academy',`https://www.khanacademy.org/search?page_search_query=${q}`),
    course(`Search “${skill}” on MIT OpenCourseWare`,'MIT OpenCourseWare',`https://ocw.mit.edu/search/?q=${q}`),
    course(`Search “${skill}” tutorials on freeCodeCamp`,'freeCodeCamp',`https://www.freecodecamp.org/news/search/?query=${q}`),
    course('University courses from IITs and IISc (free, certificates optional)','NPTEL','https://nptel.ac.in/courses'),
    course('Government of India free online courses','SWAYAM','https://swayam.gov.in/')
  ];
}

// Large course sites where many courses are free or free to audit. A free account may be needed.
function more(skill) {
  const q = encodeURIComponent(skill);
  return [
    course(`Free “${skill}” courses`,'Coursera',`https://www.coursera.org/search?query=${q}&isFree=true`),
    course(`“${skill}” courses, free to audit`,'edX',`https://www.edx.org/search?q=${q}`),
    course(`Free “${skill}” courses from every site`,'Class Central',`https://www.classcentral.com/search?q=${q}&free=true`),
    course('Free courses','Harvard','https://pll.harvard.edu/catalog/free'),
    course(`“${skill}” labs and courses`,'Google Cloud Skills Boost',`https://www.cloudskillsboost.google/catalog?keywords=${q}`),
    course('Free courses with digital badges','IBM SkillsBuild','https://skillsbuild.org/')
  ];
}

const YT = 'https://www.youtube.com/results?search_query=';
const FILTER = {long:'&sp=EgIYAg%253D%253D', playlist:'&sp=EgIQAw%253D%253D', any:''};
const inLang = lang => lang && lang !== 'English' ? ' in ' + lang : '';

export function youtubeSearch(skill, language = 'English', kind = 'long') {
  const words = {
    long: `${skill} full course for beginners${inLang(language)}`,
    playlist: `${skill} complete course${inLang(language)}`,
    interview: `${skill} interview questions and answers${inLang(language)}`,
    project: `${skill} project for beginners step by step${inLang(language)}`
  }[kind] ?? `${skill}${inLang(language)}`;
  // long: videos over 20 minutes, so results are real courses rather than shorts.
  return YT + encodeURIComponent(words) + (FILTER[kind] ?? FILTER.any);
}

// Official, university and non-profit YouTube channels, searched for the skill.
const CHANNELS = [
  ['freeCodeCamp','freecodecamp'], ['NPTEL (IITs)','iit'], ['Khan Academy','khanacademy'],
  ['MIT OpenCourseWare','MITOCW'], ['Harvard CS50','cs50'], ['Microsoft Developer','MicrosoftDeveloper'],
  ['Google for Developers','GoogleDevelopers'], ['Google Cloud Tech','GoogleCloudTech'], ['IBM Technology','IBMTechnology'],
  ['Amazon Web Services','AmazonWebServices']];
const SKILL_CHANNELS = [
  [/power bi|dax|power query/, ['Microsoft Power BI','MicrosoftPowerBI']],
  [/tableau/, ['Tableau','Tableau']],
  [/kaggle|machine learning|data science|pandas|python/, ['Kaggle','kaggle']]];

function channels(skill) {
  const key = skill.toLowerCase();
  const extra = SKILL_CHANNELS.filter(([re]) => re.test(key)).map(([, c]) => c);
  return [...extra, ...CHANNELS].map(([name, handle]) =>
    ({label:`${skill} on ${name}`, url:`https://www.youtube.com/@${handle}/search?query=${encodeURIComponent(skill)}`}));
}

function videos(skill, language) {
  const list = [
    {label:`${skill} full courses${inLang(language)} (long videos)`, url:youtubeSearch(skill, language, 'long')},
    {label:`${skill} complete playlists${inLang(language)}`, url:youtubeSearch(skill, language, 'playlist')},
    {label:`${skill} interview questions and answers${inLang(language)}`, url:youtubeSearch(skill, language, 'interview')},
    {label:`${skill} projects step by step${inLang(language)}`, url:youtubeSearch(skill, language, 'project')}];
  if (language !== 'English') list.push(
    {label:`${skill} full courses in English`, url:youtubeSearch(skill, 'English', 'long')},
    {label:`${skill} complete playlists in English`, url:youtubeSearch(skill, 'English', 'playlist')});
  return list;
}

export function learnFor(rawSkill, rawLanguage = 'English') {
  const skill = String(rawSkill ?? '').replace(/\s+/g,' ').trim().slice(0,80);
  if (!skill) return null;
  const language = cleanLanguage(rawLanguage);
  const key = skill.toLowerCase();
  const curated = catalogue.find(([pattern]) => pattern.test(key))?.[1] ?? [];
  return {
    skill, language,
    courses: curated,
    general: general(skill),
    more: more(skill),
    videos: videos(skill, language),
    channels: channels(skill),
    youtube: {url: youtubeSearch(skill, language), label: `${skill} full courses on YouTube${inLang(language)}`},
    youtubeEnglish: language !== 'English' ? {url: youtubeSearch(skill, 'English'), label: `${skill} full courses on YouTube in English`} : null
  };
}

// The thing to study after a weak answer: the job skill or resume skill the question is about,
// interview skills for behavioural questions, otherwise the technical category.
export function learnTopic(question = {}) {
  if (question.skill) return String(question.skill);
  if (/^(resume|role fit|job match)$/i.test(question.category ?? '')) return '';
  if (question.behavioural || question.role === 'hr') return 'Interview skills';
  return question.category ?? '';
}

// Suggested skills: job gaps first, then weak practice topics, then resume skills.
export function suggestions({gaps = [], weak = [], skills = []} = {}) {
  const seen = new Set();
  return [...gaps, ...weak, ...skills].map(s => String(s).trim()).filter(s => s && s.length <= 40
    && !seen.has(s.toLowerCase()) && seen.add(s.toLowerCase())).slice(0, 12);
}
