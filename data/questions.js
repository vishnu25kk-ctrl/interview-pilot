import {packs} from '../js/roles.js';

// Each rubric starts with a readable label followed by accepted alternatives.
// Only these hand-authored patterns are interpreted as regular expressions.
export const questions = [];
function add(track, category, difficulty, timeSec, q, keyPoints, modelAnswer) {
  // Preserve v1 IDs so a saved review still points at the same question.
  const role = ['bi','sql','de'].includes(track) ? 'data' : track;
  questions.push({id:track + '-' + (questions.length + 1), role, category, difficulty, timeSec,
    q, keyPoints, modelAnswer, behavioural:role === 'hr'});
}

add('bi', 'DAX', 1, 75, 'When would you choose a measure over a calculated column in Power BI?',
  ['filter context|slicers?|interacti(ve|on)|dynamically', 'stored values|stored|materiali[sz]ed|refresh', 'row context|each row|per row|row by row'],
  'A calculated column evaluates in row context at refresh and adds stored values to an Import model. I use it for a grouping such as age band. A measure evaluates in filter context, so revenue changes with the selected region.');
add('bi', 'Data modelling', 1, 75, 'How would you design a star schema to analyse sales by date, product and region?',
  ['fact table|sales fact|transactions?', 'dimensions?|lookup tables?', 'one-to-many|1.to.many|single.direction', 'grain|order line|line item'],
  'I set the grain of the sales fact table to one order line. Separate date, product and region dimensions have unique keys. Each has a one-to-many relationship that filters the fact table, where I sum the line amounts.');
add('bi', 'Power Query', 1, 60, 'A monthly export arrives with extra spaces, blank IDs and dates as text. How would you clean it?',
  ['trim|strip|whitespace', 'nulls|blank|missing|reject', 'data types|locale|date type|convert', 'validation|check|reconcile|profile'],
  'I trim text, normalise empty strings to nulls and quarantine rows without IDs. I convert dates with the source locale and set explicit data types. I check conversion errors and reconcile the accepted and rejected row counts.');
add('bi', 'Visual design', 1, 60, 'How would you show whether monthly sales are on target without hiding the trend?',
  ['variance|gap|difference|percent', 'trend|line chart|over time', 'target|goal|benchmark'],
  'I would show the variance to target beside current sales and put actual and goal on a monthly line chart. I would label units and flag partial months so a dip in the trend is not mistaken for a missed target.');
add('bi', 'DAX', 1, 60, 'How would you calculate a margin percentage that still makes sense on the total row?',
  ['sum|aggregate|total profit', 'divide|ratio|division', 'zero|blank|denominator', 'filter context|recalculate|context'],
  'I sum profit and revenue separately, then use DIVIDE on those measures. A zero denominator returns blank by default. The total recalculates the ratio in its own filter context instead of averaging row percentages.');
add('bi', 'DAX', 2, 90, 'What does CALCULATE change, and what happens if a filter already exists on the same column?',
  ['filter context|modifies filters?', 'replace|overwrite|overrides?|replaces', 'KEEPFILTERS|intersect', 'context transition|row context'],
  'CALCULATE evaluates an expression in modified filter context. A direct filter normally replaces an existing filter on the same column. KEEPFILTERS takes the intersection instead. In row context, CALCULATE also performs context transition.');
add('bi', 'Power Query', 2, 90, 'A refresh became slow after adding a custom transformation. How would you investigate query folding?',
  ['source|database|server', 'native query|folding indicators?|diagnostics', 'early filters|filter early|move filters|filter rows', 'verify|compare|measure'],
  'Folding pushes compatible operations to the source. I inspect folding indicators or the native query by step and compare refresh timings. I move filters and column selection before the custom step, then verify the result and measure again.');
add('bi', 'Row-level security', 2, 90, 'How would you make a regional dashboard show each viewer only the territories assigned to them?',
  ['mapping|bridge|access table', 'USERPRINCIPALNAME|signed.in|login', 'relationships|propagat(e|ion)|filter path', 'test|view as|viewer'],
  'I use a mapping of user principal names to territory keys and a role filtered with USERPRINCIPALNAME. I check the relationship filter path through territory to sales. I test as a Viewer with one, several and no assignments.');
add('bi', 'Time intelligence', 2, 90, 'How would you compare year-to-date revenue with the same period last year?',
  ['date table|calendar', 'DATESYTD|TOTALYTD|year.to.date', 'DATEADD|SAMEPERIODLASTYEAR|prior year', 'cutoff|partial|comparable|leap'],
  'I relate a continuous date table to sales. I calculate revenue with DATESYTD, then shift the comparable dates back a year with DATEADD. I use the same reporting cutoff for both years and check leap days and partial months.');
add('bi', 'Performance', 2, 90, 'One report page takes twelve seconds to load. How would you isolate the bottleneck?',
  ['Performance Analyzer|timings|profiler', 'DAX|query|server timings', 'visuals|render(ing)?|interactions', 'retest|measure again|baseline'],
  'I capture a baseline with Performance Analyzer and separate query time from visual rendering. For slow DAX I inspect server timings and simplify iterators. For rendering I reduce visuals and interactions, then retest under the same filters.');
add('bi', 'Data modelling', 2, 75, 'An order has an order date and a ship date. How can one date slicer support both measures?',
  ['active relationship|default relationship', 'inactive|second relationship', 'USERELATIONSHIP|role.playing', 'CALCULATE|measure'],
  'I make the order-date relationship active and keep the ship-date relationship inactive. Order sales use the default relationship. The shipped sales measure uses CALCULATE with USERELATIONSHIP to use ship date for that expression.');
add('bi', 'DAX', 3, 105, 'How would you calculate product share of selected sales while keeping the region and date slicers?',
  ['numerator|current product|current context', 'ALLSELECTED|selected products', 'CALCULATE|denominator', 'DIVIDE|zero'],
  'I use sales in the current context as the numerator. For the denominator I use CALCULATE with ALLSELECTED on the product axis column, preserving outer selections and other dimensions. I use DIVIDE and verify the shares against visible totals.');
add('bi', 'Incremental refresh', 3, 105, 'A large fact table receives corrections up to ten days late. How would you configure incremental refresh?',
  ['RangeStart|RangeEnd|parameters', 'folding|fold|source filter', 'window|ten days|partitions', 'boundary|inclusive|exclusive|overlap'],
  'I filter on RangeStart inclusive and RangeEnd exclusive and verify folding. I keep historical partitions but refresh a window wider than ten days. I test boundary rows and arrange a separate backfill for corrections beyond that window.');
add('bi', 'Data modelling', 3, 105, 'Two reps can share a sale. How would you prevent totals from being double counted?',
  ['bridge|mapping|junction', 'grain|sale key|transaction', 'weight|allocation|split|weights', 'reconcile|total|validate'],
  'I keep the fact grain at one sale and create a sale-to-rep bridge with allocation weights. I agree the split with the business, validate that weights sum to one per sale and reconcile the allocated total against unfiltered sales.');
add('bi', 'Storage modes', 3, 105, 'How would you balance fresh operational data with fast historical analysis in a large semantic model?',
  ['Import|cached', 'DirectQuery|live queries', 'hybrid|aggregations|composite', 'latency|load|benchmark'],
  'I would Import stable history and consider a hybrid table with DirectQuery for recent rows where supported. I would model common aggregations, define a freshness target and benchmark latency and source load under concurrent use.');
add('bi', 'Performance', 3, 90, 'An imported model is too large for its capacity. What would you inspect before upgrading?',
  ['cardinality|distinct values|dictionary', 'remove|drop|unused', 'grain|aggregate|history', 'measure|profile|size'],
  'I profile size by column and look for high cardinality text and timestamps. I remove unused fields, reduce unnecessary precision and agree on required history and grain. I measure size and validate key reports after each change.');

add('sql', 'SQL joins', 1, 75, 'How would you list every customer and their order count, including customers with no orders?',
  ['left join|left outer join', 'count|aggregate', 'null|non.null|zero', 'group by|grouping'],
  'I start from customers and LEFT JOIN orders on customer ID. I group by the customer key and count a non-null order ID. COUNT ignores the null placeholder for unmatched rows, so those customers get zero.');
add('sql', 'Aggregation', 1, 60, 'How do WHERE and HAVING work together when finding stores with more than 100 paid orders?',
  ['WHERE|before grouping', 'GROUP BY|grouped by', 'HAVING|after aggregation', 'COUNT|order count'],
  'I use WHERE to select paid rows before grouping. I GROUP BY store ID and use HAVING COUNT(*) > 100 to retain groups after aggregation. I first confirm each input row represents one order.');
add('sql', 'SQL basics', 1, 60, 'What is the difference between COUNT(*), COUNT(email) and COUNT(DISTINCT email)?',
  ['all rows|every row|row count', 'nulls|null|non.null', 'unique|distinct|duplicates'],
  'COUNT(*) counts all rows. COUNT(email) skips nulls but counts repeated addresses. COUNT(DISTINCT email) counts unique non-null addresses. Empty strings may still count, so I check how missing addresses are stored.');
add('sql', 'pandas', 1, 75, 'How would you check a pandas DataFrame for missing values before computing average order value?',
  ['isna|isnull|missing rate', 'groupby|segment|group', 'mean|average|denominator', 'missing|impute|dropna'],
  'I use isna().sum() and inspect missing rates by segment with groupby. The mean normally excludes missing amounts. I compare its denominator with valid orders and investigate missing payments before deciding whether to impute or exclude them.');
add('sql', 'SQL basics', 1, 60, 'How would you combine two monthly transaction tables while keeping legitimate duplicate amounts?',
  ['UNION ALL|concatenate|append', 'duplicates|deduplicate|distinct rows', 'columns|types|schema', 'transaction ID|business key|overlap'],
  'I align columns and types and use UNION ALL. UNION can collapse legitimate duplicates. I separately check for overlap using the transaction ID because matching amounts alone do not identify the same purchase.');
add('sql', 'Window functions', 2, 90, 'How would you find the latest order for each customer when timestamps can tie?',
  ['ROW_NUMBER|row number', 'PARTITION BY|per customer', 'descending|DESC|latest first', 'tie.breaker|order ID|unique key'],
  'I assign ROW_NUMBER in a CTE with PARTITION BY customer ID and order by timestamp descending, followed by order ID descending as a deterministic tie-breaker. I select row number one in the outer query.');
add('sql', 'CTEs', 2, 90, 'How could common table expressions make a repeat-purchase analysis easier to verify?',
  ['first purchase|first order|MIN', 'CTE|named steps|intermediate', 'join|later order|second purchase', 'validate|check|reconcile'],
  'I create a CTE for the first order date per customer, then join it back to orders to identify a later order in the chosen window. I validate each intermediate count and check same-day orders before calculating the repeat rate.');
add('sql', 'Window functions', 2, 90, 'How would you calculate a seven-calendar-day rolling revenue average if some days have no sales?',
  ['calendar|date spine|date series', 'left join|fill|COALESCE', 'six preceding|6 preceding|seven rows', 'daily|per day|day grain'],
  'I aggregate to daily revenue and left join a complete calendar, using COALESCE to fill genuine no-sale days with zero. I average over date order with ROWS BETWEEN 6 PRECEDING AND CURRENT ROW and decide how to treat incomplete windows.');
add('sql', 'Data quality', 2, 75, 'Revenue doubled after adding product tags to a query. How would you diagnose and fix it?',
  ['grain|one.to.many|fan.out', 'count|duplicate|cardinality', 'aggregate|EXISTS|deduplicate', 'reconcile|compare|validate'],
  'I compare counts and revenue before and after the join and check the grain of both tables. A one-to-many tag join can duplicate sales. For filtering I use EXISTS, or aggregate tags first, then reconcile totals.');
add('sql', 'pandas', 2, 75, 'How would you safely enrich a transaction DataFrame with one row per product from a lookup?',
  ['merge|left join', 'many.to.one|validate|m:1', 'indicator|unmatched|missing', 'row count|totals|reconcile'],
  'I align key types and check missing keys, then merge with how="left", validate="many_to_one" and indicator enabled. I inspect unmatched rows, confirm the row count and reconcile transaction totals.');
