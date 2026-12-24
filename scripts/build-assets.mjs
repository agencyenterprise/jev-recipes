import { cp, readFile, readdir, rm, writeFile } from 'node:fs/promises';

await cp('catalog/generated/details', 'dist/catalog/generated/details', { recursive: true });
const ticketArchive = await readFile(
  'evals/evidence/route-many/development-c30b065e-4c4c-4b67-ae1a-4f9803f233d6/run.json.gz',
);
await writeFile(
  'dist/cli/ticket-archive.js',
  `export default '${ticketArchive.toString('base64')}';\n`,
);
for (const entry of await readdir('dist/recipes', { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  await cp(`recipes/${entry.name}/demo.json`, `dist/recipes/${entry.name}/demo.json`);
  for (const extension of ['js', 'd.ts']) {
    await rm(`dist/recipes/${entry.name}/metadata.${extension}`, { force: true });
  }
}
