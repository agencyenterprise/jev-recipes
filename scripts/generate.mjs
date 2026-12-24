import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { projectRoot, readRecipes } from './lib/recipes.mjs';
import { renderCode, renderExports, writeOutputs } from './lib/generate.mjs';
import { renderDocs } from './lib/docs.mjs';
import { createGenerationSummary } from './lib/generation-summary.mjs';

try {
  const args = process.argv.slice(2);
  if (args.some((arg) => !['--check', '--docs'].includes(arg)))
    throw new Error('Usage: node scripts/generate.mjs [--docs] [--check]');
  const check = args.includes('--check');
  const docs = args.includes('--docs');
  const records = await readRecipes();
  const files = renderCode(records);
  const manifest = JSON.parse(await readFile(join(projectRoot, 'package.json'), 'utf8'));
  manifest.exports = renderExports(records);
  files.set('package.json', JSON.stringify(manifest, null, 2) + '\n');
  if (docs || check) {
    for (const [path, content] of await renderDocs(projectRoot, records)) files.set(path, content);
  }
  const summary = docs && !check ? createGenerationSummary() : undefined;
  const changed = await writeOutputs(projectRoot, files, check, summary?.recordChange);
  const filesChanged = `${changed.length} ${changed.length === 1 ? 'file' : 'files'}`;
  console.log(
    `${check ? 'Checked' : 'Generated'} ${records.length} recipes. ${filesChanged} ${check ? 'out of date' : 'updated'}.`,
  );
  if (summary) for (const line of summary.lines()) console.log(`  ${line}`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