add('sql', 'SQL joins', 2, 75, 'A LEFT JOIN loses accounts after you filter purchases by date. What happened and how do you fix it?',
  ['WHERE|post.join', 'nulls|null|unmatched', 'ON clause|join condition|prefilter', 'preserve|preserves|keep|keeps|retain'],
  'The WHERE predicate rejects nulls produced for unmatched accounts. I move the purchase date filter into the ON clause or prefilter purchases. This keeps all accounts, including those with only old purchases, and preserves the intended join.');
add('sql', 'Window functions', 3, 105, 'How would you assign sessions to events when more than 30 minutes of inactivity starts a new session?',
  ['LAG|previous event', 'partition|per user', 'flag|gap|boundary', 'running sum|cumulative sum|running total'],
  'I partition by user and order by timestamp and event ID. LAG gives the previous event time. I flag the first row and any gap over 30 minutes, then take a running sum of the flag per user with the same ordering.');
add('sql', 'Query tuning', 3, 105, 'A date-range query on a large orders table stopped using an index. How would you investigate?',
  ['execution plan|EXPLAIN|query plan', 'statistics|estimates|selectivity', 'range|sargable|function', 'benchmark|measure|compare'],
  'I compare the execution plan and actual rows with estimates, checking statistics and selectivity. I replace a function on the indexed timestamp with a half-open range using compatible types. I benchmark reads and time for representative ranges.');
add('sql', 'Experiment analysis', 3, 105, 'How would you investigate a conversion drop that coincided with a tracking release?',
  ['denominator|eligible|definition', 'segment|device|version', 'event|events|instrumentation|logging', 'orders|independent|reconcile'],
  'I freeze the conversion definition and confirm the eligible denominator. I segment the funnel by device and version around the release, inspect missing or duplicate events and reconcile completions with an independent orders table.');
add('sql', 'Cohorts', 3, 105, 'How would you measure month-one retention while avoiding incomplete cohorts?',
  ['cohort|signup month', 'distinct|one row|deduplicate', 'following month|next month|month one', 'complete|mature|cutoff'],
  'I assign each user a signup month cohort and count distinct users active in the following month. I divide by the full signup cohort, keeping inactive users in the denominator, and exclude cohorts without a complete observation window.');
add('sql', 'CTEs', 3, 105, 'How would you traverse an employee hierarchy and guard against circular reporting lines?',
  ['recursive CTE|recursion|recursive query', 'anchor|root|base case', 'path|visited|cycle', 'depth|limit|termination'],
  'A recursive CTE starts with an anchor row for the root and joins each level to its direct reports. I carry a path of visited IDs to reject a cycle and add a depth limit. I audit unreachable nodes separately.');

add('de', 'ETL', 1, 75, 'What changes when a pipeline moves from ETL to ELT, and when would you prefer each?',
  ['extract|source', 'before loading|before load|before storage', 'warehouse|after loading|target', 'privacy|sensitive|scale|compute'],
  'Both extract from the source. ETL transforms before loading, useful when sensitive fields must be masked first. ELT loads raw data into a protected warehouse and transforms it there, taking advantage of scalable compute and reusable raw history.');
add('de', 'Warehousing', 1, 75, 'What makes a warehouse different from a transactional database for order reporting?',
  ['transactions|writes|OLTP', 'analytics|scans|aggregations', 'history|historical|time', 'isolate|separate|workloads'],
  'A transactional database serves short reads and writes for individual orders. A warehouse supports scans and aggregations across historical data from multiple sources. Separate workloads isolate reporting demand from checkout latency.');
add('de', 'File formats', 1, 60, 'Why might you convert large CSV exports to Parquet for repeated analytical queries?',
  ['columnar|column oriented|columns', 'compression|compressed|compresses', 'schema|types|typed', 'scan|read less|pruning'],
  'Parquet is columnar, so a query can scan only the columns it needs. Similar values improve compression, and the stored schema preserves types. Row group statistics can also help skip ranges that cannot match a filter.');
add('de', 'Snowflake', 1, 75, 'In Snowflake, what does a virtual warehouse do, and what happens to the data when it suspends?',
  ['compute|processing|query execution', 'storage|persist|stored', 'suspend|idle|auto.resume', 'credits|credit|costs?|billing'],
  'A virtual warehouse supplies compute for queries and loading. Storage is separate, so persisted data remains available when compute suspends. I use auto-suspend to control idle credit costs and auto-resume for new queries.');
add('de', 'Data quality', 1, 60, 'Which checks would you run before publishing a daily orders table?',
  ['freshness|arrival|late', 'unique|duplicate|uniqueness', 'nulls|missing|null', 'reconcile|total|volume'],
  'I check freshness and volume, ensure order IDs are unique, and flag nulls in required columns. I reconcile the order count and total value to the source and block publication on critical failures.');
add('de', 'Incremental loading', 2, 90, 'How would you load only changed records without missing updates that arrive late?',
  ['watermark|high.water|checkpoint', 'overlap|lookback|late', 'MERGE|upsert|deduplicate', 'success|commit|atomic'],
  'I keep a committed watermark on the update timestamp and reread a lookback window for late data. I deduplicate by key and version, then MERGE into the target. I advance the watermark only after a successful commit.');
add('de', 'ETL', 2, 90, 'A worker crashes halfway through a batch. How would you make the retry safe?',
  ['idempotent|same result|safe retry', 'batch ID|stable key|run ID', 'staging|stage|temporary', 'transaction|atomic|upsert|MERGE'],
  'I make the load idempotent by using a stable batch ID and business keys. I write into staging, validate counts and use a transaction to MERGE and mark the batch complete. Retrying the same input produces the same result.');
add('de', 'Dimensional modelling', 2, 90, 'How would you preserve a customer’s previous region for historical sales after a move?',
  ['type 2|SCD2|new version', 'surrogate key|version key', 'effective|valid from|start date', 'expire|end date|valid to'],
  'I use a slowly changing dimension of type 2. I expire the old row and insert a new version with a new surrogate key and effective date. Sales resolve the key valid at the sale timestamp using non-overlapping date ranges.');
add('de', 'Orchestration', 2, 75, 'How would you stop a downstream dashboard refresh from running on incomplete upstream data?',
  ['dependency|dependencies|upstream', 'sensor|ready marker|manifest', 'quality|validate|checks', 'alert|retry|timeout'],
  'I define explicit upstream dependencies and wait for a ready marker or manifest instead of a clock time. I run quality checks before publishing the partition and trigger the dashboard only on success, with a timeout and alert for late arrivals.');
add('de', 'Snowflake', 2, 90, 'Snowflake costs jump overnight. How would you identify the source and reduce waste?',
  ['query history|metering|usage', 'warehouse|workload', 'auto.suspend|idle|size', 'monitor|budget|credits'],
  'I compare warehouse metering with query history by time and workload. I look for idle periods, oversized compute and repeated scans. I tune the queries, adjust size and auto-suspend, then monitor credits and workload latency.');
add('de', 'Schema evolution', 2, 90, 'A supplier starts sending a string where you expected an integer. How should the pipeline respond?',
  ['contract|schema|type check', 'quarantine|reject|dead.letter', 'raw|original|replay', 'alert|notify|version'],
  'I validate the schema at ingestion, keep the raw payload and quarantine incompatible records with their error reason. I alert the owner and agree on a versioned contract or safe conversion before replaying records and reconciling counts.');
add('de', 'Streaming', 3, 105, 'What is the difference between event time and processing time, and how would you handle out-of-order data?',
  ['event time|occurred|generated', 'processing time|arrival|processed', 'watermark|allowed lateness', 'window|correction|late events'],
  'Event time is when an action occurred and processing time is when the pipeline handles it. I aggregate by event-time window, use a watermark with allowed lateness and define a correction path for late events beyond that threshold.');
add('de', 'Change data capture', 3, 105, 'How would you replicate source changes into a warehouse while handling deletes and replays?',
  ['log|CDC|change stream', 'offset|sequence|position', 'delete|tombstone|deletes', 'idempotent|MERGE|deduplicate'],
  'I capture inserts, updates and deletes from the transaction log and order changes by source position. I deduplicate replays, MERGE newer versions and apply delete events or tombstones. I save the offset only after the target commit.');
add('de', 'Backfills', 3, 105, 'How would you backfill a year of corrected data while the daily pipeline continues to run?',
  ['partitions|chunks|batches', 'isolate|separate|staging', 'reconcile|check|validate', 'swap|atomic|rollback'],
  'I pin a transformation version, split the year into partitions and isolate backfill compute. I write to staging, reconcile totals and check for overlap with live writes. I publish each partition with an atomic swap and retain a rollback copy.');
add('de', 'Performance', 3, 105, 'A distributed join has one task running long after all the others finish. What would you investigate?',
  ['skew|hot key|uneven', 'shuffle|partition sizes|task metrics', 'broadcast|salt|salting|pre.aggregate', 'compare|verify|measure'],
  'I compare task metrics and shuffle sizes and inspect join-key frequencies for skew. I might broadcast a small lookup, pre-aggregate or salt a hot key while replicating its matching rows. I verify output counts and measure the new runtime.');
add('de', 'Snowflake', 3, 105, 'A large Snowflake table is scanned almost entirely for a narrow date filter. How would you improve pruning?',
  ['micro.partitions|partition metadata', 'query profile|partitions scanned', 'filter|predicate|cast', 'clustering|cluster key|reclustering'],
  'I check partitions scanned in the query profile. Snowflake uses micro-partition metadata to skip ranges. I simplify the date predicate, inspect overlap and evaluate clustering by a frequent filter only if scan savings justify maintenance costs.');

add('hr', 'Teamwork', 1, 90, 'Tell me about a time you helped a teammate who was stuck on a task.',
  ['shared goal|goal|deadline|needed', 'listen|asked|listened', 'pairing|worked together|paired|explained', 'outcome|finished|result|learned'],
  'Describe when a teammate was blocked and the shared goal. Explain what you asked to understand the issue, how you paired on a small example and what the teammate could do independently as a result.');
add('hr', 'Learning', 1, 90, 'Describe a time you had to learn a new tool quickly. How did you know you were ready to use it?',
  ['deadline|needed|goal', 'practice|practised|tutorial|prototype', 'validation|checked|compared|tested', 'result|delivered|feedback'],
  'Set out the task and deadline. Name the skill gap, how you used a tutorial and a practice exercise, and how you checked your work against a trusted result. Close with the feedback you received.');
add('hr', 'Ownership', 1, 90, 'Tell me about a mistake you found in your own work. What did you do next?',
  ['impact|affected|risk', 'disclosure|told|informed|notified', 'correction|fixed|corrected|reran', 'prevention|check|test|prevent'],
  'Explain when you noticed the mistake, what was affected and who needed to know. Describe how you informed them, corrected and verified the output, then added a check to prevent a repeat. Give the actual outcome.');
add('hr', 'Communication', 1, 90, 'Give an example of explaining a complex idea to someone new to the subject.',
  ['audience|stakeholder|decision', 'plain language|analogy|simple|jargon', 'visual|chart|example', 'understanding|feedback|agreed|result'],
  'Describe the decision the audience needed to make. Explain how you used plain language and one example to show the idea and its limits. Say how you checked understanding and what changed as a result.');
add('hr', 'Feedback', 1, 90, 'Tell me about a piece of critical feedback that changed how you worked.',
  ['feedback|criticism|review', 'clarification|asked|listened', 'change|changed|implemented|adjusted', 'result|improved|followed up'],
  'Describe the work and the feedback without blaming anyone. Explain what you asked to clarify the concern, the specific change you made, and how you followed up to see whether the result improved.');
add('hr', 'Prioritisation', 2, 105, 'Describe a time two stakeholders needed different tasks completed by the same deadline. How did you choose?',
  ['competing requests|deadline|both teams', 'impact|urgency|risk', 'trade-off|agreed|negotiated|communicated', 'delivery|delivered|result|outcome'],
  'Set the context of the competing requests and your deadline. Explain how you compared impact and urgency, negotiated a smaller first delivery and agreed on timing. Close with the outcome for both teams.');
add('hr', 'Conflict', 2, 105, 'Tell me about a disagreement over what counts as success. How was it resolved?',
  ['definitions|formula|disagreement', 'example|sample|evidence', 'alignment|agreed|consensus', 'document|documented|adoption|result'],
  'Name the two definitions and why the difference mattered. Walk through a sample where they disagreed. Explain how you brought the owners together, agreed on one rule and documented it. Share the effect on future decisions.');
