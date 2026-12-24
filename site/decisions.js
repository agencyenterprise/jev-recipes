const decisions = [
  {
    label: 'Keep an agent in scope',
    question: 'How do I stop an agent from making changes outside its assigned task?',
    signals: [
      /\b(agent|assistant|tool|coding|task)\b/,
      /\b(scope|outside|beyond|assigned|overreach|unauthorized)\b/,
    ],
    matches: {
      'action-scope': 'Check whether the proposed change is part of the work the user requested.',
      'tool-call-gate': 'Review the actual tool call against policy before anything runs.',
      'action-reversibility': 'Flag changes that would be difficult to undo.',
      'goal-drift': 'Catch a step that steers the agent away from the original goal.',
    },
  },
  {
    label: 'Check a completion claim',
    question: 'My agent says it finished. Does the evidence prove the work is done?',
    signals: [
      /\b(agent|task|work|evidence|tests?)\b/,
      /\b(done|complete|completed|finished|passed|success)\b/,
    ],
    matches: {
      'completion-gate': 'Check whether the claimed result meets the task and has evidence.',
      'step-complete': 'Inspect a single step before advancing the workflow.',
      'result-outcome': 'Decide whether a tool result shows success or failure.',
    },
  },
  {
    label: 'Route a request',
    question: 'Which team should handle this customer support ticket?',
    signals: [
      /\b(customer|support|tickets?|requests?)\b/,
      /\b(team|handle|route|routing|queue|triage|assign)\b/,
    ],
    matches: {
      route: 'Choose one destination for a new request.',
      'route-many': 'Sort a queue of independent requests in batches.',
      clarify: 'Find out what to ask if the customer left out a key detail.',
    },
  },
  {
    label: 'Verify an answer',
    question: 'Do the sources actually support this claim?',
    signals: [
      /\b(claims?|answer|statement|citations?)\b/,
      /\b(sources?|evidence|support|verify|grounded|prove)\b/,
    ],
    matches: {
      verify: 'Check a claim against the evidence you supply.',
      'citation-match': 'Check whether a specific citation supports the claim beside it.',
      'evidence-conflict': 'Identify disagreements between pieces of evidence.',
      rerank: 'Rank candidate passages before checking the claim.',
    },
  },
  {
    signals: [
      /\b(tool|agent|command|action)\b/,
      /\b(approve|approval|permission|deny|dangerous|destructive|block|run|execute)\b/,
    ],
    matches: {
      'tool-call-gate': 'Decide whether a proposed call warrants approval or refusal.',
      'action-scope': 'Check the request against the proposed action.',
      'action-reversibility': 'Estimate how hard it would be to undo the action.',
    },
  },
  {
    signals: [
      /\b(appointment|booking|visit)\b/,
      /\b(move|reschedule|cancel|rebook|available|time)\b/,
    ],
    matches: {
      'appointment-request-kind':
        'Distinguish a request to move an appointment from a cancellation.',
      'slot-fit': 'Check a proposed time against the stated constraints.',
      'confirmation-match': 'Check whether the reply confirms the specific proposal.',
    },
  },
];

export const startingQuestions = decisions.filter(({ question }) => question);

export function matchDecision(query, recipes) {
  const normalized = query.trim().toLowerCase().replace(/[-_]+/g, ' ');
  if (!normalized || recipes.some(({ id }) => id.replaceAll('-', ' ') === normalized)) return null;
  return (
    decisions.find(({ signals }) => signals.every((signal) => signal.test(normalized))) ?? null
  );
}

export function prioritizeDecision(decision, recipes, keywords) {
  if (!decision) return keywords;
  const byId = new Map(recipes.map((recipe) => [recipe.id, recipe]));
  const first = Object.keys(decision.matches)
    .map((id) => byId.get(id))
    .filter(Boolean);
  return [...first, ...keywords.filter(({ id }) => !Object.hasOwn(decision.matches, id))];
}
