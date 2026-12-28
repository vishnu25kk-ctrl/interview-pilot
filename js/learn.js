// Free learning links for any skill. Curated links point to official, non-profit or vendor
// training sites that are free and carry no ads. YouTube links are searches for full courses
// in the chosen language, because a fixed video can be deleted or replaced at any time.

export const videoLanguages = ['English','Tamil','Hindi','Telugu','Kannada','Malayalam','Marathi','Bengali'];

// Map the speaking-language setting (e.g. "ta-IN") to a video language.
export function videoLanguageFor(code = '') {
  const map = {hi:'Hindi', ta:'Tamil', te:'Telugu', kn:'Kannada', ml:'Malayalam', mr:'Marathi', bn:'Bengali'};
  return map[String(code).slice(0,2)] ?? 'English';
}

const course = (title, provider, url) => ({title, provider, url});

const catalogue = [
  [/^(sql|mysql|postgresql|postgres|t-sql|sql server|queries)$/, [
    course('Interactive SQL lessons','SQLBolt','https://sqlbolt.com/'),
    course('Intro to SQL','Kaggle Learn','https://www.kaggle.com/learn/intro-to-sql'),
    course('Intro to SQL: Querying and managing data','Khan Academy','https://www.khanacademy.org/computing/computer-programming/sql'),
    course('Relational Database certification','freeCodeCamp','https://www.freecodecamp.org/learn/relational-database/')]],
  [/^(python|pandas|numpy)$/, [
    course('Python','Kaggle Learn','https://www.kaggle.com/learn/python'),
    course('Pandas','Kaggle Learn','https://www.kaggle.com/learn/pandas'),
    course('The official Python tutorial','Python.org','https://docs.python.org/3/tutorial/'),
    course('Scientific Computing with Python','freeCodeCamp','https://www.freecodecamp.org/learn/scientific-computing-with-python/')]],
  [/^(power bi|power bi desktop|dashboards?|data visuali[sz]ation|reporting)$/, [
    course('Power BI training paths','Microsoft Learn','https://learn.microsoft.com/en-us/training/powerplatform/power-bi'),
    course('DAX reference and guides','Microsoft Learn','https://learn.microsoft.com/en-us/dax/'),
    course('Power Query documentation','Microsoft Learn','https://learn.microsoft.com/en-us/power-query/')]],
  [/^(dax|advanced dax)$/, [
    course('DAX reference and guides','Microsoft Learn','https://learn.microsoft.com/en-us/dax/'),
    course('Power BI training paths','Microsoft Learn','https://learn.microsoft.com/en-us/training/powerplatform/power-bi')]],
  [/^(power query|etl|m language)$/, [
    course('Power Query documentation','Microsoft Learn','https://learn.microsoft.com/en-us/power-query/'),
    course('Power BI training paths','Microsoft Learn','https://learn.microsoft.com/en-us/training/powerplatform/power-bi')]],
  [/^(excel|microsoft excel|spreadsheets?|pivot tables?)$/, [
    course('Excel tutorials, beginner to advanced','GCFGlobal','https://edu.gcfglobal.org/en/excel/')]],
  [/^(snowflake)$/, [
    course('Snowflake University','Snowflake','https://learn.snowflake.com/')]],
  [/^(data analysis|data analytics|statistics|analytics)$/, [
    course('Statistics and probability','Khan Academy','https://www.khanacademy.org/math/statistics-probability'),
    course('Pandas','Kaggle Learn','https://www.kaggle.com/learn/pandas'),
    course('Intro to SQL','Kaggle Learn','https://www.kaggle.com/learn/intro-to-sql')]],
  [/^(machine learning|ml|ai|artificial intelligence|data science)$/, [
    course('Machine Learning Crash Course','Google','https://developers.google.com/machine-learning/crash-course'),
    course('Intro to Machine Learning','Kaggle Learn','https://www.kaggle.com/learn/intro-to-machine-learning')]],
  [/^(javascript|js)$/, [
    course('The Modern JavaScript Tutorial','javascript.info','https://javascript.info/'),
    course('Learn web development: JavaScript','MDN','https://developer.mozilla.org/en-US/docs/Learn')]],
  [/^(typescript|ts)$/, [course('TypeScript Handbook','TypeScript','https://www.typescriptlang.org/docs/handbook/intro.html')]],
  [/^(html|css|web development|web design)$/, [
    course('Responsive Web Design certification','freeCodeCamp','https://www.freecodecamp.org/learn/2022/responsive-web-design/'),
    course('Learn web development','MDN','https://developer.mozilla.org/en-US/docs/Learn')]],
  [/^(react|react\.js|reactjs)$/, [course('Learn React','React.dev','https://react.dev/learn')]],
  [/^(node\.js|node|nodejs)$/, [course('Learn Node.js','Node.js','https://nodejs.org/en/learn')]],
  [/^(java|spring)$/, [course('Learn Java','dev.java','https://dev.java/learn/')]],
  [/^(c#|\.net|dotnet)$/, [course('C# documentation and tutorials','Microsoft Learn','https://learn.microsoft.com/en-us/dotnet/csharp/')]],
  [/^(git|github|version control)$/, [course('Pro Git book','git-scm.com','https://git-scm.com/book/en/v2')]],
  [/^(docker|containers?)$/, [course('Docker: Get started','Docker','https://docs.docker.com/get-started/')]],
  [/^(kubernetes|k8s)$/, [course('Kubernetes basics','Kubernetes','https://kubernetes.io/docs/tutorials/kubernetes-basics/')]],
  [/^(aws|amazon web services|cloud)$/, [course('AWS Skill Builder (free courses)','AWS','https://skillbuilder.aws/')]],
  [/^(azure|microsoft azure)$/, [course('Azure training','Microsoft Learn','https://learn.microsoft.com/en-us/training/azure/')]],
  [/^(programming|computer science|coding|algorithms)$/, [course('CS50x: Introduction to Computer Science','Harvard','https://cs50.harvard.edu/x/')]],
  [/^(salesforce|crm)$/, [course('Trailhead','Salesforce','https://trailhead.salesforce.com/')]],
  [/^(marketing|digital marketing|seo|sem|content marketing|inbound|email marketing)$/, [
    course('Free marketing and sales courses','HubSpot Academy','https://academy.hubspot.com/')]],
  [/^(finance|accounting|economics|budgeting)$/, [
    course('Economics and finance','Khan Academy','https://www.khanacademy.org/economics-finance-domain')]],
  [/^(communication|customer service|teamwork|leadership|interview|interview skills|soft skills)$/, [
    course('Work and career skills','GCFGlobal','https://edu.gcfglobal.org/en/subjects/work-and-career/')]]
];

// Free, ad-free places that cover almost any subject, searched for the skill where possible.
function general(skill) {
  const q = encodeURIComponent(skill);
  return [
    course(`Search “${skill}” on Microsoft Learn`,'Microsoft Learn',`https://learn.microsoft.com/en-us/search/?terms=${q}`),
    course(`Search “${skill}” on Khan Academy`,'Khan Academy',`https://www.khanacademy.org/search?page_search_query=${q}`),
    course('University courses from IITs and IISc (free, certificates optional)','NPTEL','https://nptel.ac.in/courses'),
    course('Government of India free online courses','SWAYAM','https://swayam.gov.in/')
  ];
}

export function youtubeSearch(skill, language = 'English') {
  const words = `${skill} full course for beginners${language && language !== 'English' ? ' in ' + language : ''}`;
  // sp filter: videos longer than 20 minutes, so results are real courses rather than shorts.
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(words)}&sp=EgIYAg%253D%253D`;
}

export function learnFor(rawSkill, language = 'English') {
  const skill = String(rawSkill ?? '').replace(/\s+/g,' ').trim().slice(0,80);
  if (!skill) return null;
  const key = skill.toLowerCase();
  const curated = catalogue.find(([pattern]) => pattern.test(key))?.[1] ?? [];
  return {
    skill, language,
    courses: curated,
    general: general(skill),
    youtube: {url: youtubeSearch(skill, language), label: `${skill} full courses on YouTube${language !== 'English' ? ' in ' + language : ''}`},
    youtubeEnglish: language !== 'English' ? {url: youtubeSearch(skill, 'English'), label: `${skill} full courses on YouTube in English`} : null
  };
}

// Suggested skills: job gaps first, then weak practice topics, then resume skills.
export function suggestions({gaps = [], weak = [], skills = []} = {}) {
  const seen = new Set();
  return [...gaps, ...weak, ...skills].map(s => String(s).trim()).filter(s => s && s.length <= 40
    && !seen.has(s.toLowerCase()) && seen.add(s.toLowerCase())).slice(0, 12);
}