add('hr', 'Ambiguity', 2, 105, 'Tell me about turning a vague request into a useful result.',
  ['decision|clarified|asked', 'success criteria|metric|goal', 'prototype|mockup|iteration|draft', 'adoption|used|feedback|outcome'],
  'State the vague request and the decision behind it. Describe how you agreed on a metric and success criteria, tested a prototype and used feedback to refine it. Give a real example of how the work was used.');
add('hr', 'Integrity', 2, 105, 'Tell me about a time your findings challenged what a stakeholder expected. How did you handle it?',
  ['expectation|expected|assumption', 'validation|checked|verified', 'evidence|uncertainty|limitations', 'decision|follow.up|result'],
  'Describe the expectation and the decision at stake. Explain how you checked the data and tested another explanation. Present the evidence and uncertainty respectfully, then share the actual decision or follow-up.');
add('hr', 'Initiative', 2, 105, 'Describe a repetitive task you improved without being asked. How did you judge whether the change helped?',
  ['baseline|manual|before', 'automation|automated|simplified|script', 'checked|tested|verified|validated', 'time saved|errors|impact|result'],
  'Give the manual baseline and explain why it mattered. Describe what you automated and how you tested the new output against previous runs. Report observed time saved or errors avoided only if you measured them.');
add('hr', 'Resilience', 2, 105, 'Tell me about a project that went off track. How did you recover and reset expectations?',
  ['blocker|risk|delay', 'ownership|responsible|owned|I took', 'plan|scope|communicated', 'outcome|lesson|learned|delivered'],
  'Explain the original commitment, the blocker and the risk. Identify the part you owned. Describe how you revised the plan, communicated trade-offs and tracked recovery. End with what was delivered and a lesson.');
add('hr', 'Leadership', 3, 120, 'Describe a time you influenced a team to adopt a quality standard without formal authority.',
  ['resistance|concern|pain|objections', 'pilot|prototype|trial', 'buy-in|agreement|champion|support', 'adoption|measure|outcome'],
  'Explain the recurring pain and resistance to change. Describe how you listened to concerns, recruited a champion and ran a small pilot. State how you gained agreement and what evidence showed adoption or remaining gaps.');
add('hr', 'Decision making', 3, 120, 'Tell me about a high-impact recommendation you made with incomplete data.',
  ['decision|stakes|risk', 'assumptions|uncertainty|gaps', 'scenarios|sensitivity|range|alternatives', 'monitor|follow.up|outcome|result'],
  'Describe the decision, deadline and risk. Separate observations from assumptions and explain how scenarios changed your recommendation. State the safeguards you proposed, what you monitored and the actual outcome.');
add('hr', 'Mentoring', 3, 120, 'Tell me how you helped someone grow from following instructions to owning a project.',
  ['skill gap|goal|baseline', 'coaching|mentored|paired|feedback', 'ownership|delegated|independent', 'progress|outcome|result'],
  'Set the initial skill gap and goal. Explain how you paired on one task, delegated the next decision and gave feedback. Describe how you reduced support as ownership grew and give concrete evidence of progress.');
add('hr', 'Stakeholder management', 3, 120, 'Describe a time you pushed back on a request that would have produced a misleading report.',
  ['risk|misleading|bias', 'evidence|example|demonstrated', 'alternative|proposed|instead', 'decision|agreed|outcome'],
  'Explain the request and the risk of bias. Describe the example you used to demonstrate the issue and the alternative you proposed to meet the same need. Say what the stakeholder agreed to and the outcome.');
add('hr', 'Accountability', 3, 120, 'Walk me through an incident you managed from discovery to prevention.',
  ['impact|severity|scope', 'containment|paused|rollback|stopped', 'communication|updated|notified', 'root cause|prevention|monitoring|postmortem'],
  'Describe the incident and impact, then your specific responsibility. Explain how you paused the affected work, notified affected users and verified recovery. End with the root cause, prevention work and evidence that monitoring improved.');

// Common behavioural questions. The original sixteen retain their review IDs.
add('hr','Adaptability',1,90,'Tell me about a time a plan changed at the last minute. How did you adapt?',
  ['change|changed|unexpected','priority|priorities|urgent','updated|informed|told','outcome|result|finished'],
  'Explain the unexpected change, which priority you protected and why. Say who you updated, what you did first and how you judged the outcome.');
add('hr','Inclusion',2,105,'When have you made it easier for someone to contribute to a group?',
  ['barrier|excluded|quiet','invited|asked|listened','participation|contribution|result'],
  'Describe the barrier you noticed and how you asked what would help. Explain one adjustment and the difference it made to participation.');
add('hr','Service',1,90,'Tell me about a time you helped someone who was frustrated.',
  ['listened|heard|asked','options|choices|solution','followed up|resolved|outcome'],
  'Explain what the person needed, how you listened and which options you offered. Describe the agreed next step and how you followed up.');
add('hr','Values',2,105,'When did you have to choose between a faster option and doing something properly?',
  ['pressure|deadline|urgent','risk|standard|quality','alternative|decision|chose','result|effect|outcome'],
  'Set out the deadline and the risk of taking a shortcut. Explain the alternative you chose, how you explained the cost and the result.');
add('hr','Learning',1,90,'Describe an occasion when asking for help changed the outcome of a task.',
  ['obstacle|stuck|blocked','tried|attempted|tested','asked|consulted|guidance','learned|result|improved'],
  'Name the obstacle and what you tried independently. Explain whom you asked, why you chose them and how you applied what you learned.');
add('hr','Delegation',3,120,'Tell me about entrusting an important task to someone else. How did you support them?',
  ['responsibility|scope|ownership','agreed|expectations|deadline','check.ins|support|coaching','outcome|result|delivered'],
  'Outline the responsibility, why the person was ready and what you agreed on. Describe check-ins that preserved ownership and the final outcome.');
add('hr','Collaboration',2,105,'Give an example of working with someone whose approach was very different from yours.',
  ['difference|different|disagreed','shared goal|objective|agreed','adapted|changed|compromise','outcome|result|achieved'],
  'Explain the difference without judging either style. Name a shared goal, how you adapted your way of working and the outcome for both people.');
add('hr','Judgement',3,120,'Tell me about a difficult decision you later reconsidered.',
  ['assumption|reason|evidence','new information|feedback|changed','revised|adjusted|reversed','effect|result|lesson'],
  'Describe your original assumption and the new information that challenged it. Explain what you revised, who needed to know and the effect.');
add('hr','Organisation',1,90,'Tell me about preparing for an important event, shift or deadline.',
  ['goal|deadline|target','plan|checklist|schedule','contingency|backup|risk','result|outcome|finished'],
  'Give the deadline, then walk through the checklist you made. Explain a risk you planned for, your backup and how you confirmed the result.');
add('hr','Trust',3,120,'When have you had to rebuild trust after a commitment was missed?',
  ['impact|effect|consequence','acknowledged|apologised|apologized|owned','commitment|agreed|plan','evidence|feedback|result'],
  'Describe the impact you acknowledged and the new commitment you agreed to. Share what you did consistently and the evidence that trust changed.');

// Role-agnostic practice for any occupation.
add('generic','Priorities',1,75,'Two urgent requests arrive at once. What would you do in the first ten minutes?',
  ['deadline|timing|urgent','impact|risk|consequence','communicate|update|tell'],
  'I would confirm each deadline and the impact of delay, handle the higher risk first and update both people on timing.');
add('generic','Quality',1,75,'How would you check a piece of work before handing it over?',
  ['requirements|criteria|brief','checklist|review|test','exceptions|risks|limitations'],
  'I would compare it with the requirements, run a short checklist on common mistakes and flag any exceptions for the next person.');
add('generic','Problem solving',2,90,'A recurring problem disappears whenever you investigate. What would you try?',
  ['record|log|document','pattern|conditions|compare','test|reproduce|verify'],
  'I would record the conditions when it happens, compare them with successful runs and test one suspected factor at a time.');
add('generic','Handover',1,75,'What information does a colleague need to take over unfinished work?',
  ['status|progress|completed','risk|blockers?|issues','next step|owner|deadline'],
  'I would give the goal and current status, highlight the biggest risk and name an owner and deadline for the next step.');
add('generic','Learning',1,75,'How would you get up to speed on an unfamiliar procedure?',
  ['guidance|instructions|mentor','practice|practise|try','feedback|check|review'],
  'I would read the current instructions, observe an experienced colleague, practise in a safe setting and ask for feedback before working independently.');
add('generic','Judgement',2,90,'A request falls outside your authority. How would you handle it?',
  ['limits|scope|authority','escalate|supervisor|approval','update|expectations|follow up'],
  'I would explain my limits, find the person with authority, escalate with the relevant facts and update the requester when I know more.');
add('generic','Communication',1,75,'How would you explain a complicated process to a beginner?',
  ['purpose|goal|why','example|analogy|demonstration','understanding|repeat|check'],
  'I would start with the purpose, show one short example in plain language and check understanding by asking them to try a step.');
add('generic','Planning',2,90,'What would you clarify before estimating how long an unfamiliar task will take?',
  ['scope|requirements|deliverable','dependencies|resources|constraints','range|buffer|uncertainty'],
  'I would confirm scope and dependencies, compare a similar task and give a range that accounts for uncertainty about resources.');
add('generic','Improvement',2,90,'How would you decide whether to keep a change to a daily routine?',
  ['baseline|before','trial|pilot|experiment','compare|measure|feedback'],
  'I would record a baseline for effort and mistakes, run a short trial and compare both measures alongside feedback from the people doing the work.');
add('generic','Safety',2,90,'You notice a possible hazard just before a deadline. What takes priority?',
  ['protect|stop|pause','report|notify|escalate','verify|clearance|safe'],
  'I would pause affected work to protect people, report the concern through the agreed channel and verify clearance before resuming.');
add('generic','Confidentiality',2,90,'A colleague asks for sensitive information. How do you decide what to share?',
  ['purpose|need','permission|access|authori[sz]ation','minimum|secure|approved channel'],
  'I would establish the purpose, check permission and share only the minimum necessary through an approved channel. If unclear, I would ask the owner first.');
add('generic','Trade-offs',3,105,'How would you respond if the resources for a commitment were cut in half?',
  ['essential|priorities|scope','trade.off|risk|options','agree|approval|negotiate'],
  'I would identify essential outcomes, show the risk of cutting each remaining task and agree on a reduced scope or a revised deadline.');
add('generic','Standards',3,105,'How would you make sure a new standard works for people across several teams?',
  ['consult|input|listen','pilot|trial|test','monitor|feedback|measure'],
  'I would consult people doing the work, pilot a draft with two different teams and monitor errors and feedback before wider adoption.');
add('generic','Decision making',3,105,'How would you choose between two proposals with equally strong supporters?',
  ['criteria|objective|goal','evidence|test|compare','decision|explain|document'],
  'I would agree on criteria before comparing the options, test the most uncertain assumption, then document the decision and when to revisit it.');
add('generic','Continuity',3,105,'A critical process depends on one person. How would you reduce that risk?',
  ['document|guide|checklist','backup|train|shadow','rehearse|test|verify'],
  'I would document the key decisions, train a backup through shadowing and rehearse a handover to verify that gaps have been closed.');

add('software','Debugging',1,75,'A feature works locally but fails in production. Where do you start?',
  ['reproduce|replicate','logs|trace|errors','configuration|environment|versions'],
  'I would reproduce the failing request with safe inputs, inspect logs around its timestamp and compare configuration and dependency versions across environments.');
add('software','Testing',1,75,'Which tests would you write for a function that calculates a discount?',
  ['expected|normal|valid','boundary|threshold|edge','invalid|negative|rounding'],
  'I would check a normal purchase against an expected total, test each threshold on both sides, and cover negative inputs and currency rounding.');
add('software','API design',2,90,'A client may retry an order request after a timeout. How do you avoid duplicate orders?',
  ['idempotency|unique key','transaction|atomic|unique constraint','original|stored response|same result'],
  'I would accept an idempotency key, use a unique constraint in the order transaction and return the original result for a matching retry.');
