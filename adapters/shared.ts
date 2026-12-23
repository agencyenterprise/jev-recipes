import type { RecipeOptions } from '../src/schema.js';

export function requireText(value: string | undefined, description: string): string {
  if (!value) throw new Error(`Cannot derive ${description}; supply it explicitly.`);
  return value;
}

export function withSignal(options: RecipeOptions, signal: AbortSignal | undefined): RecipeOptions {
  const { client, model } = options;
  const chosen = options.signal ?? signal;
  return {
    ...(client === undefined ? {} : { client }),
    ...(model === undefined ? {} : { model }),
    ...(chosen === undefined ? {} : { signal: chosen }),
  };
}
