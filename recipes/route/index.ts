import { evaluateChoice } from '../../src/decisions.js';
import type { RecipeOptions } from '../../src/schema.js';
import { routeInputSchema, routeResultSchema } from './schema.js';
import type { RouteInput, RouteResult } from './schema.js';

export function route<Routes extends RouteInput['routes']>(
  input: Omit<RouteInput, 'routes'> & { routes: Routes },
  options?: RecipeOptions,
): Promise<RouteDecision<RouteName<Routes>>>;
export async function route(input: RouteInput, options: RecipeOptions = {}): Promise<RouteResult> {
  const { request, routes, minConfidence = 0.8 } = routeInputSchema.parse(input);
  const decision = await evaluateChoice(
    { request },
    'Choose the single route that best handles request. Use __review__ when no route clearly fits.',
    {
      ...routes,
      __review__: 'The request is ambiguous, no route fits, or more information is needed.',
    },
    options,
    'route',
  );
  const suggestedRoute = decision.verdict === '__review__' ? null : decision.verdict;
  const requiresReview = suggestedRoute === null || decision.confidence < minConfidence;

  return routeResultSchema.parse({
    status: requiresReview ? 'review' : 'ready',
    route: requiresReview ? null : suggestedRoute,
    suggestedRoute,
    confidence: decision.confidence,
    probabilities: decision.probabilities,
    model: decision.model,
    usage: decision.usage,
  });
}

type RouteName<Routes> = Routes extends unknown ? `${keyof Routes & (string | number)}` : never;

type RouteDecision<Name extends string> = RouteResult &
  (
    | { status: 'ready'; route: Name; suggestedRoute: Name }
    | { status: 'review'; route: null; suggestedRoute: Name | null }
  );

export { routeInputSchema, routeResultSchema } from './schema.js';
export type { RouteInput, RouteResult } from './schema.js';