add('software','Performance',2,90,'An endpoint has become slow for a few users. How would you investigate?',
  ['latency|percentiles|p95','trace|profile|timings','compare|verify|measure'],
  'I would break down latency by request size and user segment, trace a slow request to isolate the bottleneck and compare tail timings after a targeted change.');
add('software','Deployment',3,105,'How would you roll out a breaking change to a widely used interface?',
  ['version|compatibility|compatible','migration|deprecation|transition','monitor|rollback|usage'],
  'I would introduce a compatible version alongside the old one, publish a migration guide and monitor usage and errors before retiring the old interface.');
add('software','Reliability',3,105,'What should happen when a nonessential downstream service becomes unreliable?',
  ['timeout|deadline','circuit breaker|backoff|bounded retries','fallback|degrade|cached'],
  'I would set a short timeout, use a circuit breaker to limit repeated failures and provide a safe fallback while monitoring recovery.');

add('sales','Discovery',1,75,'How would you open a first conversation with a prospective buyer?',
  ['research|context|background','open questions|ask|discovery','next step|follow.up|meeting'],
  'I would research the buyer’s priorities, ask open questions about the current process and agree on a next step only if there is a clear fit.');
add('sales','Qualification',1,75,'What would make you qualify or disqualify a new lead?',
  ['need|problem|fit','budget|funding|cost','authority|decision maker|timeline'],
  'I would confirm a real need, check the available budget and identify the decision maker and timeline. I would nurture a good fit with no current funding.');
add('sales','Objections',2,90,'A prospect says a competitor is cheaper. How do you respond?',
  ['clarify|ask|understand','value|outcome|benefit','comparison|compare|evidence'],
  'I would clarify what the competing quote includes, compare costs on the same terms and show evidence of value tied to the buyer’s stated outcome.');
add('sales','Pipeline',2,90,'A promising opportunity has gone quiet. What do you do next?',
  ['review|history|last contact','relevant|value|reason','date|next step|close'],
  'I would review the last contact, send a relevant update tied to the buyer’s concern and propose a date to reconnect or close the opportunity.');
add('sales','Forecasting',3,105,'How would you defend your quarterly sales forecast to a sceptical manager?',
  ['stage|pipeline','conversion|win rate|probability','risk|range|scenario'],
  'I would show the pipeline by stage, apply historical conversion rates and explain the risk and timing of large deals with a forecast range.');
add('sales','Negotiation',3,105,'A buyer requests a large discount before signing. How do you protect the deal and margin?',
  ['constraint|budget|reason','trade.off|volume|term','margin|approval|limits'],
  'I would ask about the budget constraint, explore a longer term or volume commitment in exchange and check margin and approval limits before offering terms.');

add('support','Troubleshooting',1,75,'A customer says “it stopped working.” What do you ask first?',
  ['expected|goal|trying','steps|reproduce|when','error|message|screenshot'],
  'I would ask what they expected, when it last worked and the steps that led to the issue, then request the exact error message without personal details.');
add('support','De-escalation',1,75,'A customer is upset after repeating their story twice. How would you respond?',
  ['acknowledge|apologise|apologize','summarise|summarize|recap','update|timeline|next step'],
  'I would acknowledge their frustration, recap what I can see in the ticket and commit to a specific next step and update time.');
add('support','Triage',2,90,'How would you prioritise five tickets that all say urgent?',
  ['impact|affected','severity|workaround|blocked','sla|deadline|response time'],
  'I would assess impact by affected users and severity by whether work is blocked, check each response time commitment and acknowledge all five tickets.');
add('support','Escalation',2,90,'What goes into a useful escalation when you cannot resolve a ticket?',
  ['steps|reproduce','evidence|logs|errors','owner|update|follow.up'],
  'I would include reproduction steps, sanitised logs and attempted fixes, confirm an owner for the investigation and schedule the next customer update.');
add('support','Service quality',3,105,'Response times are improving while customer satisfaction falls. How would you investigate?',
  ['segment|channel|group','resolution|reopened|repeat','feedback|review|sample'],
  'I would segment tickets by channel and complexity, check reopened cases and resolution times and review feedback for signs that replies are being rushed.');
add('support','Knowledge base',3,105,'How would you reduce recurring tickets without making it harder to reach an agent?',
  ['pattern|common|volume','guide|article|self.service','measure|feedback|resolution'],
  'I would identify a common issue by volume, test a short guide with customers, retain a visible contact option and measure repeat requests and resolution.');

add('marketing','Audience',1,75,'How would you define the audience for a new local service?',
  ['need|problem|demand','interviews|research|survey','segment|group|persona'],
  'I would identify the need the service meets, run short interviews with potential customers and choose a reachable segment with a common buying trigger.');
add('marketing','Content',1,75,'What belongs in a brief for a campaign landing page?',
  ['audience|reader','benefit|promise|value','action|conversion|sign.up'],
  'I would describe the audience and their main concern, state one benefit backed by proof and define the desired action and conversion measure.');
add('marketing','Experimentation',2,90,'How would you test whether a new email subject line works better?',
  ['random|split','control|constant|same','metric|clicks|conversion'],
  'I would use a random split, keep the message and send time constant and compare the agreed conversion metric after a planned sample size.');
add('marketing','Search intent',2,90,'A page attracts search traffic but almost no enquiries. What would you check?',
  ['intent|queries|keywords','offer|message|relevance','form|friction|tracking'],
  'I would compare search queries with the offer, check that the message matches visitor intent and test the enquiry form and tracking on mobile.');
add('marketing','Attribution',3,105,'Two channels claim credit for the same purchases. How do you allocate the next budget?',
  ['deduplicate|order IDs|overlap','incremental|holdout|lift','margin|profit|cost'],
  'I would deduplicate purchases using order IDs, estimate incremental lift with a holdout and compare additional margin against cost for each channel.');
add('marketing','Retention',3,105,'A campaign brings in many first-time buyers who never return. How would you investigate?',
  ['cohort|segment','repeat|retention','feedback|survey|interviews'],
  'I would compare repeat purchase rates by acquisition cohort over the same period, then use feedback to separate a poor fit from an onboarding problem.');

add('finance','Reconciliation',1,75,'A bank statement and cash ledger disagree. How would you reconcile them?',
  ['match|compare','timing|outstanding|deposits in transit','entries|adjustments|document'],
  'I would match transactions, separate outstanding payments and timing differences from errors, and document supported adjustments for review.');
add('finance','Payables',1,75,'How would you check an invoice before releasing it for payment?',
  ['purchase order|order number','receipt|delivery|received','duplicate|approval|authorisation'],
  'I would match the invoice to the purchase order and receipt, check quantities and prices, rule out a duplicate and confirm payment approval.');
add('finance','Accruals',2,90,'A service was received this month and will be invoiced next month. How do you handle the close?',
  ['expense|cost','accrual|liability|accrue','reverse|reconcile|clear'],
  'I would estimate the expense from the agreement, record an accrual for the current period and reconcile or reverse it when the invoice arrives.');
add('finance','Variance analysis',2,90,'How would you explain an unexpected rise in operating costs?',
  ['budget|baseline','price|rate|volume','one.off|recurring|forecast'],
  'I would check the budget baseline, separate price and volume effects and identify one-off items before revising the forecast for recurring changes.');
add('finance','Controls',3,105,'How would you reduce the risk of incorrect supplier payment details?',
  ['independent|separate|segregation','verify|callback|known contact','audit|log|review'],
  'I would verify changes through a known contact, require independent approval and review an audit log of changes before a payment run.');
add('finance','Cash flow',3,105,'A profitable business is short of cash. Where would you look first?',
  ['receivables|collections','inventory|stock','payables|payment terms|capital spending'],
  'I would reconcile profit to cash, check overdue receivables and inventory growth, then compare payment terms on payables with collection timing.');

add('healthcare','Handover',1,75,'What makes a shift handover safe and useful for the incoming team?',
  ['situation|status|SBAR','risks|concerns|changes','confirm|read back|questions'],
  'I would use the agreed handover format to describe current status, recent changes and risks, then confirm who owns each outstanding task.');
add('healthcare','Patient education',1,75,'How would you check that a patient understands their discharge instructions?',
  ['plain language|simple|jargon','teach.back|own words|repeat','clarify|questions|understanding'],
  'I would explain the approved plan in plain language, invite questions and ask for a summary in their own words so I can clarify misunderstandings.');
add('healthcare','Escalation',2,90,'You notice a change in a patient’s condition during a busy shift. How do you communicate it?',
  ['observations|changes|assessment','escalate|notify|protocol','document|record|confirm'],
  'I would follow the local escalation protocol, report the change and relevant observations promptly, confirm the response and document the handover.');
add('healthcare','Confidentiality',2,90,'A relative asks for a patient update in a busy corridor. What would you do?',
  ['privacy|private','consent|permission|authorisation','policy|team|supervisor'],
  'I would protect privacy, check identity and patient consent according to policy, and involve the appropriate care team member in a private discussion.');
add('healthcare','Team coordination',3,105,'How would you coordinate a shift when staff availability changes unexpectedly?',
  ['acuity|needs|priority','competence|scope|skills','escalate|supervisor|reassess'],
  'I would review patient needs, match duties to competence and scope, escalate uncovered risks to the shift lead and reassess the plan as conditions change.');
add('healthcare','Quality improvement',3,105,'How would you investigate recurring omissions in handover notes?',
  ['audit|sample|review','workflow|barrier|cause','pilot|measure|recheck'],
  'I would audit a sample against the agreed standard, ask staff about workflow barriers, pilot a revised prompt and measure omissions again.');

add('teaching','Lesson planning',1,75,'How do you turn a learning objective into a single lesson?',
  ['objective|goal','activity|practice|model','check|assessment|exit ticket'],
  'I would define an observable objective, model the skill, plan guided practice and use an exit ticket to check whether pupils could apply it independently.');
add('teaching','Engagement',1,75,'Only the same few students answer questions. How would you involve the whole class?',
  ['thinking time|wait time|pause','pairs|small groups|partner','responses|check|participation'],
  'I would allow thinking time, let pupils rehearse in pairs and collect short written responses to check participation beyond the usual volunteers.');
add('teaching','Differentiation',2,90,'How would you teach a class with very different levels of prior knowledge?',
  ['prior knowledge|diagnostic|starting points','scaffolding|support|prompts','extension|challenge|stretch'],
  'I would use a diagnostic task to identify starting points, offer prompts for those needing support and prepare an extension using the same core idea.');
add('teaching','Assessment',2,90,'Several students make the same mistake on a quiz. What happens next?',
  ['misconception|pattern','reteach|model|example','reassess|check|new question'],
  'I would inspect their reasoning for a shared misconception, reteach with a contrasting example and check transfer with a new question.');
add('teaching','Family communication',3,105,'How would you handle a difficult conversation with a parent about progress?',
  ['listen|concerns','evidence|examples|work samples','plan|follow.up|review'],
  'I would listen to their concerns, share specific work samples and strengths, then agree on a support plan and a date to review progress together.');
add('teaching','Curriculum',3,105,'How would you evaluate a new unit across several classes?',
  ['baseline|starting point','common assessment|same criteria|rubric','feedback|adjust|revise'],
  'I would establish a baseline, compare work using the same criteria and gather teacher and student feedback before deciding what to revise.');

add('design','Discovery',1,75,'How do you find out what people need before sketching a solution?',
  ['users|participants','observe|interviews|research','patterns|needs|pain points'],
  'I would recruit relevant users, observe the task and ask about recent experiences. I would group pain points into patterns and verify them with participants.');
add('design','Wireframing',1,75,'When would you choose a rough wireframe over a polished prototype?',
  ['layout|flow|structure','feedback|test','iterate|quickly|cost'],
  'I use a wireframe to test structure and flow early. It invites feedback on the task and lets me iterate quickly before investing in visual detail.');
add('design','Usability',2,90,'How would you test whether people can complete a new checkout flow?',
  ['task|scenario','observe|unprompted|without help','completion|errors|success'],
  'I would give representative participants a realistic task, observe without prompting and record completion, errors and points of hesitation.');
