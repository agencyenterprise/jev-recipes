import { describeRecipe } from '../catalog/index.js';
import { loadRecipe } from '../catalog/runner.js';
import type { RecipeName } from '../catalog/schema.js';
import type { RecipeOptions } from '../src/schema.js';
import { resolveRecipeOptions } from './shared.js';

export type RecipeToolOptions = RecipeOptions & { description?: string };

export type RecipeToolOutput = Record<string, unknown> | null;

export type RecipeToolDefinition = {
  name: RecipeName;
  description: string;
  inputSchema: Record<string, unknown>;
  execute: (input: unknown, signal?: AbortSignal) => Promise<RecipeToolOutput>;
};

export function defineRecipeTool(
  name: RecipeName,
  options: RecipeToolOptions = {},
): RecipeToolDefinition {
  const { description, ...recipeOptions } = options;
  const recipe = describeRecipe(name);
  const summary =
    description ??
    (recipe.useWhen ? `${recipe.description} Use when: ${recipe.useWhen}` : recipe.description);
  return {
    name: recipe.id,
    description: summary,
    inputSchema: recipe.inputSchema,
    execute: async (input, signal) => {
      const run = await loadRecipe(name);
      const result = await run(input, resolveRecipeOptions(recipeOptions, signal));
      return result as RecipeToolOutput;
    },
  };
}
