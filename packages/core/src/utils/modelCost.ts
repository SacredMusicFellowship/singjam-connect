// List prices per million tokens for the models song enrichment calls
// (OpenAI and Anthropic pricing pages, November 2026). Output includes
// reasoning/thinking tokens, which both APIs bill as output. A prompt prefix
// read from the cache costs `cacheRead`; Anthropic bills writing one at
// `cacheWrite` (5-minute entries), OpenAI caches for free.
type Price = { input: number; output: number; cacheRead: number; cacheWrite: number };
export const MODEL_PRICES: Record<string, Price> = {
  "gpt-5.5": { input: 5, output: 30, cacheRead: 0.5, cacheWrite: 5 },
  "claude-opus-5-5": { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5 },
  "claude-sonnet-5-5": { input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5 },
  "claude-haiku-5-5": { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.125 },
};

// Anthropic's web search tool: $10 per 1,000 searches, on top of tokens.
export const WEB_SEARCH_USD = 0.01;

// `input` counts only uncached prompt tokens; cached ones are counted apart.
export type TokenUsage = { model: string; input: number; output: number; cacheRead?: number; cacheWrite?: number; searches?: number };

// A response's model id can carry a date suffix ("gpt-5.5-2026-04-23"), so
// match the longest known prefix.
export function modelPrice(model: string): Price | null {
  const key = Object.keys(MODEL_PRICES).filter((k) => model === k || model.startsWith(`${k}-`)).sort((a, b) => b.length - a.length)[0];
  return key ? MODEL_PRICES[key] : null;
}

// Dollars for a run's calls; `unpriced` lists models with no known price.
export function usageCost(usage: TokenUsage[]): { usd: number; unpriced: string[] } {
  let usd = 0;
  const unpriced = new Set<string>();
  for (const u of usage) {
    const p = modelPrice(u.model);
    if (!p) { unpriced.add(u.model); continue; }
    const tokens = u.input * p.input + u.output * p.output + (u.cacheRead ?? 0) * p.cacheRead + (u.cacheWrite ?? 0) * p.cacheWrite;
    usd += tokens / 1_000_000 + (u.searches ?? 0) * WEB_SEARCH_USD;
  }
  return { usd, unpriced: [...unpriced] };
}