add('design','Accessibility',2,90,'What would you check before handing a form design to engineering?',
  ['labels|instructions','keyboard|focus','contrast|errors|colour'],
  'I would specify persistent labels and clear errors, document keyboard focus order and confirm contrast and cues that work without colour.');
add('design','Design systems',3,105,'A team needs a variation of a shared component. How do you decide whether to add it?',
  ['use case|need','reuse|existing|patterns','document|test|maintain'],
  'I would verify the use case, look for reuse across existing patterns and test the smallest extension. I would document when to choose it and who will maintain it.');
add('design','Product judgement',3,105,'A redesign increases sign-ups but users struggle later. What would you do?',
  ['retention|activation|downstream','research|observe|interviews','experiment|test|rollback'],
  'I would compare downstream activation by cohort, observe where new users struggle and test a clearer entry flow against both sign-ups and retention.');

add('engineering','Requirements',1,75,'What would you clarify before choosing a material for a load-bearing component?',
  ['loads|forces','environment|corrosion|temperature','standards|safety|specification'],
  'I would confirm expected loads and the service environment, identify applicable standards and review performance and safety requirements with the responsible engineer.');
add('engineering','Drawings',1,75,'How would you check that a drawing is ready for fabrication or construction?',
  ['dimensions|units','tolerances|clearance','revision|approval|sign.off'],
  'I would verify units and dimensions, check tolerances and interfaces against mating parts and confirm revision and approval status before release.');
add('engineering','Inspection',2,90,'A measured dimension is outside tolerance. What steps would you take before accepting the work?',
  ['calibration|measurement|recheck','isolate|hold|quarantine','document|approval|disposition'],
  'I would hold the affected work, recheck the measurement and calibration, document the deviation and obtain an authorised disposition before release.');
add('engineering','Failure analysis',2,90,'A component shows unexpected cracking during inspection. How would you approach the investigation?',
  ['safety|secure|isolate','evidence|history|records','cause|test|analysis'],
  'I would follow site safety procedures, preserve the evidence and review load and inspection history with qualified colleagues before agreeing on a test plan.');
add('engineering','Change control',3,105,'A contractor proposes a cheaper substitute material during delivery. How do you assess it?',
  ['specification|requirements','lifecycle|durability|maintenance','approval|review|traceability'],
  'I would compare certified properties against the specification, assess durability and maintenance costs and require formal design review and approval for a change.');
add('engineering','Validation',3,105,'A simulation and a physical test disagree. How do you decide what to investigate first?',
  ['boundary conditions|assumptions','calibration|instrumentation|measurement','sensitivity|repeat|convergence'],
  'I would align loads and boundary conditions, verify instrumentation and calibration and use sensitivity checks and repeat tests to isolate the discrepancy.');

add('recruiting','Intake',1,75,'What would you clarify with a hiring manager before posting a vacancy?',
  ['outcomes|responsibilities','essential|must.have|required','timeline|budget|process'],
  'I would define the expected outcomes, separate essential skills from trainable preferences and agree on budget, interview process and timeline.');
add('recruiting','Candidate experience',1,75,'A hiring decision is delayed. How do you keep candidates informed?',
  ['update|contact','honest|transparent|explain','date|timeline|next step'],
  'I would contact candidates before the promised date, explain the delay honestly without disclosing internal details and set a date for the next update.');
add('recruiting','Screening',2,90,'How do you make a first-round screen consistent across candidates?',
  ['criteria|rubric','same questions|structured|standard','evidence|examples|notes'],
  'I would agree on job-related criteria, ask the same questions with structured probes and record evidence against the rubric before discussing impressions.');
add('recruiting','Sourcing',2,90,'A vacancy attracts few qualified applicants. How would you improve sourcing?',
  ['requirements|job description','channels|outreach|referrals','conversion|measure|qualified'],
  'I would review the job description for unnecessary requirements, test new outreach channels and measure qualified applicants per channel.');
add('recruiting','Debrief',3,105,'Two interviewers give very different ratings to the same candidate. How would you run the debrief?',
  ['independent|individual','evidence|examples','rubric|criteria|calibration'],
  'I would collect independent notes, ask each person for evidence linked to the rubric and identify whether the gap calls for more information or calibration.');
add('recruiting','Workforce planning',3,105,'A team needs to hire several people quickly. How do you estimate recruiting capacity?',
  ['pipeline|funnel','conversion|pass rates','capacity|availability|interview slots'],
  'I would work back from accepted offers using funnel conversion rates, compare required interview slots with availability and flag capacity gaps early.');

add('project','Kickoff',1,75,'What decisions should come out of a project kickoff?',
  ['scope|deliverables','owners|roles','milestones|dates|timeline'],
  'I would confirm scope and success criteria, assign owners for key decisions and agree on milestones, communication and the first review date.');
add('project','Tracking',1,75,'How would you make a weekly status update useful to a sponsor?',
  ['progress|milestone','risks|blockers','decision|action|request'],
  'I would summarise progress against the next milestone, describe risks and their impact and request a specific decision with a deadline.');
add('project','Dependencies',2,90,'Another team expects to miss a dependency date. How do you protect the schedule?',
  ['critical path|impact|slack','resequence|alternative|parallel','communicate|update|escalate'],
  'I would verify the new date, assess impact on the critical path, resequence independent work and update stakeholders on options and remaining risk.');
add('project','Scope control',2,90,'A sponsor requests a substantial addition mid-project. How do you handle the change?',
  ['value|benefit','cost|schedule|impact','approval|agree|decision'],
  'I would clarify the benefit, estimate the impact on cost and schedule and present options for formal approval before updating the plan.');
add('project','Risk management',3,105,'How would you keep a project risk register useful as delivery approaches?',
  ['probability|likelihood','impact|severity','owner|trigger|mitigation'],
  'I would reassess likelihood and impact at each milestone, confirm an owner and a response trigger for major risks and track mitigation actions to closure.');
add('project','Recovery',3,105,'A project is behind schedule and confidence is slipping. How would you rebuild a credible plan?',
  ['root cause|blockers|diagnose','capacity|estimate|scope','milestones|checkpoints|progress'],
  'I would diagnose blockers with the team, estimate remaining scope against actual capacity and agree on short milestones with visible progress checks.');

// Scenario questions with two good answers, so candidates see that there is more than one right approach.
// Keep these after the questions above: IDs come from the order.
function scenario(track, category, difficulty, timeSec, q, keyPoints, modelAnswer, alternate) {
  add(track, category, difficulty, timeSec, q, keyPoints, modelAnswer);
  questions.at(-1).alternate = alternate;
}

scenario('software','Security',2,90,'You discover that an API key was committed to a shared repository last week. What do you do?',
  ['rotate|revoke|replace the key|new key','logs|usage|misuse|audit','history|repository|secret manager|environment variable','prevent|scan|scanning|review'],
  'First I would revoke the key and issue a new one, because removing the commit does not make a leaked key safe. Then I would check the access logs for misuse since the commit and tell the security owner. Finally I would move the secret into a secret manager and add automatic scanning to prevent a repeat.',
  'I would treat the key as already stolen. I would rotate it within minutes, confirm the service still works, then review usage for anything unusual. After that I would clean the repository history if the team agrees, load the value from an environment variable instead, and add a commit check so that the same mistake is blocked.');
scenario('software','Debugging',3,105,'Error rates jump ten minutes after a release. You are on call. Walk me through your next steps.',
  ['roll ?back|revert|feature flag','impact|severity|affected users|customers','logs|metrics|traces|compare','communicate|update|incident channel|status','root cause|review|post.?mortem|test'],
  'First I would check the impact: which users and requests are failing. Because the timing points to the release, I would roll back before looking for the exact cause, and post an update in the incident channel. When the error rate is normal, I would compare logs from both versions, find the root cause and add a test for it.',
  'I would open an incident, state the severity and name one person to communicate with support. If the change is behind a feature flag, I would turn it off, otherwise I would revert the release. Then I would use traces and metrics to confirm recovery. Finally I would hold a blameless review and fix the gap in our release checks.');

scenario('sql','Data quality',2,90,'Your revenue query returns a higher total after you join the payments table. What happened, and how do you fix it?',
  ['duplicate|duplicated|multiplied|fan.?out','one.to.many|several payments|multiple payments|grain','aggregate|group by|sum first|pre.?aggregate','reconcile|check|compare|verify'],
  'The join has probably duplicated order rows, because one order can have several payments. I would first count rows per order before and after the join to confirm it. Then I would aggregate payments to one row per order in a CTE and join that result. Finally I would reconcile the total with the orders table.',
  'This looks like a one-to-many join, so each order amount is repeated for every payment. If I only need to know that a payment exists, I would use EXISTS instead of a join, which cannot create duplicates. If I need payment totals, I would sum them with GROUP BY order first. Then I would compare the total against a known finance figure.');
scenario('bi','Dashboard adoption',2,90,'You built a dashboard that nobody opens after the first week. What would you do?',
  ['ask|talk|interview|users','decision|question|need','usage|views|metrics','simplify|remove|redesign|change','follow up|measure|check again'],
  'First I would look at the usage metrics to see who opened it and which pages they left. Then I would talk to three or four users and ask which decision they need to make each week. I would remove the visuals that do not support that decision and put the key number at the top. After two weeks I would check again whether usage has improved.',
  'I would start with the people, not the visuals. I would sit with one user during their weekly meeting to see what question they answer and where they get the number today. If they need a short email instead, I would change the format and schedule a summary. Then I would follow up after a month and retire the dashboard if views are still low.');
scenario('de','Data quality',3,105,'A pipeline finishes successfully, but yesterday’s table has only half the usual rows. How do you respond?',
  ['source|upstream|file|extract','compare|row count|volume|history','warn|notify|tell|inform|flag','re-?run|reload|backfill|reprocess','alert|automatic check|threshold|monitor'],
  'A green run only means that no step crashed. First I would warn the dashboard owners that yesterday is incomplete. Then I would compare the row count at each stage, starting from the source, to find where the rows disappeared. When the cause is fixed, I would rerun that day safely, and add a volume check that raises an alert when a load is far from normal.',
  'I would check whether the drop is real, for example a public holiday, by comparing with the same weekday in history. If it is not, I would look upstream for a missing file or a late extract, and flag the table as incomplete so that nobody uses it. Then I would backfill the partition and set a row count threshold that stops publishing next time.');

scenario('sales','Objections',2,90,'A prospect likes your product but says, “Call me next quarter.” How do you respond?',
  ['ask|understand|find out|reason','budget|timing|priority|priorities|approval','cost of waiting|impact|value|problem','next step|date|calendar|agree'],
  'I would respect the request but find out the real reason first. I would ask whether it is budget, timing or something that worries them about the product. If the problem is costing them money now, I would show the impact of waiting a quarter. Then I would agree a next step with a date in the calendar, such as a short review with their finance lead.',
  'I would not hear it as a no yet. I would ask, “What will be different next quarter?” The answer tells me whether this is a priority or a polite no. If they are waiting for approval, I would offer a one-page summary of the value that they can share. If it is a no, I would thank them, agree a date to check in and spend my time on stronger deals.');
scenario('sales','Account management',3,105,'Your largest customer tells you they are reviewing other suppliers. What do you do in the first week?',
  ['meet|call|listen|ask','reason|concern|unhappy|why','decision.?makers?|stakeholders?|sponsor','plan|fix|actions|improve','value|results|return'],
  'On the first day I would call my main contact and listen, without defending. I need the reason: price, service or a new decision maker. Then I would meet each stakeholder and collect the results we have delivered. By the end of the week I would present a short plan with owners and dates for the problems they raised, because actions matter more than a discount.',
  'First I would look at our side: open tickets, usage and missed promises, so that I arrive prepared. I would then ask for a meeting that includes the decision makers and ask what a better supplier would do for them. If the concern is service, I would bring in our delivery lead to fix it. I would finish by agreeing how we will measure value over the next ninety days.');

scenario('support','Service recovery',2,90,'You realise you gave a customer the wrong instructions yesterday and they lost some work. How do you handle it?',
  ['contact|call|tell them|reach out','apologi[sz]e|sorry|own','recover|restore|fix|workaround','record|document|update|prevent'],
  'I would contact the customer first, before they have to come back to us. I would apologise, say clearly that my instructions were wrong and ask what was lost. Then I would work with the technical team to restore as much as possible and give a time for my next update. Finally I would record the case and correct the article so that nobody repeats the mistake.',
  'I would own it straight away, because hiding it would cost more trust. Before I call, I would check whether a backup can recover the work, so I can offer a real option. On the call I would say sorry once, explain the fix and stay with them until it works. After that I would tell my team lead and document the correct steps.');
