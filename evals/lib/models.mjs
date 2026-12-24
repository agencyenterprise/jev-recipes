const approvedModels = ['jev-1.13.0', 'jev-1.14.0', 'jev-1.16.0'];

export const evaluationModel = requireApprovedModel('jev-1.13.0');

export function isApprovedModel(model) {
  return approvedModels.includes(model) && /^jev-\d+\.\d+\.\d+$/.test(model);
}

export function requireApprovedModel(model) {
  if (!isApprovedModel(model))
    throw new Error(
      `${model} is not approved for repository evaluations. Check evals/lib/models.mjs.`,
    );
  return model;
}

export function verifyPinnedRun(run, model) {
  requireApprovedModel(model);
  if (run.requestedModel !== model)
    throw new Error(`${run.recipe}: expected an explicit request for ${model}.`);
  for (const row of run.rows) {
    for (const exchange of row.exchanges) {
      if (exchange.request.model !== model)
        throw new Error(`${run.recipe}: a request did not pin ${model}.`);
      if (exchange.error === undefined && exchange.response?.model !== model)
        throw new Error(`${run.recipe}: returned model does not match ${model}.`);
    }
  }
  if (run.report.failed !== run.report.cases && run.report.model !== model)
    throw new Error(`${run.recipe}: report model does not match ${model}.`);
}
