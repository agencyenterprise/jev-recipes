import { gunzipSync } from 'node:zlib';
import compressedTicketArchive from './ticket-archive.js';
import { parseRun, replay } from '../evaluation/archive.js';
import type { EvaluationRun } from '../evaluation/archive.js';
import { routeManyInputSchema, routeManyResultSchema } from '../recipes/route-many/schema.js';

export async function replayTicketDemo() {
  const compressed = Buffer.from(compressedTicketArchive, 'base64');
  const archive = parseRun(gunzipSync(compressed).toString('utf8'));
  const run = await replay(archive, { minConfidence: 0.9 });
  const { report } = run;

  return {
    mode: 'demo',
    recipe: 'route-many',
    note: 'Offline replay of development cases. Labels have not been independently reviewed.',
    model: report.model,
    evaluatedAt: run.evaluatedAt,
    cases: report.cases,
    tickets: report.tickets?.total,
    thresholds: report.thresholds
      .filter(({ minConfidence }) => [0.8, 0.9, 0.95].includes(minConfidence))
      .map(({ minConfidence, tickets }) => ({
        minConfidence,
        ready: tickets?.ready,
        wrongReady: tickets?.wrongReady,
        review: tickets?.review,
      })),
    at90Percent: {
      readyCases: report.ready,
      wrongReadyCases: run.rows.filter((row) => row.ready && !row.correct).length,
      wrongReadyTickets: wrongReadyTickets(run),
    },
  };
}

function wrongReadyTickets(run: EvaluationRun) {
  return run.rows.flatMap((row, index) => {
    if (row.error) throw new Error('The saved ticket demo contains an incomplete case.');
    const { requests } = routeManyInputSchema.parse(run.cases[index]!.input);
    const { items } = routeManyResultSchema.parse(row.result);
    return items.flatMap((item, position) => {
      const expected = row.expected[`items.${position}.suggestedRoute`];
      if (item.status !== 'ready' || expected === undefined || item.route === expected) return [];
      return [
        {
          request: requests[position]!.text,
          assigned: item.route,
          expected,
          confidence: item.confidence,
        },
      ];
    });
  });
}
