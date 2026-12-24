export function writeAnalytics(event) {
  console.log(JSON.stringify({ message: 'site_analytics', schemaVersion: 1, ...event }));
}

export function withMatchLogging(log, handleRequest) {
  if (!log) return handleRequest;

  return async (request, response) => {
    const started = performance.now();
    const models = new Set();
    const summary = {
      source: 'server',
      event: 'recipe_match_completed',
      status: 500,
      outcome: 'server_error',
      batches: 0,
      recipesEvaluated: 0,
      results: 0,
    };
    const metrics = {
      startBatch() {
        summary.batches++;
      },
      finishBatch(count, model) {
        summary.recipesEvaluated += count;
        models.add(modelVersion(model));
      },
      respond(status, outcome, results = 0) {
        summary.status = status;
        summary.outcome = outcome;
        summary.results = results;
      },
    };

    try {
      await handleRequest(request, response, metrics);
    } finally {
      if (response.destroyed && !response.writableEnded) metrics.respond(null, 'aborted');
      const model = models.size > 1 ? 'mixed' : (models.values().next().value ?? 'unknown');
      const durationMs = Math.round(performance.now() - started);
      void writeBestEffort(log, { ...summary, model, durationMs });
    }
  };
}

function modelVersion(model) {
  if (typeof model !== 'string' || !model) return 'unknown';
  return /^jev-\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(model) ? model : 'other';
}

export async function writeBestEffort(log, summary) {
  try {
    await log(summary);
  } catch {}
}