scenario('support','Policy',2,90,'A loyal customer asks for a refund two days after the deadline. What would you do?',
  ['listen|understand|ask|reason','policy|rules|terms','exception|authority|manager|approval','alternative|credit|option','explain|clear|clearly'],
  'First I would ask what happened, because the reason matters. Then I would check the policy and whether I have the authority to make an exception for two days. If I do, I would approve it and note why. If I do not, I would ask my manager with a clear recommendation, suggest store credit as an alternative and tell the customer when they will hear from me.',
  'I would listen first, then look at the account history and the terms before I promise anything. If the rules do not allow a refund, I would say so clearly and kindly, and not hide behind the policy. Then I would offer an alternative such as store credit or an exchange. If many customers miss this deadline, I would also report it to my manager, because the message may be unclear.');

scenario('marketing','Reputation',3,105,'A post from your brand is getting angry comments. What do you do in the first hour?',
  ['read|understand|check|assess','pause|stop|scheduled|hold','approve|legal|manager|leadership|team','respond|reply|apologi[sz]e|statement','monitor|track|watch|review'],
  'First I would read the comments to understand what upset people and whether they are right. I would pause all scheduled posts and paid promotion, because a cheerful advert would make it worse. Then I would tell my manager and agree one honest reply. If we were wrong, we should apologise and say what will change. I would monitor the response and review the approval steps later.',
  'I would assess the size of the problem: a few complaints need personal replies, but a fast-growing story needs a statement. I would hold other content and bring in the legal and support teams, so that everyone gives the same answer. I would respond within the hour, even if only to say that we are looking into it. I would not delete criticism, and I would track how the mood changes.');
scenario('marketing','Budget',2,90,'Your campaign budget is cut by a third halfway through. How do you decide what to keep?',
  ['goal|objective|target','cost per|return|performance|results|data','cut|pause|stop|reduce','reset|agree|expectations|stakeholders|tell'],
  'I would start from the goal, for example qualified leads, and rank each channel by cost per lead so far. Then I would pause the weakest channel completely instead of cutting every channel by a third, because small budgets often stop working. Finally I would show stakeholders the new forecast and agree a lower target.',
  'First I would separate spending we cannot recover from spending we can still stop. For the rest, I would compare recent results and keep the channels closest to a purchase. I would protect a small amount for testing, and use free channels such as email to replace some reach. Then I would tell the sales team what to expect, so that the reduced target surprises nobody.');

scenario('finance','Ethics',3,105,'Your manager asks you to record a sale this month, but the goods ship next month. What do you do?',
  ['control|delivery|shipping terms|earned|recognition|standard','evidence|contract|documents|invoice','explain|discuss|raise|talk','escalate|controller|audit|compliance|refuse','next month|correct period|deferred'],
  'First I would check the contract and shipping documents, because revenue is recorded when control passes to the customer, not when we want it. If that happens next month, the sale belongs in the correct period. I would explain this privately to my manager and offer to show the order as pipeline instead. If the pressure continued, I would refuse and escalate to the controller.',
  'I would not assume bad intent, so I would first ask why it should be this month. There may be shipping terms I do not know about. If the evidence shows that delivery is next month, I would say that I cannot post it and explain the audit risk to both of us. I would keep a record of the discussion and use the compliance channel if I was asked again.');
scenario('finance','Month-end close',2,90,'It is the last day of the close and one department has not sent its figures. How do you handle it?',
  ['contact|call|chase|ask','estimate|accrual|accrue|prior month|budget','material|significant|size','document|note|disclose|flag','adjust|reverse|true.?up|next month'],
  'First I would call the department and ask what they can send now, even a partial figure. If the amount is material, I would tell the controller early. Then I would post an accrual based on purchase orders and the prior month, and document how I calculated it. When the real figures arrive, I would adjust the difference next month.',
  'I would judge how significant the missing figure is, because a small amount should not delay the whole close. For a small amount I would use a reasonable estimate, flag it in the close notes and get approval. For a large one I would chase the budget holder in person. Afterwards I would true up the entry and agree an earlier deadline, so that it does not happen each month.');

scenario('healthcare','Patient safety',3,105,'You realise a patient was given a medicine meant for someone else. What do you do first?',
  ['assess|observe|check the patient|vital signs|monitor','tell|inform|notify|doctor|prescriber|call','record|document|chart','report|incident','honest|open|explain|apologi[sz]e'],
  'The patient comes first. I would assess them, check vital signs and allergies, and call the doctor immediately with the medicine, dose and time. I would follow the instructions given and keep monitoring. Then I would document the facts in the chart, submit an incident report and make sure that the patient is told honestly what happened.',
  'I would stay with the patient and ask a colleague to inform the prescriber and the nurse in charge, so that no time is lost. While we wait I would observe for reactions and check whether the other patient missed a dose. After that I would record what happened, without blame or guesses, and report it through the incident system. An open explanation and an apology to the patient follow our local policy.');
scenario('healthcare','Consent',2,90,'A patient refuses a treatment that the team thinks they need. How do you respond?',
  ['listen|ask|understand|why','explain|information|risks|benefits|options','capacity|understands|right to refuse|decide|choice','inform|tell|team|doctor|escalate','document|record'],
  'First I would ask why and listen, because the reason may be fear, pain or something they were not told. Then I would explain the benefits, risks and other options in plain words and check that the patient understands. An adult who has capacity has the right to refuse. I would inform the doctor, document the conversation and make it clear that they can change their mind.',
  'I would not argue or rush. I would sit down, find out what matters to the patient, and explain the options again, with an interpreter or a family member if they want one. If I was worried about their capacity to decide, I would ask the doctor to assess it. If they still refuse, I would respect the choice, tell the team, agree what care continues and record the discussion.');

scenario('teaching','Classroom management',2,90,'One student keeps disrupting the lesson. What do you do during the lesson and after it?',
  ['calm|quiet|private|privately','expectation|rules?|reminder|choice','reason|cause|why|understand','plan|agree|follow up|support','parents?|family|colleagues?|counsell?or'],
  'During the lesson I would stay calm, move closer and give a quiet reminder of the rule, so that teaching continues and nobody loses face. After it I would talk to the student privately and try to understand the cause, for example work that is too hard. Then we would agree a simple plan. If it continues, I would involve the parents and share what is working with colleagues.',
  'I would keep the correction short and private, and give the student a clear choice with a consequence. I would also praise them when they rejoin the work. Later I would look for a pattern: the time, the task or who sits nearby, because behaviour usually has a reason. I would change one thing, such as the seating, follow up after a week and ask the counsellor for support if needed.');
scenario('teaching','Safeguarding',3,105,'A student tells you something that makes you worry about their safety at home and asks you to keep it secret. What do you do?',
  ['listen|calm|take it seriously','cannot promise|not promise|cannot keep|have to share|must share','report|safeguarding|child protection|designated','record|write down|own words|notes','support|check in|follow up'],
  'I would listen calmly and take it seriously, without asking leading questions. I would explain kindly that I cannot promise to keep it secret, because my job is to keep them safe, and say who I will tell. Then I would write down their own words and report it the same day to the designated safeguarding lead. After that I would check in with the student and keep the details confidential.',
  'First I would thank the student for telling me and stay calm, so they do not regret speaking. I must share it with the child protection lead, so I would be honest about that. I would not investigate or contact the family myself, because that could increase the risk. I would record the time and what was said, report it immediately, and follow the lead on how to support the student.');

scenario('design','Stakeholders',2,90,'A senior leader wants a change that your user research does not support. How do you handle it?',
  ['understand|ask|goal|why','evidence|research|clips?|findings|data','test|prototype|experiment|compare','agree|decision|trade.?offs?|document'],
  'First I would ask what goal is behind the request, because the leader may know a business reason that I do not. Then I would show the evidence in a short form, such as two clips of users who got stuck. If we still disagree, I would suggest a quick prototype test of both versions with an agreed measure. Finally I would document the decision and support it.',
  'I would avoid “users versus leader”. I would restate the goal that we share and offer two or three designs that meet it, with the trade-offs and research findings for each. If the change is easy to reverse, we could release it to a small group as an experiment and compare the results. If it could harm users, I would say so clearly before we agree.');
scenario('design','Constraints',2,90,'Engineering says your design will take six weeks, but you have two. What do you do?',
  ['engineers?|developers?|together|ask','essential|core|must.?have|priority|main task','reuse|existing components?|simplify|smaller','later|phase|next release|follow.?up','quality|accessib(le|ility)|test'],
  'I would sit with the engineers and ask which parts are expensive, because it is often one interaction or a custom component. Then I would protect the main task and simplify the rest, for example by using existing components. We would plan the other parts for a later phase. I would not cut accessibility or error states, because users need those from the first day.',
  'First I would list what users must be able to do on day one, and mark everything else as optional. Together with the developers I would find a smaller version that still solves the core problem, and reuse patterns from the design system. I would test that version quickly with a few users. Then I would show the product manager what moves to the next release and why.');

scenario('engineering','Site safety',3,105,'You see workers using an unsafe shortcut to meet a deadline. What do you do?',
  ['stop|pause|halt','explain|talk|speak|hazard|risk','supervisor|site manager|report|safety officer','cause|why|deadline|pressure','safe method|alternative|plan|replan'],
  'I would stop the work immediately and speak to the workers respectfully about the risk. I would make the area safe and inform the site manager and the safety officer. Then I would ask why the shortcut was used, because deadline pressure or missing equipment is usually the cause. We would agree a safe method and replan the date before work starts again.',
  'If someone could be hurt, I would halt the task first and discuss it second. I would explain the hazard, listen to the crew, and report it as a near miss so that the lesson is shared. After that I would work with the supervisor on an alternative sequence that recovers some time safely. If the deadline cannot be met safely, I would tell the client that the date must move.');
scenario('engineering','Design error',3,105,'After drawings are issued, you find an error in your own calculation. What do you do?',
  ['tell|inform|notify|report','stop|hold|pause|quarantine','check|recalculate|assess|safety','revise|revision|reissue|correct','independent|peer|review|checklist|prevent'],
  'I would inform my lead and the site at once, even before I know the full effect, and ask them to hold any work that uses that drawing. Then I would recalculate and assess whether the safety margin is still acceptable. I would have the correction checked by an independent engineer and reissue the drawing with a clear revision. Finally I would add the check that would have caught it.',
  'First I would find out whether anything has been built or ordered from the drawing, because that decides how urgent it is. I would notify the affected people in writing and pause that part of the work. If it is already built, I would assess the real condition and propose a repair for review. I would then correct and reissue the documents, and share the mistake with the team so we can prevent it.');

scenario('recruiting','Bias',3,105,'A hiring manager rejects a strong candidate as “not a culture fit.” How do you respond?',
  ['ask|example|specific|what do you mean','criteria|job.related|scorecard|requirements','evidence|notes|interview feedback','bias|fair|discriminat(e|ion)|legal','decision|document|record|next step'],
  'I would ask the manager for a specific example of what they saw or heard. Then I would bring the discussion back to the criteria that we agreed before the interviews and compare the evidence for each one. If the concern is not job related, I would explain that it could be bias and create a legal risk. We would then make a decision based on the scorecard and document the reason.',
  'I would not accept or reject the comment at once. I would say, “Which requirement did the candidate not meet?” If the manager means teamwork, we can look at the interview notes for evidence or add one structured question for every finalist. If there is no answer, I would say privately that the process would not be fair. I would record the final reason and suggest that we replace “culture fit” with defined values in our criteria.');
