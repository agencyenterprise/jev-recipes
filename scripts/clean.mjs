import { rm } from 'node:fs/promises';

const compiledLibrary = new URL('../dist', import.meta.url);
await rm(compiledLibrary, { recursive: true, force: true, maxRetries: 3 });
