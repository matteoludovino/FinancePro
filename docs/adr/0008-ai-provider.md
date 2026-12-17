# 8. AI provider: Gemini's free tier, behind an OpenAI-compatible client

## Context

The categorization in [ADR 0006](0006-ai-suggests-people-decide.md) was built on Claude Haiku. Running it costs money from the first request, and this is a portfolio project with a public demo. The volume is small: answers are cached for everyone by merchant, and the demo only accepts the site's own sample files, whose unknown merchants are already in the cache.

Options looked at in December 2026:

- **Gemini (Google AI Studio):** free tier with no card, structured outputs with enums, an OpenAI-compatible endpoint, available in Brazil. On the free tier, Google may use what is sent to improve its products.
- **Groq:** free tier, strict constrained decoding on the open `gpt-oss` models, but about 100 requests a day and 8K tokens a minute, tight for batches of 50.
- **xAI Grok:** no free tier; prepaid credits only.

## Decision

- **Gemini's free tier, model `gemini-4-hydrogen`.** On 48 Brazilian merchants with the real prompt it got all 48 right in one request (~9 s, ~4K tokens including thinking). `gemini-3.8-flash` answered 503 repeatedly on the free tier.
- **One client for any provider.** `ChatClassifier` uses the OpenAI SDK's chat completions with `response_format` `json_schema` and `strict: true`. The provider is configuration: `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL`. Groq, or a paid tier anywhere, is a change of environment variables, not of code.
- **Quota is unavailability.** A 429 (free quota used up) or a 503 (model overloaded) raises the same error as a network failure: the merchants stay uncategorized and the person can try again.
- **Tokens counted as billed.** `total_tokens`, which includes the model's thinking, goes to the daily ledger.

## Consequences

- No cost to run. The free quota is per Google Cloud project and not published in the docs; the daily ceilings from ADR 0006 still apply on top of it.
- Privacy: what leaves is still only the normalized merchant name and its direction (ADR 0006), and the public demo only handles fictional sample data. Someone running this with real statements on the free tier is sending merchant names to Google under its free-tier terms; a paid key avoids that.
- Changing the model changes the cache key: answers from Claude are not reused, and the demo warms the cache again under the new model.
- The OpenAI-compatible endpoint is in beta at Google. If it changes, the fallback is the same class pointed at another provider.