scenario('recruiting','Offers',2,90,'Your preferred candidate has a higher offer from another company. What do you do?',
  ['ask|understand|what matters|priorities','range|budget|pay equity|internal','flexib(le|ility)|growth|benefits|start date|bonus','honest|pressure|respect','backup|second candidate|deadline|timeline'],
  'First I would ask what matters most to the candidate, because pay is not always the main reason. Then I would check our range and internal pay equity with the hiring manager before I suggest a number. If we cannot match it, I would be honest and explain what we can offer, such as flexible hours or growth. I would agree a date for the decision and keep the second candidate informed.',
  'I would thank them for telling me and avoid pressure, because a forced yes often leaves early. I would compare the two offers fully with them: salary, bonus, benefits and the work itself. If there is a good reason and room in the budget, I would ask for approval once and present a final offer. If they still choose the other company, I would respect it, stay in touch and move to our backup.');

scenario('project','Team conflict',2,90,'Two key team members are no longer speaking and tasks are slipping. What do you do?',
  ['separately|individually|one.to.one|each person|listen','facts|cause|issue|impact','together|joint|meeting|conversation','agree|agreement|roles|responsibilities','follow up|check|monitor|escalate'],
  'First I would meet each person separately and listen, because I need both views of the cause. Then I would bring them together for a short conversation about the impact on the work, not about personality. We would agree who decides what and how handovers happen. I would check progress every few days, and involve their manager if nothing improves.',
  'I would protect the schedule first by making the affected tasks and owners visible, so that work does not wait for the conflict. Next I would speak to each person to find out whether the issue is unclear roles, which I can fix, or something more serious. If it is about roles, I would run a joint session and write down responsibilities. If there are signs of bullying, I would escalate to HR instead of mediating, and follow up with the team.');
scenario('project','Vendor management',3,105,'A supplier says a critical delivery will be four weeks late. What are your next steps?',
  ['confirm|verify|evidence|cause|reason','impact|critical path|schedule','options?|alternative|partial|another supplier|resequence','contract|penalt(y|ies)|terms','inform|sponsor|stakeholders|communicate'],
  'First I would verify the cause and the new date with the supplier, and ask for evidence so that four weeks does not become eight. Then I would check the impact on the critical path. I would prepare options, such as a partial delivery, another supplier or a different order of work, with the cost of each. I would inform the sponsor with a recommendation and review the contract terms.',
  'I would call the supplier’s senior contact the same day to understand the reason and what would shorten the delay. At the same time my team would resequence work that does not depend on the delivery. I would tell stakeholders early that the schedule is at risk, and give a date for a firm plan. Then I would agree weekly checkpoints with the supplier and use the contract only if they stop cooperating.');

// Plain-English names for the key points of resume questions, shown as Covered / Missed.
const FRIENDLY = {goal:'The goal or need', responsibility:'Your own responsibility', action:'A specific action you took',
  result:'The result and how you checked it', task:'A real task where you used it', choice:'Why you chose this approach',
  requirement:'A key need of the role', example:'A matching example', evidence:'Evidence of results', constraint:'The main constraint',
  options:'The options you compared', decision:'Your decision and reason', outcome:'The outcome', practice:'How you learned and practised',
  feedback:'Feedback on your progress', limits:'When you would ask for help', learn:'Learning how the team works',
  priorities:'Agreeing priorities', measure:'How you measure success', baseline:'The starting point', alternative:'An alternative approach',
  compare:'A comparison of trade-offs', gap:'A specific gap', plan:'A practice plan', lesson:'The lesson you learned',
  change:'What you would change', standard:'What excellent work looks like'};

// Concrete example answers for common skills, used for "How have you used {skill}…".
const SKILL_SAMPLES = {
  'SQL':'In my last project I used SQL to build the data for a monthly sales report. I wrote queries that joined the orders, customers and products tables, removed duplicate rows and grouped revenue by region and month. I chose SQL because the data was already in a relational database and a set-based query was much faster than exporting to Excel. I created a view so the report could reuse the logic, and I checked the totals against the finance system before release. The result was a report that refreshed automatically instead of taking [hours] of manual work each month.',
  'Python':'I used Python to automate a weekly data clean-up. I wrote a script with pandas that read several CSV files, fixed date formats, removed duplicates and merged them into one table. I chose Python because the steps were repetitive and a script made them repeatable and easy to review. I tested it by comparing the output row counts and totals with the manual version. It cut the task from [hours] to a few minutes and removed copy-paste errors.',
  'Power BI':'I used Power BI to build a sales dashboard for regional managers. I connected to the database, cleaned the data in Power Query and built a star schema with a date table, a sales fact table and product and customer dimensions. I wrote DAX measures for revenue, margin and year-over-year growth. I chose Power BI because the business already used Microsoft 365 and needed scheduled refresh. I validated the measures against finance figures, and managers used the dashboard instead of [manual Excel reports].',
  'DAX':'I used DAX to create the key measures in a Power BI sales model. For example, I wrote a measure with CALCULATE and a date filter to show year-to-date revenue, and another with DIVIDE to calculate margin percentage safely. I used measures instead of calculated columns because they respond to the report filters and keep the model small. I tested each measure against known totals for a few months before publishing.',
  'Power Query':'I used Power Query to clean and combine monthly files before loading them into Power BI. I appended the files from a folder, removed blank rows, fixed data types and split combined columns. I chose Power Query because the steps are recorded and repeat automatically on every refresh. I checked the row counts against the source files, and the monthly preparation became a one-click refresh.',
  'Excel':'I used Excel to analyse monthly expenses for my team. I cleaned the data, used XLOOKUP to bring in cost-centre names and built a pivot table to compare spending by category and month. I chose Excel because the data was small and everyone in the team could open and check it. I verified the totals against the accounting report, and the analysis helped us find [an overspend area].',
  'Snowflake':'I used Snowflake to load and transform data for reporting. Raw files were loaded into staging tables, and I wrote SQL transformations that cleaned the data and built gold-layer views for the reports. I chose views so the reports always showed the latest data without copying tables. I checked row counts and totals between the layers, and the reports refreshed reliably every day.',
  'Tableau':'I used Tableau to build a dashboard that tracked customer orders. I connected to the database, created calculated fields for order value and delivery time and added filters for region and month. I chose Tableau because the users needed interactive charts they could explore themselves. I checked the figures against the source data, and the team used the dashboard in their weekly review.',
  'JavaScript':'I used JavaScript to build an interactive form for a web application. I validated the inputs in the browser, showed clear error messages and sent the data to the API with fetch. I chose plain JavaScript because the feature was small and did not need a framework. I tested it in different browsers and with invalid inputs, and it reduced incorrect submissions.',
  'React':'I used React to build the dashboard pages of a web app. I split the page into reusable components, managed the state with hooks and loaded data from the API. I chose React because the team already used it and components made the UI easy to maintain. I wrote unit tests for the main components and checked the pages with real data before release.',
  'Java':'I used Java to build a REST service that processed customer orders. I created the API endpoints, validated the requests and saved the data with a database layer. I chose Java because the rest of the platform used it and it had strong libraries for this work. I wrote unit tests for the business rules, and the service handled the daily order volume without errors.',
  'Data analysis':'I analysed customer data to understand why sales fell in one region. I cleaned the data, compared sales by month, product and customer type and looked for changes in each. I chose a simple breakdown first because it quickly showed where the drop came from. I checked my findings with the sales team, and the analysis showed [the cause], which helped them plan the next quarter.',
  'Customer service':'I used my customer service skills when a customer called about a delayed order. I listened, apologised and checked the order status while they were on the call. I chose to give a clear timeline instead of a vague promise because it rebuilds trust. I followed up when the order shipped, and the customer thanked us and stayed with the company.',
  'Salesforce':'I used Salesforce to manage my sales pipeline. I logged every call and meeting, kept opportunity stages up to date and used reports to see which deals needed follow-up. I chose to update it daily because accurate data helped my manager forecast. As a result I followed up on time and improved my conversion rate.'
};
const skillSample = skill => SKILL_SAMPLES[Object.keys(SKILL_SAMPLES).find(k => k.toLowerCase() === String(skill).toLowerCase())];

const templates = [
  ['Walk me through this part of your resume: “{highlight}”. What did you personally contribute?',
    ['goal|objective|needed|purpose|problem|challenge|aim|wanted|so that|in order to|required','responsibility|responsible|owned|my role|my part|my job|in charge|personally|I led|I managed|I handled|by myself','action|steps|I took|I built|I created|I designed|I developed|I wrote|I led|I made|I set up|I used|I worked|I analysed|I analyzed|I automated|I implemented|I managed|I tested|I cleaned|I connected|I organised|I organized|I planned|I taught|I handled|I trained|I migrated|I added|I fixed|I delivered|we built|we created','result|outcome|impact|reduced|improved|increased|saved|faster|achieved|delivered|completed|success|successful|helped|percent|\\d+(?=%)'],
    'Explain the goal, your responsibility and one specific action you took. Separate your contribution from the team’s work and describe the result.',
    'In that work my goal was [the business need]. I was personally responsible for [your part]. I {action} and checked it with [the team or user]. As a result, [the outcome, ideally with a number such as time saved or errors reduced]. The team handled [their part]; my contribution was [your specific piece].'],
  ['How have you used {skill} in a real task, placement or project?',
    ['task|problem|goal|project|built|created|loaded|load|transformed|transform|automated|migrated|analysed|analyzed|designed|wrote|queries|report',
     'choice|because|reason|so that|chose|instead|in order to|to improve|to reduce|needed to',
     'result|outcome|verified|validated|tested|checked|reduced|improved|saved|faster|accurate|delivered'],
    'Describe a specific task, the reason for your choice and how you applied the skill. Explain how you verified the result.',
    'In my last project I used {skill} to [the task, for example load and transform data for a monthly report]. I chose {skill} because [reason, for example it handled the data volume and the team already supported it]. I built [what you made] step by step and tested it against [a known source or expected output]. The result was [outcome, for example the report refreshed in 5 minutes instead of 2 hours, with matching totals].'],
  ['Which experience best prepares you for the role of {role}?',
    ['requirement|responsibility|need|needs|requires|role','example|experience|project|worked|built|created|led','evidence|result|impact|reduced|improved|increased|saved|faster|achieved|delivered|completed|success|successful|helped|percent|\\d+(?=%)'],
    'Choose one responsibility of the role and give an example of similar work. Explain the result and how that experience transfers.',
    'The {role} role needs [key responsibility from the job description]. My closest experience is [project or job], where I [what you did]. That delivered [result]. It prepared me because I have already handled [the same kind of problem], so I could contribute from the start.'],
  ['Your resume mentions “{highlight}”. What was the hardest decision and what options did you consider?',
    ['constraint|challenge|limit|problem|difficult|deadline|hardest','options|alternatives|trade.off|either|instead|compared|versus','decision|decided|chose|selected|picked|went with','outcome|result|impact|reduced|improved|increased|saved|faster|achieved|delivered|completed|success|successful|helped|percent|\\d+(?=%)'],
    'Name the constraint, compare two options and explain your decision. Share the outcome and what you would reconsider today.',
    'The hardest decision was [the decision]. The constraint was [time, budget, data quality or people]. I compared [option A], which was [pro and con], with [option B], which was [pro and con]. I chose [option] because [reason]. The outcome was [result]. Today I would also [what you would reconsider].'],
  ['How did you learn {skill}, and how do you know when you need help with it?',
    ['practice|practise|training','feedback|review|test','limits|help|support'],
    'Describe your training and practice, the feedback that showed progress and the limits that would lead you to seek help.',
    'I learned {skill} through [course, self-study or on-the-job training] and practised it on [real tasks]. Feedback from [reviewer or tests] showed my progress, for example [a mistake I stopped making]. I ask for help when [the limit, for example the problem affects production or is outside my experience], and I explain what I have already tried.'],
  ['What would you prioritise during your first 90 days in the role of {role}?',
    ['learn|listen|understand','priorities|goal|plan','measure|feedback|review'],
    'First I would learn how the team works, then agree on priorities with my manager, deliver one useful change and review its impact with the team.',
    'First I would listen and learn how the team works, the tools and the main pain points. Next I would agree on two or three priorities with my manager for the {role} role. Then I would deliver one small but useful improvement, such as [example]. Finally I would review its impact with the team and use that feedback to plan the next steps.'],
  ['Thinking about “{highlight}”, how did you judge whether the work succeeded?',
    ['baseline|before|starting point|previously|used to|earlier','measure|measured|metric|feedback|tracked|compared|checked','result|impact|outcome|reduced|improved|increased|saved|faster|achieved|delivered|completed|success|successful|helped|percent|\\d+(?=%)'],
    'Explain the starting point, the measure or feedback you used and the result. Be specific about what you could and could not verify.',
    'Before the work, the starting point was [baseline, for example a report that took 2 days]. I measured success by [metric or feedback], which I agreed on with [stakeholder]. Afterwards [result, for example it took 2 hours and users stopped reporting errors]. What I could verify was [measured part], and what I could not was [the rest].'],
  ['When would you choose a different approach instead of using {skill}?',
    ['constraint|limit|risk','alternative|option|instead','compare|trade.off|because'],
    'Identify a constraint that makes the skill a poor fit. Describe an alternative and compare the likely outcomes, risks and effort.',
    '{skill} is a poor fit when [constraint, for example the data is tiny, the deadline is today or the team cannot maintain it]. In that case I would use [alternative] instead. I compare them on effort, risk and the expected outcome. For example, [a situation where you picked the simpler option and why it worked].'],
  ['Which gap between your experience and the {role} role would you work on first?',
    ['gap|skill|experience','plan|practice|training','feedback|progress|check'],
    'Name a specific gap and its effect on the work. Suggest a realistic practice plan and a way to check progress with feedback.',
    'The gap I would work on first is [specific skill or experience], because the {role} role needs it for [task]. My plan is [course, practice project or shadowing] for [time period]. I would check my progress by [feedback from a manager, a test or a finished piece of work].'],
  ['What would you change if you repeated the work described as “{highlight}”?',
    ['lesson|learned|feedback','change|adjust|instead','measure|test|check'],
    'Describe a lesson based on real feedback, one change you would make and how you would test whether it helped.',
    'My main lesson came from [feedback or problem]. If I repeated it, I would [one specific change, for example agree requirements earlier or add automated checks]. I would test whether that helped by [measure, for example fewer review comments or a faster delivery].'],
  ['How would you show a new colleague the most important part of {skill}?',
    ['goal|purpose|need','example|demonstrate|show','check|practice|feedback'],
    'Set a practical goal, demonstrate a short example and let the colleague try it. Check their work and give specific feedback.',
    'I would start with the goal: why {skill} matters for their work. Then I would show one short real example, such as [example], and explain each step. Next I would let them try a similar task themselves, review it together and give specific feedback on what to improve.'],
  ['What would excellent work look like in the {role} role, and where have you demonstrated it?',
    ['standard|criteria|expectations','example|project|task','outcome|result|evidence'],
    'Describe a clear standard for the role and give an example from your experience. Close with evidence of the outcome and what it taught you.',
    'Excellent work in the {role} role means [clear standard, for example accurate, on time and easy for others to use]. I demonstrated it when [example project], where I [what you did]. The outcome was [evidence such as feedback or a measurable result], and it taught me [lesson].']
];

