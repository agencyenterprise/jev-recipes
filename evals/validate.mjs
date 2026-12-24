import { listGoldenRecipeIds, loadValidatedCases } from './lib/harness.mjs';

const ids = await listGoldenRecipeIds();
if (!ids.length) throw new Error('No single-recipe datasets found.');
const problems = [];
for (const id of ids) {
  try {
    await loadValidatedCases(id);
  } catch (error) {
    problems.push(`${id}: ${error.message}`);
  }
}
if (problems.length) {
  for (const problem of problems) console.error(problem);
  process.exitCode = 1;
} else {
  console.log(`Validated golden datasets for ${ids.length} recipes.`);
}
