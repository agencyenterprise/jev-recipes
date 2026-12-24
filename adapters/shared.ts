import type { RecipeOptions } from '../src/schema.js';

export function requireText(value: string | undefined, description: string): string {
  if (!value) throw new Error(`Cannot derive ${description}; supply it explicitly.`);
  return value;
}

export function ensureInvocationIsActive(
  guardSignal?: AbortSignal,
  invocationSignal?: AbortSignal,
) {
  guardSignal?.throwIfAborted();
  invocationSignal?.throwIfAborted();
}

export function resolveRecipeOptions(
  options: RecipeOptions,
  invocationSignal?: AbortSignal,
): RecipeOptions {
  const { client, model } = options;
  const signal = options.signal ?? invocationSignal;
  return {
    ...(client === undefined ? {} : { client }),
    ...(model === undefined ? {} : { model }),
    ...(signal === undefined ? {} : { signal }),
  };
}
