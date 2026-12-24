import { z } from 'zod';
import { decisionResponseSchema, nonEmptyText, recipeCategorySchema } from '../src/schema.js';
import { recipeNameSchema } from '../catalog/schema.js';

const positional = nonEmptyText.refine((value) => !value.startsWith('--'), 'Expected a value.');
const limitArgument = z
  .string()
  .regex(/^[1-9]\d*$/)
  .refine((value) => Number.isSafeInteger(Number(value)), 'Expected a positive whole number.');
const listArguments = z
  .array(z.string())
  .superRefine((args, context) => {
    if (args[0] !== 'list') {
      context.addIssue({ code: 'custom', message: 'Expected list.' });
      return;
    }
    let index = 1;
    if (args[index] !== undefined && !args[index]!.startsWith('--')) {
      if (!positional.safeParse(args[index]).success)
        context.addIssue({ code: 'custom', message: 'Expected a search query.' });
      index++;
    }
    const seen = new Set<string>();
    while (index < args.length) {
      const flag = args[index]!;
      const value = args[index + 1];
      const valid =
        flag === '--category'
          ? recipeCategorySchema.safeParse(value).success
          : flag === '--limit' && limitArgument.safeParse(value).success;
      if (!valid || seen.has(flag)) {
        context.addIssue({
          code: 'custom',
          message: 'Expected --category <category> or --limit <count>, once each.',
        });
        return;
      }
      seen.add(flag);
      index += 2;
    }
  })
  .transform((args) => args as ['list', ...string[]]);
const shadowFlag = z.enum(['--ask', '--deny']);
const shadowArguments = z.union([
  z
    .tuple([z.literal('shadow'), positional.optional()])
    .transform(([, source]) => shadowCommand(source)),
  z
    .tuple([z.literal('shadow'), shadowFlag, positional])
    .transform(([, flag, tool]) => shadowCommand(undefined, flag, tool)),
  z
    .tuple([z.literal('shadow'), positional, shadowFlag, positional])
    .transform(([, source, flag, tool]) => shadowCommand(source, flag, tool)),
]);

function shadowCommand(source?: string, flag?: z.infer<typeof shadowFlag>, tool?: string) {
  const rules: Record<string, 'ask' | 'deny'> = tool
    ? { [tool]: flag === '--deny' ? 'deny' : 'ask' }
    : {};
  return ['shadow', { source, rules }] as const;
}

export const commandArgumentsSchema = z.union([
  z.tuple([z.enum(['--help', '-h'])]),
  z.tuple([z.literal('--version')]),
  listArguments,
  z.tuple([z.literal('evidence'), recipeNameSchema.optional()]),
  shadowArguments,
  z.tuple([z.literal('demo'), z.union([recipeNameSchema, z.literal('all')])]),
  z.tuple([z.literal('demo'), z.enum(['route', 'route-many']), z.literal('--compare')]),
  z.tuple([z.enum(['example', 'describe']), recipeNameSchema]),
  z.tuple([z.literal('run'), recipeNameSchema, nonEmptyText]),
]);
export const demoFixtureSchema = z.object({ input: z.unknown(), response: decisionResponseSchema });
export type DemoFixture = z.infer<typeof demoFixtureSchema>;
