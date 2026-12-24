export function meetsReadyAccuracy(rows, minimumAccuracy) {
  const readyCases = rows.filter((row) => row.error === undefined && row.ready);
  if (!readyCases.length) return false;
  const correctReadyCases = readyCases.filter((row) => row.correct).length;
  return correctReadyCases / readyCases.length >= minimumAccuracy;
}

export function documentAcceptanceChecks({ recipe, report, rows }, metrics) {
  const common = {
    noProviderFailures: report.failed === 0,
    beatsFrozenBaseline: metrics.baselineImprovementInterval95?.[0] > 0,
  };
  return recipe === 'text-block-role'
    ? {
        ...common,
        readyAccuracy: meetsReadyAccuracy(rows, 0.95),
        precisionLowerBound: metrics.acceptedPrecisionInterval95?.[0] >= 0.9,
        macroF1: metrics.macroF1 >= 0.9,
        readyCoverage: metrics.readyCoverage >= 0.7,
        everyRoleRepresented: metrics.perLabel.every((entry) => entry.cases >= 30),
      }
    : {
        ...common,
        acceptedJoinPrecision: metrics.acceptedPrecision >= 0.98,
        precisionLowerBound: metrics.acceptedPrecisionInterval95?.[0] >= 0.95,
        continuationRecall: metrics.acceptedContinuationRecall >= 0.8,
        reviewRate: report.completed > 0 && report.review / report.completed <= 0.3,
        acceptedJoins: metrics.acceptedDecisions >= 200,
        acceptedDocuments: metrics.acceptedDocuments >= 100,
      };
}
