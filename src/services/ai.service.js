import { env } from "../config/env.js";

export async function generateAIResponse(prompt) {
  if (typeof prompt !== "string" || !prompt.trim()) {
    throw new Error("AI prompt is required");
  }

  try {
    const response = await fetch(
      `${env.OLLAMA_BASE_URL}/api/generate`,
      {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          model: env.OLLAMA_MODEL,
          prompt: prompt,
          stream: false,

          options: {
            temperature: 0.3,
            num_predict: 300,
            num_ctx: 2048,
          },
        }),

        signal: AbortSignal.timeout(60000),
      }
    );

    if (!response.ok) {
      throw new Error(
        `Ollama returned HTTP ${response.status}`
      );
    }

    const data = await response.json();

    if (
      typeof data.response !== "string" ||
      !data.response.trim()
    ) {
      throw new Error("Empty AI response received");
    }

    return data.response.trim();

  } catch (error) {
    console.error("AI service error:", error.message);

    const serviceError = new Error(
      "AI service is temporarily unavailable"
    );

    serviceError.statusCode = 503;

    throw serviceError;
  }
}