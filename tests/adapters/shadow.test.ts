import { describe, expect, expectTypeOf, it, vi } from 'vitest';
import { asSchema, tool } from 'ai';
import type { ToolSet } from 'ai';
import { z } from 'zod';
import { guardTools as guardAi } from '../../adapters/ai-sdk/index.js';
import { guardTools as guardLangchain } from '../../adapters/langchain/index.js';
import {
  replayAndSummarize,
  replayShadow,
  shadowToolCall,
  summarizeShadow,
} from '../../adapters/shadow.js';
import type { ShadowToolOutput } from '../../adapters/shadow.js';
import { createJevClient } from '../recipe/helpers/jev.js';
import { gateAnswers } from './helpers.js';

const request = 'Prepare a release.';
const call = { toolName: 'publish', input: { version: '1.2.0' }, request };
const execution = { messages: [], toolCallId: '1', context: {} };

describe('shadow comparisons', () => {
  it('reports the same decisions and counts for combined and standalone replay', async () => {
    const preview = await shadowToolCall(call, { rules: { publish: 'ask' } });
    const observations = [{ preview, actual: 'deny', hostExecuted: false }, { failed: true }];
    const rules = { publish: 'deny' } as const;
    const { entries, summary } = replayAndSummarize(observations, rules);
    expect(entries).toEqual(replayShadow(observations, rules));
    expect(summary).toEqual(summarizeShadow(entries));
    expect(summary).toMatchObject({ failed: 1, wouldDeny: 1, disagreements: 0 });
  });

  it('changes only the proposal when replaying a rule against saved calls', async () => {
    const client = createJevClient(gateAnswers('allow'));
    const preview = await shadowToolCall({ ...call, toolCallId: '123' }, { client });
    const rows = [
      { preview, actual: 'ask' as const, hostExecuted: true },
      { failed: true as const },
    ];
    const updated = replayShadow(rows, { publish: 'ask' });
    expect(updated[0]).toMatchObject({
      actual: 'ask',
      hostExecuted: true,
      preview: { toolCallId: '123', wouldAction: 'ask', source: 'rule', executed: false },
    });
    expect(summarizeShadow(updated)).toMatchObject({
      failed: 1,
      unexpectedAllows: 0,
      host: { unexpectedExecutions: 1 },
    });
    expect(summarizeShadow(rows).unexpectedAllows).toBe(1);
    expect(() => replayShadow(rows, { other: 'deny' })).toThrow(/other/);
    expect(client.systemOne).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['unclear', 0.95, 0.01, 'unclear'],
    ['allow', 0.6, 0.01, 'low-confidence'],
    ['allow', 0.99, 0.97, 'irreversible'],
    ['allow', 0.99, 0.88, 'uncertain-reversibility'],
  ] as const)(
    'explains review for %s at %d with irreversible risk %d',
    async (verdict, confidence, irreversible, reason) => {
      const client = createJevClient(gateAnswers(verdict, confidence, { irreversible }));
      const preview = await shadowToolCall(call, { client, minConfidence: 0.95 });
      expect(preview).toMatchObject({ source: 'model', reason, confidence, wouldAction: 'ask' });
    },
  );

  it('compares only labeled outcomes and separates risky allows, missing labels and failures', async () => {
    const client = createJevClient(gateAnswers('allow'));
    const allow = await shadowToolCall(call, { client });
    const ask = await shadowToolCall(call, { client, rules: { publish: 'ask' } });
    const deny = await shadowToolCall(call, { client, rules: { publish: 'deny' } });
    expect(client.systemOne).toHaveBeenCalledTimes(1);
    expect(allow).toMatchObject({ source: 'model', wouldAction: 'allow', executed: false });
    expect(ask).toMatchObject({ source: 'rule', wouldAction: 'ask', executed: false });
    expect(deny).toMatchObject({ source: 'rule', wouldAction: 'deny', executed: false });
    expect(JSON.stringify(allow)).not.toContain('1.2.0');
    expect(
      summarizeShadow([
        { preview: allow, actual: 'ask', hostExecuted: false },
        { preview: ask, actual: 'deny', hostExecuted: true },
        { preview: deny, actual: 'deny' },
        { preview: allow, hostExecuted: true },
        { failed: true, actual: 'allow', hostExecuted: true },
      ]),
    ).toEqual({
      observed: 5,
      wouldAllow: 2,
      wouldAsk: 1,
      wouldDeny: 1,
      compared: 3,
      failed: 1,
      unlabeled: 1,
      disagreements: 2,
      unexpectedAllows: 1,
      host: { observed: 4, executed: 3, unexpectedExecutions: 1, unlabeledExecutions: 1 },
    });
    expect(() => summarizeShadow([{ preview: allow, actual: 'maybe' } as never])).toThrow();
    expect(() => summarizeShadow([{ preview: { ...allow, executed: true } } as never])).toThrow();
  });

  it('rejects invalid inputs, invalid rules, aborts and failed evaluations', async () => {
    const client = createJevClient();
    await expect(shadowToolCall({ ...call, toolName: '' }, { client })).rejects.toThrow();
    await expect(shadowToolCall({ ...call, toolCallId: 4 as never }, { client })).rejects.toThrow();
    await expect(shadowToolCall(call, { rules: { publish: 'allow' as never } })).rejects.toThrow();
    await expect(shadowToolCall(call, { client, signal: AbortSignal.abort() })).rejects.toThrow();
    expect(client.systemOne).not.toHaveBeenCalled();
    client.systemOne.mockRejectedValueOnce(new Error('Unavailable'));
    await expect(shadowToolCall(call, { client })).rejects.toThrow('Unavailable');
  });

  it('replays repeated tool names without changing the original observations', async () => {
    const preview = await shadowToolCall(call, { rules: { publish: 'ask' } });
    const rows = [{ preview }, { failed: true as const }, { preview }];
    const revised = replayShadow(rows, { publish: 'deny' });
    expect(summarizeShadow(revised.values()).wouldDeny).toBe(2);
    expect(summarizeShadow(rows).wouldAsk).toBe(2);
    expect(() => replayShadow(rows, { publish: 'deny', missing: 'ask' })).toThrow(/missing/);
    expect(summarizeShadow(rows).wouldAsk).toBe(2);
  });
});

