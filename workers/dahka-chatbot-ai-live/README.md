# DAHKA Chatbot Worker — candidate source

This directory is the source-controlled candidate for the existing Cloudflare
Worker `dahka-chatbot-ai-live`. It is not active production code until a
separate reviewed deployment.

## Changes in this candidate

- Uses Qwen's documented `max_completion_tokens`, `reasoning_effort`, and
  `chat_template_kwargs` options for the primary model.
- Uses the documented completion limit and temperature for the Gemma fallback.
- Tries `@cf/google/gemma-4-26b-a4b-it` only after a retryable primary-model
  failure (capacity, timeout, missing/deprecated model, or upstream 5xx).
- Does not retry account-wide quota exhaustion or account access failures.
- Logs the model, internal code, HTTP code and a bounded error message without
  returning internal details to visitors.
- Reports the actual selected model and whether a fallback answered.

## Validation

Run:

```sh
node --test tests/cloudflare-worker-ai-runtime.test.js
```

A successful unit test does not prove that either model is enabled or available
for the Cloudflare account. Before production promotion, run a single low-token
smoke test against a dedicated staging Worker, verify the response and inspect
the Cloudflare invocation logs. Workers AI inference can incur usage charges.

## Promotion gate

1. Confirm the staging Worker has the `AI` and `CHAT_LIMITER` bindings.
2. Confirm account plan, model access and current capacity.
3. Deploy this candidate to staging only.
4. Verify `/health`, origin rejection, rate limiting, primary inference and
   fallback inference.
5. Run the application health probe and the Daily report.
6. Obtain explicit production promotion approval and keep the previous Worker
   version available for rollback.

Do not mark inference verified merely because `/health` returns HTTP 200.
