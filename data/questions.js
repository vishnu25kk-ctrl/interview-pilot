// Each rubric starts with a readable label followed by accepted alternatives.
// Only these hand-authored patterns are interpreted as regular expressions.
export const questions = [];
function add(role, category, difficulty, timeSec, q, keyPoints, modelAnswer) {
  questions.push({id:role + '-' + (questions.length + 1), role, category, difficulty, timeSec,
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

add('hr', 'Teamwork', 1, 90, 'Tell me about a time you helped a teammate who was stuck on an analysis.',
  ['shared goal|goal|deadline|needed', 'listen|asked|listened', 'pairing|worked together|paired|explained', 'outcome|finished|result|learned'],
  'Describe when a teammate was blocked and the shared goal. Explain what you asked to understand the issue, how you paired on a small example and what the teammate could do independently as a result.');
add('hr', 'Learning', 1, 90, 'Describe a time you had to learn a new data tool quickly. How did you know you were ready to use it?',
  ['deadline|needed|goal', 'practice|practised|tutorial|prototype', 'validation|checked|compared|tested', 'result|delivered|feedback'],
  'Set out the task and deadline. Name the skill gap, how you used a tutorial and a practice dataset, and how you checked your work against a trusted result. Close with the feedback you received.');
add('hr', 'Ownership', 1, 90, 'Tell me about a mistake you found in your own work. What did you do next?',
  ['impact|affected|risk', 'disclosure|told|informed|notified', 'correction|fixed|corrected|reran', 'prevention|check|test|prevent'],
  'Explain when you noticed the mistake, what was affected and who needed to know. Describe how you informed them, corrected and verified the output, then added a check to prevent a repeat. Give the actual outcome.');
add('hr', 'Communication', 1, 90, 'Give an example of explaining a technical finding to someone without a data background.',
  ['audience|stakeholder|decision', 'plain language|analogy|simple|jargon', 'visual|chart|example', 'understanding|feedback|agreed|result'],
  'Describe the decision the audience needed to make. Explain how you used plain language and one chart to show the finding and its limits. Say how you checked understanding and what changed as a result.');
add('hr', 'Feedback', 1, 90, 'Tell me about a piece of critical feedback that changed how you worked.',
  ['feedback|criticism|review', 'clarification|asked|listened', 'change|changed|implemented|adjusted', 'result|improved|followed up'],
  'Describe the work and the feedback without blaming anyone. Explain what you asked to clarify the concern, the specific change you made, and how you followed up to see whether the result improved.');
add('hr', 'Prioritisation', 2, 105, 'Describe a time two stakeholders needed different analyses by the same deadline. How did you choose?',
  ['competing requests|deadline|both teams', 'impact|urgency|risk', 'trade-off|agreed|negotiated|communicated', 'delivery|delivered|result|outcome'],
  'Set the context of the competing requests and your deadline. Explain how you compared impact and urgency, negotiated a smaller first delivery and agreed on timing. Close with the outcome for both teams.');
add('hr', 'Conflict', 2, 105, 'Tell me about a disagreement over the definition of a business metric. How was it resolved?',
  ['definitions|formula|disagreement', 'example|sample|evidence', 'alignment|agreed|consensus', 'document|documented|adoption|result'],
  'Name the two definitions and why the difference mattered. Walk through a sample where they disagreed. Explain how you brought the owners together, agreed on one rule and documented it. Share the effect on future decisions.');
add('hr', 'Ambiguity', 2, 105, 'Tell me about turning a vague request for a dashboard into a useful deliverable.',
  ['decision|clarified|asked', 'success criteria|metric|goal', 'prototype|mockup|iteration|draft', 'adoption|used|feedback|outcome'],
  'State the vague request and the decision behind it. Describe how you agreed on a metric and success criteria, tested a prototype and used feedback to refine it. Give a real example of how the final dashboard was used.');
add('hr', 'Integrity', 2, 105, 'Tell me about a time your findings challenged what a stakeholder expected. How did you handle it?',
  ['expectation|expected|assumption', 'validation|checked|verified', 'evidence|uncertainty|limitations', 'decision|follow.up|result'],
  'Describe the expectation and the decision at stake. Explain how you checked the data and tested another explanation. Present the evidence and uncertainty respectfully, then share the actual decision or follow-up.');
add('hr', 'Initiative', 2, 105, 'Describe a repetitive task you improved without being asked. How did you judge whether the change helped?',
  ['baseline|manual|before', 'automation|automated|simplified|script', 'checked|tested|verified|validated', 'time saved|errors|impact|result'],
  'Give the manual baseline and explain why it mattered. Describe what you automated and how you tested the new output against previous runs. Report observed time saved or errors avoided only if you measured them.');
add('hr', 'Resilience', 2, 105, 'Tell me about a project that went off track. How did you recover and reset expectations?',
  ['blocker|risk|delay', 'ownership|responsible|owned|I took', 'plan|scope|communicated', 'outcome|lesson|learned|delivered'],
  'Explain the original commitment, the blocker and the risk. Identify the part you owned. Describe how you revised the plan, communicated trade-offs and tracked recovery. End with what was delivered and a lesson.');
add('hr', 'Leadership', 3, 120, 'Describe a time you influenced a team to adopt a data quality standard without formal authority.',
  ['resistance|concern|pain|objections', 'pilot|prototype|trial', 'buy-in|agreement|champion|support', 'adoption|measure|outcome'],
  'Explain the recurring pain and resistance to change. Describe how you listened to concerns, recruited a champion and ran a small pilot. State how you gained agreement and what evidence showed adoption or remaining gaps.');
add('hr', 'Decision making', 3, 120, 'Tell me about a high-impact recommendation you made with incomplete data.',
  ['decision|stakes|risk', 'assumptions|uncertainty|gaps', 'scenarios|sensitivity|range|alternatives', 'monitor|follow.up|outcome|result'],
  'Describe the decision, deadline and risk. Separate observations from assumptions and explain how scenarios changed your recommendation. State the safeguards you proposed, what you monitored and the actual outcome.');
add('hr', 'Mentoring', 3, 120, 'Tell me how you helped someone grow from following instructions to owning an analytical project.',
  ['skill gap|goal|baseline', 'coaching|mentored|paired|feedback', 'ownership|delegated|independent', 'progress|outcome|result'],
  'Set the initial skill gap and goal. Explain how you paired on one task, delegated the next decision and gave feedback. Describe how you reduced support as ownership grew and give concrete evidence of progress.');
add('hr', 'Stakeholder management', 3, 120, 'Describe a time you pushed back on a request that would have produced a misleading report.',
  ['risk|misleading|bias', 'evidence|example|demonstrated', 'alternative|proposed|instead', 'decision|agreed|outcome'],
  'Explain the request and the risk of bias. Describe the example you used to demonstrate the issue and the alternative you proposed to meet the same need. Say what the stakeholder agreed to and the outcome.');
add('hr', 'Accountability', 3, 120, 'Walk me through a data incident you led from discovery to prevention.',
  ['impact|severity|scope', 'containment|paused|rollback|stopped', 'communication|updated|notified', 'root cause|prevention|monitoring|postmortem'],
  'Describe the incident and impact, then your specific responsibility. Explain how you paused publication, notified affected users and verified recovery. End with the root cause, prevention work and evidence that monitoring improved.');

function pick(pool, level, count) {
  // Prefer the chosen difficulty, then fill longer rounds with nearby levels.
  return pool.map(item => ({item, rank:Math.abs(item.difficulty - level) + Math.random()}))
    .sort((a,b) => a.rank-b.rank).slice(0,count).map(entry=>entry.item);
}

export function selectQuestions({role, round, level, count}) {
  const hr = questions.filter(q => q.behavioural);
  const technical = questions.filter(q => !q.behavioural && (role === 'hr' || q.role === role));
  if (round === 'HR') return pick(hr,level,count);
  if (round === 'Technical') return pick(technical,level,count);
  const behaviouralCount = role === 'hr' ? Math.ceil(count * .6) : Math.floor(count * .4);
  const mix = pick(technical, level, count - behaviouralCount);
  pick(hr, level, behaviouralCount).forEach((q, i) => mix.splice(2*i + 1, 0, q));
  return mix;
}
