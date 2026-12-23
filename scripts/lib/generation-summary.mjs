import { isDeepStrictEqual } from 'node:util';
import { lexer } from 'marked';
import { generatedSections } from './generated-content.mjs';
import { isLegacyHash, updateLedgerPath } from './page-dates.mjs';

export function createGenerationSummary() {
  const counts = new Map();

  function recordChange(path, previous, next) {
    if (path === updateLedgerPath) return countPageChanges(previous, next, add);
    if (path.endsWith('.md')) return countSections(previous, next, add);
    if (path.startsWith('catalog/generated/details/'))
      return countSchemaChanges(previous, next, add);
    add(path === 'package.json' ? 'package export map' : 'generated source file');
  }

  function add(label, amount = 1) {
    if (amount) counts.set(label, (counts.get(label) ?? 0) + amount);
  }

  function lines() {
    return [...counts].map(([label, count]) => `${count} ${label}${count === 1 ? '' : 's'}`);
  }

  return { recordChange, lines };
}

function countSchemaChanges(previous, next, add) {
  if (next === null) return add('removed schema file');
  let before;
  try {
    before = JSON.parse(previous || '{}');
  } catch {
    return add('repaired schema file');
  }
  const after = JSON.parse(next);
  const inputChanged = !isDeepStrictEqual(before?.inputSchema, after.inputSchema);
  const resultChanged = !isDeepStrictEqual(before?.resultSchema, after.resultSchema);
  if (inputChanged) add('input schema');
  if (resultChanged) add('result schema');
  if (!inputChanged && !resultChanged) add('recipe schema file');
}

const sectionLabels = {
  accuracy: 'accuracy section',
  input: 'input table',
  usage: 'usage section',
  summary: 'README introduction',
  quickstart: 'quickstart example',
};

function countSections(previous, next, add) {
  const before = generatedSections(previous);
  const after = generatedSections(next);
  for (const name of new Set([...before.keys(), ...after.keys()])) {
    const original = before.get(name)?.body;
    const updated = after.get(name)?.body;
    if (original === updated) continue;
    if (name === 'catalog') countCatalogChanges(original ?? '', updated ?? '', add);
    else if (name.startsWith('comparison-')) add('API comparison section');
    else add(sectionLabels[name] ?? 'generated section');
  }
}

function countCatalogChanges(previous, next, add) {
  const before = catalogEntries(previous);
  const after = catalogEntries(next);
  const introductions = countChanges(before.introductions, after.introductions);
  const descriptions = countChanges(before.descriptions, after.descriptions);
  const rows = countChanges(before.rows, after.rows);
  add('collection introduction', introductions);
  add('catalog description', descriptions);
  add('catalog row', rows);
  if (!introductions && !descriptions && !rows) add('catalog update');
}

function catalogEntries(markdown) {
  const introductions = new Map();
  const descriptions = new Map();
  const rows = new Map();
  let heading = '';
  for (const token of lexer(markdown)) {
    if (token.type === 'heading') heading = token.text;
    if (token.type === 'paragraph' && heading)
      introductions.set(heading, (introductions.get(heading) ?? '') + token.text + '\n');
    if (token.type !== 'table') continue;
    for (const [recipe, call, description] of token.rows) {
      rows.set(`${heading}/${recipe.text}`, call?.text ?? '');
      if (description) descriptions.set(recipe.text, description.text);
    }
  }
  return { introductions, descriptions, rows };
}

function countChanges(before, after) {
  const keys = new Set([...before.keys(), ...after.keys()]);
  return [...keys].filter((key) => before.get(key) !== after.get(key)).length;
}

function countPageChanges(previous, next, add) {
  const before = JSON.parse(previous || '{}');
  const after = JSON.parse(next);
  for (const page of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (!before[page]) add('new page');
    else if (!after[page]) add('removed page');
    else if (before[page].updatedAt !== after[page].updatedAt) add('page date change');
    else if (isLegacyHash(before[page].hash) && !isLegacyHash(after[page].hash))
      add('migrated page checksum');
    else if (before[page].hash !== after[page].hash) add('same-day page update');
  }
}
