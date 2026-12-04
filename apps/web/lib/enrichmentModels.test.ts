import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const reply = vi.hoisted(() => ({
  gpt: "{}" as string | Error,
  claude: { stop_reason: "end_turn", text: "{}" } as { stop_reason: string; text: string } | Error,
  schema: null as unknown,
  system: null as unknown,
  claudeUsage: { input_tokens: 7, output_tokens: 3 } as Record<string, number>,
  gptCached: 0,
  req: null as any,
}));

vi.mock("openai", () => ({
  default: class {
    chat = {
      completions: {
        create: async () => {
          if (reply.gpt instanceof Error) throw reply.gpt;
          return {
            model: "gpt-5.5",
            usage: { prompt_tokens: 10, completion_tokens: 5, completion_tokens_details: { reasoning_tokens: 2 }, prompt_tokens_details: { cached_tokens: reply.gptCached } },
            choices: [{ message: { content: reply.gpt } }],
          };
        },
      },
    };
  },
}));
vi.mock("@anthropic-ai/sdk", () => ({
  default: class {
    beta = {
      messages: {
        create: async (req: any) => {
          reply.schema = req.output_config.format?.schema ?? null;
          reply.system = req.system;
          reply.req = req;
          if (reply.claude instanceof Error) throw reply.claude;
          return { model: "claude-opus-5-5", usage: reply.claudeUsage, stop_reason: reply.claude.stop_reason, content: [{ type: "text", text: reply.claude.text }] };
        },
      },
    };
  },
}));

import { askClaudeJson, askClaudeText, askGptJson, type ModelUsage } from "./enrichmentModels";

const p = { system: "s", user: "u" };

describe("askGptJson / askClaudeJson", () => {
  beforeEach(() => {
    process.env.OPENAI_API_KEY = "k";
    process.env.ANTHROPIC_API_KEY = "k";
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => vi.restoreAllMocks());

  it("picks the answer out by key, or returns the whole object, and records usage", async () => {
    const usage: ModelUsage[] = [];
    reply.gpt = JSON.stringify({ recordings: [{ artist: "A" }] });
    reply.claude = { stop_reason: "end_turn", text: JSON.stringify({ notes: "n", productions: [] }) };
    expect(await askGptJson(p, "recordings", "t", usage)).toEqual([{ artist: "A" }]);
    expect(await askClaudeJson(p, { type: "object" }, null, 100, "t", usage)).toEqual({ notes: "n", productions: [] });
    expect(reply.schema).toEqual({ type: "object" });
    expect(usage).toEqual([
      { model: "gpt-5.5", input: 10, cacheRead: 0, output: 5, reasoning: 2 },
      { model: "claude-opus-5-5", input: 7, output: 3 },
    ]);
  });

  it("answers null for a missing key, a refusal, an error or no API key", async () => {
    reply.gpt = JSON.stringify({ other: 1 });
    expect(await askGptJson(p, "recordings", "t", [])).toBeNull();
    reply.claude = { stop_reason: "refusal", text: "{}" };
    expect(await askClaudeJson(p, {}, "recordings", 100, "t", [])).toBeNull();
    reply.gpt = new Error("down");
    expect(await askGptJson(p, null, "t", [])).toBeNull();
    delete process.env.ANTHROPIC_API_KEY;
    expect(await askClaudeJson(p, {}, null, 100, "t", [])).toBeNull();
  });

  it("counts GPT's cached prompt tokens apart from the rest", async () => {
    const usage: ModelUsage[] = [];
    reply.gpt = "{}";
    reply.gptCached = 6;
    await askGptJson(p, null, "t", usage);
    reply.gptCached = 0;
    expect(usage[0]).toMatchObject({ input: 4, cacheRead: 6 });
  });
});

describe("askClaudeText", () => {
  beforeEach(() => {
    process.env.ANTHROPIC_API_KEY = "k";
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    reply.claudeUsage = { input_tokens: 7, output_tokens: 3 };
    vi.restoreAllMocks();
  });

  it("asks without a schema, caches the system prompt and reads the JSON out of the reply", async () => {
    const usage: ModelUsage[] = [];
    reply.claude = { stop_reason: "end_turn", text: '```json\n{"fields": {"vibe": {"v": "Ballad", "c": "high"}}}\n```' };
    reply.claudeUsage = { input_tokens: 40, output_tokens: 3, cache_read_input_tokens: 900, cache_creation_input_tokens: 0 };
    expect(await askClaudeText(p, "fields", 100, "t", usage)).toEqual({ vibe: { v: "Ballad", c: "high" } });
    expect(reply.schema).toBeNull();
    expect(reply.system).toEqual([{ type: "text", text: "s", cache_control: { type: "ephemeral" } }]);
    expect(usage).toEqual([{ model: "claude-opus-5-5", input: 40, output: 3, cacheRead: 900, cacheWrite: 0 }]);
  });

  it("asks Opus with the refusal fallback, or the model the enrichment test names", async () => {
    reply.claude = { stop_reason: "end_turn", text: "{}" };
    await askClaudeText(p, null, 100, "t", []);
    expect(reply.req).toMatchObject({ model: "claude-opus-5-5", fallbacks: "default" });
    process.env.ENRICHMENT_CLAUDE_MODEL = "claude-haiku-5-5";
    await askClaudeText(p, null, 100, "t", []);
    delete process.env.ENRICHMENT_CLAUDE_MODEL;
    expect(reply.req.model).toBe("claude-haiku-5-5");
    expect(reply.req.fallbacks).toBeUndefined();
  });

  it("answers null for a reply without JSON or a refusal", async () => {
    reply.claude = { stop_reason: "end_turn", text: "I'm not sure which song this is." };
    expect(await askClaudeText(p, null, 100, "t", [])).toBeNull();
    reply.claude = { stop_reason: "refusal", text: "{}" };
    expect(await askClaudeText(p, null, 100, "t", [])).toBeNull();
  });
});
