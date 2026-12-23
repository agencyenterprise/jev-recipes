import { choice, noul } from '@typesafe-ai/sdk';
import { evaluateWithJev } from './client.js';
import { parseChoiceAnswer, parseYesProbability } from './answers.js';
import { asDecisionInstruction, parseDecisionState } from './decisions.js';
import { labelQuestionsSchema } from './schema.js';
import type { LabelQuestion, LabelQuestions, RecipeOptions } from './schema.js';

export async function evaluateChoiceWithLabels<Verdict extends string, Label extends string>(
  state: Record<string, unknown>,
  instruction: string,
  criteria: Record<Verdict, string>,
  labels: Record<Label, LabelQuestion>,
  options: RecipeOptions = {},
  questionName = 'decision',
) {
  const definitions = labelQuestionsSchema.parse(labels);
  if (Object.hasOwn(definitions, questionName))
    throw new Error(`Label names must not include the choice question name "${questionName}".`);

  const response = await evaluateWithJev(
    {
      state: parseDecisionState(state),
      questions: {
        [questionName]: choice(asDecisionInstruction(instruction), { ...criteria }),
        ...buildLabelQuestions(definitions),
      },
    },
    options,
  );

  const verdicts = Object.keys(criteria) as Verdict[];
  const answer = parseChoiceAnswer(response.answers[questionName], verdicts);
  return {
    verdict: answer.choice,
    confidence: answer.confidence,
    probabilities: answer.probabilities,
    labels: readLabelMeasurements(response.answers, Object.keys(definitions) as Label[]),
    model: response.model,
    usage: response.usage,
  };
}

function buildLabelQuestions(definitions: LabelQuestions) {
  return Object.fromEntries(
    Object.entries(definitions).map(([name, { instruction, criteria }]) => [
      name,
      noul(asDecisionInstruction(instruction), criteria),
    ]),
  );
}

function readLabelMeasurements<Label extends string>(
  answers: Record<string, unknown>,
  labels: Label[],
) {
  return Object.fromEntries(
    labels.map((label) => {
      const probability = parseYesProbability(answers[label]);
      return [label, { probability, confidence: Math.max(probability, 1 - probability) }];
    }),
  ) as Record<Label, { probability: number; confidence: number }>;
}
