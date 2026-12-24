export function prepareReport(database) {
  const firstRecord = database.prepare('SELECT MIN(timestamp) AS firstRecordedAt FROM events');
  const totals = database.prepare(periodTotals);
  const recipes = database.prepare(recipeActivity);
  const groups = Object.entries(periodGroups).map(([name, sql]) => [name, database.prepare(sql)]);

  return ({ start, end, previousStart = start }) => {
    const report = {
      firstRecordedAt: firstRecord.get().firstRecordedAt,
      totals: { ...totals.get(start, end) },
      recipes: rows(recipes, start, previousStart, end),
    };
    for (const [name, query] of groups) report[name] = rows(query, start, end);
    return report;
  };
}

function rows(query, ...parameters) {
  return query.all(...parameters).map((row) => ({ ...row }));
}

const inPeriod = 'timestamp >= ? AND timestamp < ?';
const liveMatch = "source = 'server' AND event = 'recipe_match_completed'";
const searchCount = "COUNT(*) FILTER (WHERE event IN ('search_completed', 'search_empty'))";
const activity = `
  COUNT(*) FILTER (WHERE event = 'recipe_selected') AS selections,
  COUNT(*) FILTER (WHERE event = 'code_copied') AS copies,
  COUNT(*) FILTER (WHERE event = 'install_copied') AS installs,
  ${searchCount} AS searches
`;

const periodTotals = `
  SELECT COUNT(*) AS events, ${activity},
    COUNT(*) FILTER (WHERE event = 'github_opened') AS github,
    COUNT(*) FILTER (WHERE event = 'ai_prompt_copied') AS prompts,
    COUNT(*) FILTER (WHERE event = 'evaluation_downloaded') AS downloads,
    COUNT(*) FILTER (WHERE event = 'evidence_viewed') AS evidence
  FROM events WHERE ${inPeriod}
`;

const recipeActivity = `
  WITH actions AS (
    SELECT recipe, event, timestamp < ? AS previous
    FROM events WHERE ${inPeriod} AND recipe IS NOT NULL
      AND event IN ('recipe_selected', 'code_copied', 'install_copied')
  )
  SELECT recipe,
    COUNT(*) FILTER (WHERE NOT previous AND event = 'recipe_selected') AS selections,
    COUNT(*) FILTER (WHERE NOT previous AND event = 'code_copied') AS copies,
    COUNT(*) FILTER (WHERE previous AND event = 'code_copied') AS previousCopies,
    COUNT(*) FILTER (WHERE NOT previous AND event = 'install_copied') AS installs
  FROM actions
  GROUP BY recipe
  HAVING selections + copies + previousCopies + installs > 0
  ORDER BY copies DESC, selections DESC, recipe
`;

const periodGroups = {
  daily: `
    SELECT substr(timestamp, 1, 10) AS day, ${activity}
    FROM events WHERE ${inPeriod}
    GROUP BY day ORDER BY day
  `,
  searches: `
    SELECT method, ${searchCount} AS searches,
      COUNT(*) FILTER (WHERE event = 'search_empty') AS empty,
      COUNT(*) FILTER (WHERE event = 'recipe_selected' AND firstSelection = 1) AS selections,
      COUNT(*) FILTER (WHERE event = 'code_copied' AND firstCopy = 1) AS copies
    FROM events WHERE ${inPeriod} AND method IN ('keyword', 'suggestion', 'jev')
    GROUP BY method ORDER BY searches DESC, method
  `,
  examples: `
    SELECT example,
      COUNT(*) FILTER (WHERE event = 'example_started') AS starts,
      COUNT(*) FILTER (WHERE event = 'example_completed') AS completions
    FROM events WHERE ${inPeriod} AND example IS NOT NULL
    GROUP BY example ORDER BY starts DESC, example
  `,
  releases: `
    SELECT siteVersion, ${activity}
    FROM events WHERE ${inPeriod}
    GROUP BY siteVersion ORDER BY MAX(timestamp) DESC, MAX(id) DESC
  `,
  models: `
    SELECT model, COUNT(*) AS requests,
      COUNT(*) FILTER (WHERE outcome = 'ready') AS ready,
      COUNT(*) FILTER (WHERE outcome = 'review') AS review,
      AVG(durationMs) AS avgDurationMs
    FROM events WHERE ${inPeriod} AND ${liveMatch}
    GROUP BY model ORDER BY requests DESC, model
  `,
  dailyMatches: `
    SELECT substr(timestamp, 1, 10) AS day, model,
      COUNT(*) FILTER (WHERE outcome = 'ready') AS ready,
      COUNT(*) FILTER (WHERE outcome = 'review') AS review,
      COUNT(*) FILTER (WHERE outcome = 'timeout') AS timeouts,
      COUNT(*) FILTER (WHERE outcome IN ('provider_error', 'provider_auth_error', 'server_error')) AS errors,
      COUNT(*) FILTER (WHERE outcome = 'provider_rate_limited') AS providerLimits,
      AVG(durationMs) FILTER (WHERE outcome IN ('ready', 'review')) AS responseMs
    FROM events WHERE ${inPeriod} AND ${liveMatch}
      AND outcome NOT IN ('invalid_request', 'unavailable', 'aborted', 'rate_limited')
    GROUP BY day, model ORDER BY day DESC, model
  `,
  outcomes: `
    SELECT outcome, COUNT(*) AS requests
    FROM events WHERE ${inPeriod} AND ${liveMatch}
    GROUP BY outcome ORDER BY requests DESC, outcome
  `,
  comparisons: `
    SELECT comparison, COUNT(*) AS views
    FROM events WHERE ${inPeriod} AND event = 'benchmark_compared'
    GROUP BY comparison ORDER BY views DESC, comparison
  `,
};