// all=false: one question per template (used for normal sessions).
// all=true: every template for every skill and highlight on the resume (used for long sessions).
function personalQuestions(title, profile, level, all = false) {
  const {skills=[],highlights=[]} = profile;
  return templates.flatMap(([prompt,keyPoints,tip,sample],i) => {
    const field = prompt.match(/\{(\w+)\}/)[1];
    const index = Math.floor(i/3);
    const choices = !all || field === 'role' ? [index]
      : (field === 'skill' ? skills : highlights).map((_, j) => j);
    return choices.flatMap(j => {
    const values = {role:title, skill:skills[j] || skills[0], highlight:highlights[j] || highlights[0]};
    if (!values[field]) return [];
    return [{id:'template-'+i+(all && field !== 'role' ? '-'+j : ''), role:'generic', category:field === 'role' ? 'Role fit' : 'Resume',
      q:prompt.replace('{'+field+'}',()=>values[field]), keyPoints, tip, timeSec:90,
      ...(field === 'skill' && values.skill ? {skill:values.skill} : {}),
      pointLabels:keyPoints.map(p => FRIENDLY[p.split('|')[0]] ?? p.split('|')[0]),
      modelAnswer:(field === 'skill' && i === 1 && skillSample(values.skill)) || sample.replace(/\{(\w+)\}/g,(_,k)=>k === 'action' ? '[the action you took]' : values[k] || 'it'),
      difficulty:level, behavioural:false, personal:true}];
    });
  });
}

function gapQuestions(gaps, level) {
  return gaps.map((gap,i)=>({
    id:'gap-'+i, role:'generic', category:'Job match', skill:gap, difficulty:level, personal:true, behavioural:false, timeSec:90,
    q:`The job asks for ${gap}. How would you get up to speed with it, and what related experience can you show?`,
    keyPoints:['experience|related|similar|transferable|project', 'practice|practise|training|guide|course|tutorial',
      'feedback|review|check|compare|test'],
    pointLabels:['Related experience','A practical learning plan','How you would check progress'],
    tip:'Be honest about your starting point. Link a similar task to a practice plan and a way to check your work.',
    modelAnswer:`My closest related experience is [a similar task you handled]. I can show [a work sample] and explain what I checked before handing it over. To learn ${gap}, I would ask for a typical task and an example of a good result. I would follow a beginner’s guide, then practise the task on a safe sample without the guide. I would compare my work with the example, ask a teammate for feedback and repeat the parts I missed before working independently.`
  }));
}

function pick(pool, level, count) {
  // Prefer the chosen difficulty, then fill longer rounds with nearby levels.
  return pool.map(item => ({item, rank:Math.abs(item.difficulty - level) + Math.random()}))
    .sort((a,b) => a.rank-b.rank).slice(0,count).map(entry=>entry.item);
}

// Without an AI key, a target company still gets its own questions.
function companyQuestions({company, title, round, level, count}) {
  if (!company || count < 2) return [];
  const role = title && title !== 'General interview' ? title : 'this';
  const shared = {role:'generic', category:'Company fit', difficulty:level, behavioural:false, timeSec:90};
  const list = [{...shared, id:'company-why',
    q:`Why do you want to work at ${company}, and what do you know about the company?`,
    keyPoints:['product|service|customer|client|business|industry|project', 'value|culture|mission|reputation|people|learning|training|growth',
      'my experience|my skills|I built|I worked|I led|I learned|I studied|contribute|help'],
    pointLabels:['What the company does','What attracts you to it','What you would contribute'],
    tip:'Read the company website and one recent news story first. Link one real fact to your own experience.',
    modelAnswer:`I want to work at ${company} because [one specific product, project or value you admire]. I read that [a recent fact from the company website or news], and that matters to me because [your reason]. In my own work I [a relevant example], so I can contribute by [how you would help]. I also want to grow in [a skill], and ${company} is a good place to do that because [evidence].`}];
  if (count >= 6 && round !== 'HR') list.push({...shared, id:'company-first',
    q:`Imagine you join ${company} in ${role === 'this' ? 'this role' : `the ${role} role`}. What would you focus on in your first 90 days?`,
    keyPoints:['learn|understand|listen|meet|ask|read', 'priority|priorities|goal|expectation|plan|small|quick win', 'feedback|measure|review|result|progress|check'],
    pointLabels:['Learning the team and work','Clear priorities','How you would check progress'],
    tip:'Split it into learning, a first small delivery, and a review with your manager.',
    modelAnswer:`In the first 30 days at ${company} I would learn: meet the team, read the documentation and understand what customers need. By day 60 I would agree priorities with my manager and deliver one small, useful piece of work, such as [example]. By day 90 I would own [a responsibility], ask for feedback and measure progress against the goals we set.`});
  return list;
}

export function selectQuestions(config, profile = {}) {
  const company = companyQuestions(config);
  if (!company.length) return selectRole(config, profile);
  return [...company, ...selectRole({...config, count:config.count - company.length}, profile)];
}

function selectRole(config, profile) {
  const base = selectBase(config, profile);
  if (base.length >= config.count) return base.slice(0, config.count);
  // Long sessions: add the remaining unique questions, closest to the role first.
  const {role, round, level, count} = config;
  const seen = new Set(base.map(q => q.q));
  const personal = personalQuestions(config.title === 'General interview' ? '' : config.title || packs[role]?.title, profile, level, true);
  const groups = round === 'HR' ? [questions.filter(q => q.behavioural)]
    : [questions.filter(q => q.role === role && !q.behavioural), personal, questions.filter(q => q.role === 'generic'),
       ...(round === 'Technical' ? [] : [questions.filter(q => q.behavioural)])];
  const extra = groups.flatMap(g => pick(g, level, g.length)).filter(q => !seen.has(q.q) && seen.add(q.q));
  const unique = [...base, ...extra];
  if (unique.length >= count) return unique.slice(0, count);
  // Asked for more than the built-in bank holds (for example 500 without an AI key): give exactly
  // that many by repeating the bank in a fresh order as "practice again" rounds. Repeats get their
  // own IDs so the spaced-review queue only tracks the original questions.
  const all = [...unique];
  for (let pass = 2; all.length < count && unique.length; pass++) {
    const shuffled = pick(unique, level, unique.length);
    all.push(...shuffled.slice(0, count - all.length).map(q => ({...q, id:q.id + '~' + pass, repeat:pass})));
  }
  return all;
}

// How many different questions the built-in bank can give for this setup.
export function uniqueCount(questions) {
  return questions.filter(q => !q.repeat).length;
}

function rolePool(role, title) {
  const pool = questions.filter(q=>q.role===role && !q.behavioural && role!=='generic');
  // Preserve focused practice for the original three specialities within the data pack.
  const track = role !== 'data' || !title ? '' : /data engineer|ETL/i.test(title) ? 'de' : /power bi|bi developer/i.test(title) ? 'bi' :
    /sql|data analyst/i.test(title) ? 'sql' : '';
  return track ? pool.filter(q=>q.id.startsWith(track+'-')) : pool;
}

// Every built-in question that suits this setup, in random order, for difficulty that adapts.
export function spareQuestions({role, title, round, level}) {
  const pool = rolePool(role, title);
  const main = pool.length && round !== 'Resume deep-dive' ? pool : questions.filter(q=>q.role === 'generic');
  const all = [...(round === 'HR' ? [] : main), ...(round === 'HR' || round === 'Mixed' ? questions.filter(q=>q.behavioural) : [])];
  return pick(all, level, all.length);
}

function selectBase({role, title, round, level, count}, profile = {}) {
  const hr = questions.filter(q => q.behavioural);
  if (round === 'HR') {
    const set = pick(hr,level,count);
    const [highlight] = profile.highlights ?? [];
    const [skill] = profile.skills ?? [];
    const context = highlight ? 'this example from your resume: “'+highlight+'”' : skill ? 'a time you used '+skill : '';
    if (context) set[0] = {id:'template-star', personal:true, role:'hr', category:'Collaboration',
      difficulty:level, behavioural:true, timeSec:105,
      q:'Think about '+context+'. Tell me about a challenge you faced with another person and how you handled it.',
      keyPoints:['challenge|issue|problem','goal|responsibility|task','listened|asked|agreed','result|outcome|learned'],
      modelAnswer:'Describe the challenge and your goal, how you listened to the other person and the action you agreed on. Explain the result and what you learned.'};
    return set;
  }

  const personal = personalQuestions(title === 'General interview' ? '' : title || packs[role]?.title,profile,level);
  const generic = questions.filter(q=>q.role === 'generic');
  if (round === 'Resume deep-dive') {
    return [...personal, ...pick(generic,level,count)].slice(0,count);
  }

  const behaviouralCount = round === 'Mixed' ? Math.floor(count * .4) : 0;
  const slots = count - behaviouralCount;
  const pool = rolePool(role, title);
  const gaps = gapQuestions((profile.gaps ?? []).slice(0,Math.min(2,slots)),level);
  const remaining = slots - gaps.length;
  const tailored = gaps.concat(pool.length
    ? personal.filter(q=>q.category==='Resume').slice(0, Math.max(0,Math.min(2,remaining-1)))
    : personal.slice(0,Math.min(4,remaining)));
  const technical = pick(pool,level,slots-tailored.length);
  const mix = [...technical, ...pick(generic,level,slots-technical.length-tailored.length)];
  tailored.forEach((q,i)=>mix.splice(i*2,0,q));
  pick(hr,level,behaviouralCount).forEach((q,i)=>mix.splice(2*i+1,0,q));
  return mix;
}
