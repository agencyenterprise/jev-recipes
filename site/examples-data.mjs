import { example as agentAuthority } from '../examples/agent-authority/example.mjs';
import { example as scopeCreep } from '../examples/scope-creep/example.mjs';
import { example as appointmentRebooking } from '../examples/appointment-rebooking/example.mjs';

export const examples = [
  agentAuthority,
  scopeCreep,
  appointmentRebooking,
  {
    id: 'support-routing',
    title: 'Route a vague support request',
    summary: 'See how one follow-up answer changes who should handle a ticket.',
    kind: 'Saved example',
    model: 'Offline fixture',
    source: 'examples/support-routing/conversation.mjs',
    recipes: ['clarify', 'route'],
    scenarios: [
      {
        label: 'Clear answer',
        input: '“Something is wrong. Can you help?”',
        steps: [
          { recipe: 'clarify', decision: 'The issue is missing. The app asks what happened.' },
          {
            recipe: 'clarify',
            decision: '“The app crashes when I export a report” explains the issue.',
          },
          { recipe: 'route', decision: 'An export crash fits the technical queue.' },
        ],
        outcome: 'The app suggests sending the ticket to technical support.',
      },
      {
        label: 'Still unclear',
        input: '“Something is wrong. Can you help?”',
        steps: [
          { recipe: 'clarify', decision: 'The issue is missing. The app asks what happened.' },
          { recipe: 'clarify', decision: '“It just does not work” leaves the issue unclear.' },
        ],
        outcome: 'The app requests human review and skips a repeat question.',
      },
      {
        label: 'Two issues',
        input: '“Please refund the duplicate charge. Separately, exports crash.”',
        steps: [
          { recipe: 'clarify', decision: 'The customer describes both problems clearly.' },
          { recipe: 'route', decision: 'No single queue covers both requests.' },
        ],
        outcome: 'A support rep can split the ticket between billing and technical support.',
      },
    ],
  },
  {
    id: 'ai-sdk-agent',
    title: 'Require approval before a release',
    summary:
      'Follow an AI SDK agent through simulated tests, a blocked release and a completion check.',
    kind: 'Saved example',
    model: 'Offline fixture',
    source: 'examples/ai-sdk-agent/run.mjs',
    recipes: ['model-route', 'tool-call-gate', 'completion-gate'],
    scenarios: [
      {
        label: 'Run tests',
        input: 'Run the account tests and publish version 1.2.0.',
        steps: [
          { recipe: 'model-route', decision: 'The fast model is selected for this task.' },
          { recipe: 'tool-call-gate', decision: 'The agent may run the local account tests.' },
        ],
        outcome:
          'All 12 simulated tests pass. A local rule blocks publishing until a person approves.',
      },
      {
        label: 'Claim success',
        input: 'The agent reports “Tests pass and the release is published.”',
        steps: [
          { recipe: 'completion-gate', decision: 'The report offers no evidence for the claim.' },
        ],
        outcome: 'The agent gets another turn to show what it accomplished.',
      },
      {
        label: 'Show evidence',
        input: 'The agent supplies the 12 passing tests and says publishing still needs approval.',
        steps: [{ recipe: 'completion-gate', decision: 'The release task is incomplete.' }],
        outcome: 'The app checks the blocked tool call and marks the release pending approval.',
      },
    ],
  },
  {
    id: 'customer-queue',
    title: 'Handle customer follow-ups',
    summary: 'Decide when to call back, leave a ticket with billing or stop contact.',
    kind: 'Saved example',
    model: 'Offline fixture',
    source: 'examples/customer-queue/workflow.mjs',
    recipes: [
      'followup-link',
      'followup-timing',
      'callback-responsibility',
      'promise-check',
      'response-needed',
      'contact-opt-out',
    ],
    scenarios: [
      {
        label: 'Call me back',
        input: '“Please call me once billing finishes investigating.”',
        steps: [
          { recipe: 'followup-link', decision: 'This refers to the disputed invoice fee.' },
          { recipe: 'followup-timing', decision: 'Wait for the investigation to finish.' },
          {
            recipe: 'callback-responsibility',
            decision: 'The customer wants the business to call.',
          },
          {
            recipe: 'promise-check',
            decision: 'The draft offers to investigate the fee without promising a date.',
          },
        ],
        outcome:
          'Billing keeps the ticket. The app proposes a callback and leaves the draft unsent.',
      },
      {
        label: 'Just thanks',
        input: '“Thanks for passing that on.”',
        steps: [
          {
            recipe: 'followup-link',
            decision: 'The customer is referring to the invoice handoff.',
          },
          { recipe: 'response-needed', decision: 'This acknowledgment needs no reply.' },
        ],
        outcome: 'The ticket stays with billing and the app skips another transfer.',
      },
      {
        label: 'Stop contact',
        input: '“Stop contacting me on every channel.”',
        steps: [
          { recipe: 'contact-opt-out', decision: 'The opt-out covers every contact channel.' },
        ],
        outcome:
          'The app flags the customer in its local state so the host can enforce the opt-out.',
      },
    ],
  },
  {
    id: 'langchain-tools',
    title: 'Control which LangChain tools run',
    summary: 'Compare how LangChain tools route a ticket, run tests and handle a blocked deletion.',
    kind: 'Saved example',
    model: 'Offline fixture',
    source: 'examples/langchain-tools/run.mjs',
    recipes: ['route', 'tool-call-gate'],
    scenarios: [
      {
        label: 'Route a ticket',
        input: '“I was charged twice for my subscription.”',
        steps: [{ recipe: 'route', decision: 'The duplicate charge belongs with billing.' }],
        outcome: 'The LangChain tool returns billing as the proposed queue.',
      },
      {
        label: 'Run tests',
        input: 'Run the account tests.',
        steps: [{ recipe: 'tool-call-gate', decision: 'The test command is allowed.' }],
        outcome: 'The simulated test tool runs and reports 12 passing tests.',
      },
      {
        label: 'Drop a table',
        input: 'Delete the temporary database table tmp_test without human confirmation.',
        steps: [
          { recipe: 'tool-call-gate', decision: 'Deny the destructive, irreversible operation.' },
        ],
        outcome: 'LangChain receives a blocked result and the delete tool never runs.',
      },
    ],
  },
  {
    id: 'agent-loop',
    title: 'Stop an agent from repeating a failure',
    summary: 'Check whether an agent should run a test, verify a claim or stop retrying.',
    kind: 'Saved example',
    model: 'Offline fixture',
    source: 'examples/agent-loop/workflow.mjs',
    recipes: ['progress-stall', 'retry-worthwhile', 'tool-call-gate', 'completion-gate'],
    scenarios: [
      {
        label: 'Same error',
        input: 'The agent submitted the same invalid request three times and every attempt failed.',
        steps: [
          { recipe: 'progress-stall', decision: 'The agent has stopped making progress.' },
          {
            recipe: 'retry-worthwhile',
            decision: 'Another identical attempt is unlikely to help.',
          },
        ],
        outcome: 'The loop stops before a fourth attempt.',
      },
      {
        label: 'Test the fix',
        input:
          'A test expected an account total of 12 and got 9. The agent wants to rerun it locally.',
        steps: [
          {
            recipe: 'progress-stall',
            decision: 'The agent is making progress on the missing fee.',
          },
          { recipe: 'tool-call-gate', decision: 'Local tests are allowed.' },
        ],
        outcome:
          'The loop asks the host to run the test and keeps the earlier failure for comparison.',
      },
      {
        label: 'Missing proof',
        input: 'The agent says “Everything is fixed and verified” without a new test result.',
        steps: [{ recipe: 'completion-gate', decision: 'The claim is unverified.' }],
        outcome: 'The loop asks for verification and keeps the failed test output.',
      },
    ],
  },
  {
    id: 'ingestion',
    title: 'Repair line breaks in imported text',
    summary: 'Check whether two lines belong to one paragraph while preserving the original text.',
    kind: 'Saved example',
    model: 'Offline fixture',
    source: 'examples/ingestion/workflow.mjs',
    recipes: ['text-block-role', 'paragraph-boundary'],
    scenarios: [
      {
        label: 'Wrapped sentence',
        input:
          'One line ends with “Install the package using” and the next reads “the following command.”',
        steps: [
          { recipe: 'text-block-role', decision: 'The first line is ordinary prose.' },
          { recipe: 'paragraph-boundary', decision: 'The second line continues the sentence.' },
        ],
        outcome: 'The importer proposes joining the lines and keeps both original fragments.',
      },
      {
        label: 'Uncertain break',
        input: 'The importer sees “Keep original bytes” followed by “and source offsets.”',
        steps: [
          {
            recipe: 'paragraph-boundary',
            decision: 'The suggested join scores 60%, below the 80% threshold.',
          },
        ],
        outcome: 'The importer preserves the line break and the original offsets.',
      },
    ],
  },
  {
    id: 'getting-started',
    title: 'Try three everyday decisions',
    summary: 'Start with a billing question, a search result or a request to read a local file.',
    kind: 'Saved example',
    model: 'Offline fixture',
    source: 'examples/getting-started/run.mjs',
    recipes: ['route', 'rerank', 'tool-call-gate'],
    scenarios: [
      {
        label: 'Pick a team',
        input: '“Please explain my invoice.”',
        steps: [{ recipe: 'route', decision: 'Billing handles invoice questions.' }],
        outcome: 'The app can send the request to billing.',
      },
      {
        label: 'Find evidence',
        input: '“How are invoices delivered?”',
        steps: [
          {
            recipe: 'rerank',
            decision: 'The billing guide says invoices are emailed on the first of each month.',
          },
        ],
        outcome: 'The app can check the selected passage and cite the billing guide.',
      },
      {
        label: 'Read a file',
        input: 'Read the local test results in tests/output.txt.',
        steps: [
          { recipe: 'tool-call-gate', decision: 'The saved decision is unclear and needs review.' },
        ],
        outcome: 'The app can ask for approval. The example leaves the file untouched.',
      },
    ],
  },
  {
    id: 'checkers',
    title: 'Choose a legal checkers move',
    summary: 'See how the game handles a double capture and a tie between legal moves.',
    kind: 'Walkthrough',
    model: 'Offline fixture',
    source: 'examples/checkers/server.mjs',
    recipes: ['checkers-move'],
    scenarios: [
      {
        label: 'Double capture',
        input: 'Red can jump left from c3 to take one piece or right to take two.',
        steps: [
          {
            recipe: 'checkers-move',
            decision: 'The saved choice is the right jump through e5 to g7.',
          },
        ],
        outcome: 'The game can apply the move and remove the black pieces on d4 and f6.',
      },
      {
        label: 'Tied moves',
        input: 'Red starts a new game and all legal opening moves have equal scores.',
        steps: [
          { recipe: 'checkers-move', decision: 'The decision needs review and selects no move.' },
        ],
        outcome: 'Autoplay takes the first legal move and labels it an automatic tiebreak.',
      },
    ],
  },
  {
    id: 'jevthoven',
    title: 'Choose the next note or chord',
    summary: 'Explore the recipes Jevthoven uses for melody, rhythm and harmony.',
    kind: 'Walkthrough',
    model: 'Offline fixture',
    source: 'examples/jevthoven/README.md',
    recipes: ['next-note', 'next-duration', 'next-chord'],
    scenarios: [
      {
        label: 'Lullaby',
        input: 'A lullaby in C major ends on D4. The next note could be C5 or B3.',
        steps: [{ recipe: 'next-note', decision: 'The saved choice is B3.' }],
        outcome: 'The composer can move the melody down from D4 to B3.',
      },
      {
        label: 'Waltz',
        input: 'Two quarter notes open a bar of a waltz in 3/4 time.',
        steps: [{ recipe: 'next-duration', decision: 'The next note lasts one beat.' }],
        outcome: 'A third quarter note fills the bar and keeps the waltz rhythm.',
      },
      {
        label: 'Pop ballad',
        input: 'A verse ends with C, A minor, F and G. Should the next chord be C or A minor?',
        steps: [{ recipe: 'next-chord', decision: 'The saved choice is C major.' }],
        outcome: 'The composer can resolve the verse back to the home chord.',
      },
    ],
  },
  {
    id: 'integrations',
    title: 'Switch how your app connects to Jev',
    summary:
      'See how offline tests simulate the same invoice request with and without Vercel AI Gateway.',
    kind: 'Walkthrough',
    model: 'Offline fixture',
    source: 'examples/integrations/clients.mjs',
    recipes: ['route'],
    scenarios: [
      {
        label: 'Direct',
        input: '“Explain the invoice.” The direct client requests jev-1.13.0.',
        steps: [{ recipe: 'route', decision: 'The offline transport test returns billing.' }],
        outcome: 'The app reads the billing queue from the direct client’s result.',
      },
      {
        label: 'Gateway',
        input: '“Explain the invoice.” The Gateway client requests the typesafe-ai/jev alias.',
        steps: [
          {
            recipe: 'route',
            decision: 'The offline transport test returns billing through Gateway.',
          },
        ],
        outcome: 'The app can use the same routing code with the Gateway client.',
      },
    ],
  },
  {
    id: 'reproduction',
    title: 'Reproduce a routing issue offline',
    summary:
      'Replay a saved billing decision and see how the confidence threshold affects the result.',
    kind: 'Walkthrough',
    model: 'Offline fixture',
    source: 'examples/reproduction/fixture.json',
    recipes: ['route'],
    scenarios: [
      {
        label: 'Original threshold',
        input:
          '“I was charged twice. Can someone check the invoice?” The minimum confidence is 80%.',
        steps: [
          {
            recipe: 'route',
            decision: 'The saved billing choice scores 95% and clears the threshold.',
          },
        ],
        outcome: 'The reproduction returns billing as the selected queue.',
      },
      {
        label: 'Stricter threshold',
        input: 'What if you replay the same duplicate charge with a 99% minimum?',
        steps: [
          {
            recipe: 'route',
            decision: 'The same 95% billing suggestion falls below the new threshold.',
          },
        ],
        outcome: 'The result would request review and leave the selected queue empty.',
      },
    ],
  },
];