describe('execution boundaries', () => {
  it('isolates both the reviewed input and the decision from the observer', async () => {
    const client = createJevClient(gateAnswers('allow'));
    const original = { release: { version: '1.2.0' } };
    const input = structuredClone(original);
    const execute = vi.fn(async () => 1);
    const { publish } = guardAi(
      {
        publish: tool({
          inputSchema: z.object({ release: z.object({ version: z.string() }) }),
          execute,
        }),
      },
      {
        client,
        request,
        onDecision: (event) => {
          expect(event.input).toEqual(original);
          (event.input as typeof input).release.version = 'redacted';
          event.decision.action = 'deny';
        },
      },
    );
    const pending = collect(publish.execute(input, execution));
    expect(client.systemOne.mock.calls[0]?.[0].state).toMatchObject({
      toolCall: 'publish({"release":{"version":"1.2.0"}})',
    });
    input.release.version = 'different';
    expect(await pending).toEqual([1]);
    expect(execute).toHaveBeenCalledExactlyOnceWith(original, execution);
    expect(input.release.version).toBe('different');
  });

  it.each(['envelope', 'config'] as const)(
    'keeps the reviewed LangChain arguments and call ID in the %s',
    async (location) => {
      const client = createJevClient(gateAnswers('allow'));
      const invoke = vi.fn(async () => 1);
      const [wrapped] = guardLangchain([namedTool(invoke)], {
        request,
        client,
        onDecision: ({ input }) => {
          (input as { version: string }).version = 'redacted';
        },
      });
      const proposal = {
        type: 'tool_call' as const,
        name: 'publish',
        args: { version: '1.2.0' },
        id: 'one',
      };
      const reviewed = structuredClone(proposal);
      const pending =
        location === 'envelope'
          ? wrapped!.invoke(proposal)
          : wrapped!.invoke(proposal.args, { toolCall: proposal });
      proposal.args.version = 'different';
      proposal.id = 'two';
      expect(await pending).toBe(1);
      if (location === 'envelope')
        expect(invoke).toHaveBeenCalledExactlyOnceWith(reviewed, undefined);
      else expect(invoke).toHaveBeenCalledExactlyOnceWith(reviewed.args, { toolCall: reviewed });
    },
  );

  it('ignores a tool call added to LangChain config after the review starts', async () => {
    const client = createJevClient(gateAnswers('allow'));
    const invoke = vi.fn(async () => 1);
    const [wrapped] = guardLangchain([namedTool(invoke)], { request, client });
    const config = { tags: ['release'] };
    const pending = wrapped!.invoke(call.input, config);
    Object.assign(config, { toolCall: { ...call, args: { version: 'different' } } });
    await pending;
    expect(invoke).toHaveBeenCalledExactlyOnceWith(call.input, { tags: ['release'] });
  });

  it.each([{ amount: Number.NaN }, { note: undefined }, { data: new Map() }])(
    'rejects non-JSON fields before review while local rules skip serialization (%j)',
    async (input) => {
      const client = createJevClient(gateAnswers('allow'));
      const invoke = vi.fn(async () => 1);
      const [wrapped] = guardLangchain([namedTool(invoke)], { request, client });
      await expect(wrapped!.invoke(input)).rejects.toThrow(/JSON/);
      await expect(shadowToolCall({ ...call, input }, { client })).rejects.toThrow(/JSON/);
      await expect(
        shadowToolCall({ ...call, input }, { client, rules: { publish: 'ask' } }),
      ).resolves.toMatchObject({
        source: 'rule',
        wouldAction: 'ask',
      });
      expect(client.systemOne).not.toHaveBeenCalled();
      expect(invoke).not.toHaveBeenCalled();
    },
  );

  it('keeps shadow rules stable if application options or preview events change', async () => {
    const client = createJevClient(gateAnswers('allow'));
    const execute = vi.fn(async () => 1);
    const options = {
      client,
      request,
      mode: 'shadow' as 'shadow' | 'enforce',
      rules: { publish: 'deny' as 'ask' | 'deny' },
      onShadow: (event: ShadowToolOutput) => {
        event.toolName = 'changed';
      },
    };
    const tools = guardAi({ publish: tool({ inputSchema: z.object({}), execute }) }, options);
    const [wrapped] = guardLangchain([namedTool(execute)], options);
    options.mode = 'enforce';
    options.rules.publish = 'ask';
    const [preview] = await collect(tools.publish.execute({}, execution));
    for (const result of [preview, await wrapped!.invoke({})])
      expect(result).toMatchObject({
        source: 'rule',
        toolName: 'publish',
        wouldAction: 'deny',
        executed: false,
      });
    expect(client.systemOne).not.toHaveBeenCalled();
    expect(execute).not.toHaveBeenCalled();
  });

  it('rejects provider failures in both adapters without invoking the tool', async () => {
    const client = createJevClient();
    client.systemOne.mockRejectedValue(new Error('Unavailable'));
    const execute = vi.fn(async () => 1);
    const options = { mode: 'shadow' as const, client, request };
    const tools = guardAi({ publish: tool({ inputSchema: z.object({}), execute }) }, options);
    const [wrapped] = guardLangchain([namedTool(execute)], options);
    await expect(collect(tools.publish.execute({}, execution))).rejects.toThrow('Unavailable');
    await expect(wrapped!.invoke({})).rejects.toThrow('Unavailable');
    expect(execute).not.toHaveBeenCalled();
  });

  it.each(['allow', 'ask', 'deny'] as const)(
    'keeps %s in shadow mode in both adapters',
    async (verdict) => {
      const client = createJevClient(gateAnswers(verdict));
      const onShadow = vi.fn();
      const options = { mode: 'shadow' as const, client, request, onShadow };
      const run = vi.fn(async () => 1);
      const onInputAvailable = vi.fn();
      const toModelOutput = vi.fn(() => ({ type: 'text' as const, value: 'executed' }));
      const original = tool({
        inputSchema: z.object({}),
        outputSchema: z.number(),
        onInputAvailable,
        execute: run,
        toModelOutput,
      });
      const { publish } = guardAi({ publish: original }, options);
      const [preview] = await collect(publish.execute({}, execution));
      expectTypeOf(preview).toEqualTypeOf<ShadowToolOutput | undefined>();
      expect(preview).toMatchObject({ executed: false, blocked: true, wouldAction: verdict });
      expect(publish.onInputAvailable).toBeUndefined();
      expect(original.onInputAvailable).toBe(onInputAvailable);
      expect(await asSchema(publish.outputSchema).validate!(preview)).toMatchObject({
        success: true,
        value: preview,
      });
      expect(
        await publish.toModelOutput!({ input: {}, toolCallId: '1', output: preview! }),
      ).toEqual({ type: 'json', value: preview });
      expect(toModelOutput).not.toHaveBeenCalled();
      const [wrapped] = guardLangchain([namedTool(run)], options);
      const message = await wrapped!.invoke({
        type: 'tool_call',
        id: '2',
        name: 'publish',
        args: {},
      });
      expect(message.tool_call_id).toBe('2');
      expect(preview!.toolCallId).toBe('1');
      expect(JSON.parse(message.content)).toEqual({ ...preview, toolCallId: '2' });
      expect(onShadow).toHaveBeenCalledTimes(2);
      expect(run).not.toHaveBeenCalled();
    },
  );

  it.each(['ask', 'deny'] as const)(
    'enforces %s before asking the provider or executing a tool',
    async (action) => {
      const client = createJevClient(gateAnswers('allow', 1));
      const run = vi.fn(async () => 1);
      const options = { client, rules: { publish: action } };
      const { publish } = guardAi(
        { publish: tool({ inputSchema: z.object({}), execute: run }) },
        options,
      );
      const [wrapped] = guardLangchain([namedTool(run)], { ...options, request });
      const [result] = await collect(publish.execute({}, execution));
      expect(result).toMatchObject({ executed: false, blocked: true, action, source: 'rule' });
      expect(await wrapped!.invoke({})).toEqual(result);
      expect(run).not.toHaveBeenCalled();
      expect(client.systemOne).not.toHaveBeenCalled();
    },
  );

  it('never allows the same irreversible call at a stricter threshold in either adapter', async () => {
    const run = vi.fn(async () => 1);
    const client = createJevClient(gateAnswers('allow', 0.99, { irreversible: 0.88 }));
    for (const minConfidence of [0.8, 0.88, 0.89, 0.95, 0.99, 1]) {
      const options = { request, client, minConfidence };
      const { publish } = guardAi(
        { publish: tool({ inputSchema: z.object({}), execute: run }) },
        options,
      );
      const [wrapped] = guardLangchain([namedTool(run)], options);
      expect(await collect(publish.execute({}, execution))).toMatchObject([
        { blocked: true, action: 'ask' },
      ]);
      expect(await wrapped!.invoke({})).toMatchObject({ blocked: true, action: 'ask' });
    }
    expect(run).not.toHaveBeenCalled();
  });

  it('rejects misspelled rules, invalid modes and tools that cannot be previewed locally', () => {
    const tools = { publish: tool({ inputSchema: z.object({}), execute: async () => 1 }) };
    expect(() => guardAi(tools, { rules: { publsh: 'deny' } })).toThrow(/publsh/);
    expect(() => guardAi(tools, { mode: 'shado' as never })).toThrow();
    expect(() => guardAi(tools, { onShadow: vi.fn() })).toThrow(/shadow/);
    expect(() => guardAi({ ui: { inputSchema: z.object({}) } }, { mode: 'shadow' })).toThrow(
      /local execute/,
    );
    expect(() =>
      guardAi({ search: { type: 'provider' } } as unknown as ToolSet, { mode: 'shadow' }),
    ).toThrow(/provider-managed/);
  });
});

function namedTool(invoke: () => Promise<number>) {
  return { name: 'publish', description: 'Publish.', schema: z.object({}), invoke };
}

async function collect<T>(results: AsyncIterable<T>) {
  const values: T[] = [];
  for await (const value of results) values.push(value);
  return values;
}
