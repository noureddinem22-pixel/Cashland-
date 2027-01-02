const PRIMARY_MODEL = "@cf/qwen/qwen3.8-27b";
const FALLBACK_MODELS = ["@cf/google/gemma-4-26b-a4b-it"];

function readError(error) {
  const messageText = String(error?.message || "");
  const parsedCode = messageText.match(/\b(3003|3006|3007|3008|3023|3036|3040|3042|4002|4006|5016|5018|5028|5035)\b/);
  const internalCode = [
    error?.internalCode,
    error?.cause?.internalCode,
    error?.code,
    error?.cause?.code,
    parsedCode?.[1],
  ].filter((value) => value !== null && value !== undefined && value !== "").map(Number).find(Number.isFinite);
  const httpCode = [
    error?.httpCode,
    error?.status,
    error?.cause?.httpCode,
    error?.cause?.status,
  ].filter((value) => value !== null && value !== undefined && value !== "").map(Number).find(Number.isFinite);
  const message = String(error?.message || "Workers AI request failed")
    .replace(/[\r\n\t]+/g, " ")
    .slice(0, 180);
  return {
    name: String(error?.name || "Error").slice(0, 60),
    internalCode: Number.isFinite(internalCode) ? internalCode : null,
    httpCode: Number.isFinite(httpCode) ? httpCode : null,
    message,
  };
}

function canUseFallback(error) {
  const info = readError(error);
  // These codes describe account-wide or permission failures. Trying another
  // model in the same account cannot repair them and would waste inference.
  if ([3023, 3036, 3041, 4006, 5016, 5018, 5035].includes(info.internalCode)) {
    return false;
  }
  // Capacity, timeout, retired/missing primary model and upstream 5xx are
  // model-route failures for which a second model may recover the request.
  return (
    [3007, 3008, 3040, 4002, 5007, 5028].includes(info.internalCode) ||
    info.httpCode === 408 ||
    info.httpCode === 429 ||
    info.httpCode >= 500
  );
}

function extractReply(result) {
  const reply =
    typeof result?.response === "string"
      ? result.response
      : result?.choices?.[0]?.message?.content;
  return typeof reply === "string" ? reply.trim() : "";
}

export async function runAiInference(ai, messages, logger = console) {
  if (!ai || typeof ai.run !== "function") {
    throw new TypeError("Workers AI binding is unavailable");
  }

  const models = [PRIMARY_MODEL, ...FALLBACK_MODELS];
  const attempts = [];

  for (let index = 0; index < models.length; index += 1) {
    const model = models[index];
    try {
      // Qwen documents max_completion_tokens, reasoning_effort and
      // chat_template_kwargs. Keep the fallback on the shared documented
      // completion limit and temperature contract.
      const options = {
        messages,
        max_completion_tokens: 256,
        temperature: 0.2,
      };
      if (model === PRIMARY_MODEL) {
        options.reasoning_effort = "low";
        options.chat_template_kwargs = { enable_thinking: false };
      }
      const result = await ai.run(model, options);
      const reply = extractReply(result);
      if (!reply) throw new Error("empty_model_response");
      return { reply, model, fallback: index > 0, attempts };
    } catch (error) {
      const info = readError(error);
      attempts.push({ model, ...info });
      logger.error(
        JSON.stringify({
          event: "workers_ai_inference_failed",
          model,
          errorName: info.name,
          internalCode: info.internalCode,
          httpCode: info.httpCode,
          errorMessage: info.message,
        }),
      );
      if (index === models.length - 1 || !canUseFallback(error)) {
        const failure = new Error("workers_ai_all_models_failed");
        failure.name = "WorkersAIUnavailableError";
        failure.attempts = attempts;
        throw failure;
      }
    }
  }

  throw new Error("workers_ai_all_models_failed");
}

export const AI_MODEL = PRIMARY_MODEL;
export const AI_FALLBACK_MODELS = FALLBACK_MODELS;
