import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { markdownContent, sameCode } from './generated-content.mjs';
import { siteDocPath } from './site-docs.mjs';

export const updateLedgerPath = 'site/updated.json';

export async function readPageDates(root) {
  const previous = await readLedger(root);
  const today = new Date().toISOString().slice(0, 10);
  const pages = new Map();

  function addRecipe(recipe, guide) {
    const { id, metadata, inputSchema, resultSchema, evidence } = recipe;
    const serialize = (readme) =>
      JSON.stringify({ readme, metadata, inputSchema, resultSchema, evidence });
    const normalized = markdownContent(guide.content);
    record(`recipes/${id}`, serialize(normalized), (hash) =>
      matchesPreviousGuide(hash, serialize, guide, normalized),
    );
  }

  async function render(siteDocs) {
    for (const name of siteDocs) {
      const text = await readFile(join(root, siteDocPath(name)), 'utf8');
      record(`docs/${name}`, markdownContent(text), (hash) => hash === digest(text));
    }
    const { showcasePages } = await import('../../site/showcase.mjs');
    for (const page of showcasePages) {
      const name = page.path.slice(1, -1);
      record(name, showcaseContent(page), (hash) => hash === digest(JSON.stringify(page)));
    }
    const sorted = [...pages].sort(([a], [b]) => a.localeCompare(b, 'en'));
    return JSON.stringify(Object.fromEntries(sorted), null, 2) + '\n';
  }

  function record(name, content, matchesLegacy) {
    const prior = previous[name];
    const hash = `v2:${digest(content)}`;
    const unchanged =
      prior?.hash === hash || (isLegacyHash(prior?.hash) && matchesLegacy(prior.hash));
    pages.set(name, { hash, updatedAt: unchanged ? prior.updatedAt : today });
  }

  return { addRecipe, render };
}

export function isLegacyHash(hash) {
  return /^[a-f\d]{16}$/.test(hash);
}

async function readLedger(root) {
  try {
    return JSON.parse(await readFile(join(root, updateLedgerPath), 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return {};
    throw error;
  }
}

function matchesPreviousGuide(hash, serialize, { original, content }, normalized) {
  if (hash === digest(serialize(content))) return true;
  if (hash === digest(serialize(original)) && markdownContent(original) === normalized) return true;

  const example = /<!-- BEGIN GENERATED: usage -->[\s\S]*?```ts\n([\s\S]*?)\n```/;
  const saved = original.match(example)?.[1];
  const generated = content.match(example)?.[1];
  if (!saved || !generated || !sameCode(saved, generated)) return false;
  return hash === digest(serialize(content.replace(generated, () => saved)));
}

function showcaseContent(page) {
  if (!page.content) return JSON.stringify(page);
  const content = page.content.replace(
    /<(pre|code|textarea|script|style)\b[^>]*>[\s\S]*?<\/\1>|\s*\n\s*/gi,
    (match) => (match.startsWith('<') ? match : ' '),
  );
  return JSON.stringify({ ...page, content });
}

function digest(content) {
  return createHash('sha256').update(content).digest('hex').slice(0, 16);
}
