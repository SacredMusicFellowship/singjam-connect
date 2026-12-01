import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";
import { parseModelJson } from "@singjam/core";

// The two research models every enrichment step asks, each answering in JSON:
// GPT 5.5 and Claude Opus 5.5, both at low effort. Each returns null when its
// key is missing or the call fails, so one model being down never fails a run.

// `input` is the uncached prompt; cacheRead/cacheWrite the cached part (core usageCost).
export type ModelUsage = { model: string; input: number; output: number; reasoning?: number; searches?: number; cacheRead?: number; cacheWrite?: number };
export type ModelPrompt = { system: string; user: string };

// `key` picks the answer out of the JSON object (null: the whole object).
// `effort` "none" skips GPT's reasoning: measured on 16 well-known songs it
// answered the song fields as well as "low" at 45% less (1.5¢ vs 2.7¢ a song).
// `cacheKey` names a prompt prefix many calls share, so OpenAI sends them to
// the same cache (it caches by itself, but calls made side by side missed it).
export async function askGptJson<T>(
  p: ModelPrompt, key: string | null, label: string, usage: ModelUsage[], effort: "none" | "low" = "low", cacheKey?: string,
): Promise<T | null> {
  if (!process.env.OPENAI_API_KEY) return null;
  try {
    const res = await new OpenAI().chat.completions.create({
      model: "gpt-5.5",
      reasoning_effort: effort,
      ...(cacheKey ? { prompt_cache_key: cacheKey } : {}),
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: p.system },
        { role: "user", content: p.user },
      ],
    });
    // OpenAI caches a prompt's first 1,024+ tokens by itself when they repeat.
    const cached = res.usage?.prompt_tokens_details?.cached_tokens ?? 0;
    usage.push({
      model: res.model,
      input: (res.usage?.prompt_tokens ?? 0) - cached,
      cacheRead: cached,
      output: res.usage?.completion_tokens ?? 0,
      reasoning: res.usage?.completion_tokens_details?.reasoning_tokens ?? 0,
    });
    const json = JSON.parse(res.choices[0].message.content ?? "{}");
    return ((key ? json[key] : json) ?? null) as T | null;
  } catch (e) {
    console.error(`[song-enrichment] gpt ${label} failed:`, e instanceof Error ? e.message : e);
    return null;
  }
}

// Opus 5.5 unless the enrichment test asks for another Claude model to compare
// (ENRICHMENT_CLAUDE_MODEL, never set in production). Haiku has no server-side
// fallback for refusals.
function claudeModel() {
  const model = process.env.ENRICHMENT_CLAUDE_MODEL || "claude-opus-5-5";
  return model.startsWith("claude-haiku") ? { model } : { model, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" };
}

// Claude answers to `schema` (structured output); a refusal counts as no answer.
export async function askClaudeJson<T>(
  p: ModelPrompt,
  schema: object,
  key: string | null,
  maxTokens: number,
  label: string,
  usage: ModelUsage[],
): Promise<T | null> {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  try {
    const res: any = await new Anthropic().beta.messages.create({
      ...claudeModel(),
      max_tokens: maxTokens,
      output_config: { effort: "low", format: { type: "json_schema", schema } },
      system: p.system,
      messages: [{ role: "user", content: p.user }],
    } as any);
    usage.push({ model: res.model, input: res.usage.input_tokens, output: res.usage.output_tokens });
    if (res.stop_reason === "refusal") return null;
    const text = res.content.find((b: any) => b.type === "text");
    if (!text) return null;
    const json = JSON.parse(text.text);
    return ((key ? json[key] : json) ?? null) as T | null;
  } catch (e) {
    console.error(`[song-enrichment] claude ${label} failed:`, e instanceof Error ? e.message : e);
    return null;
  }
}

// Claude answers in plain JSON, with no schema: a schema costs more prompt
// tokens than the question and caps the fields per call. The system prompt is
// cached (it holds the fixed rules and word lists), so a burst of adds reads it
// for a twentieth of the price. Null when the call fails, is refused, or its
// text holds no JSON object.
export async function askClaudeText(p: ModelPrompt, key: string | null, maxTokens: number, label: string, usage: ModelUsage[]): Promise<unknown | null> {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  try {
    const res: any = await new Anthropic().beta.messages.create({
      ...claudeModel(),
      max_tokens: maxTokens,
      output_config: { effort: "low" },
      system: [{ type: "text", text: p.system, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: p.user }],
    } as any);
    usage.push({
      model: res.model,
      input: res.usage.input_tokens,
      output: res.usage.output_tokens,
      cacheRead: res.usage.cache_read_input_tokens ?? 0,
      cacheWrite: res.usage.cache_creation_input_tokens ?? 0,
    });
    if (res.stop_reason === "refusal") return null;
    const text = res.content.filter((b: any) => b.type === "text").map((b: any) => b.text).join("");
    const json = parseModelJson(text);
    if (!json) console.error(`[song-enrichment] claude ${label} gave no JSON:`, text.slice(0, 200));
    return json ? (key ? json[key] : json) ?? null : null;
  } catch (e) {
    console.error(`[song-enrichment] claude ${label} failed:`, e instanceof Error ? e.message : e);
    return null;
  }
}
