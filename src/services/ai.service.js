// import { env } from "../config/env.js";

// export async function generateAIResponse(prompt) {
//   if (typeof prompt !== "string" || !prompt.trim()) {
//     throw new Error("AI prompt is required");
//   }

//   try {
//     const response = await fetch(
//       `${env.OLLAMA_BASE_URL}/api/generate`,
//       {
//         method: "POST",

//         headers: {
//           "Content-Type": "application/json",
//         },

//         body: JSON.stringify({
//           model: env.OLLAMA_MODEL,
//           prompt: prompt,
//           stream: false,

//           options: {
//             temperature: 0.3,
//             num_predict: 300,
//             num_ctx: 2048,
//           },
//         }),

//         signal: AbortSignal.timeout(60000),
//       }
//     );

//     if (!response.ok) {
//       throw new Error(
//         `Ollama returned HTTP ${response.status}`
//       );
//     }

//     const data = await response.json();

//     if (
//       typeof data.response !== "string" ||
//       !data.response.trim()
//     ) {
//       throw new Error("Empty AI response received");
//     }

//     return data.response.trim();

//   } catch (error) {
//     console.error("AI service error:", error.message);

//     const serviceError = new Error(
//       "AI service is temporarily unavailable"
//     );

//     serviceError.statusCode = 503;

//     throw serviceError;
//   }
// }




import { z } from "zod";
import { performance } from "node:perf_hooks";
import { env } from "../config/env.js";
import { securityReportSchema } from "../validators/ai.validator.js";

const AI_TIMEOUT_MS = 60000;

const reportJsonSchema = z.toJSONSchema(securityReportSchema);

const SYSTEM_PROMPT = `
You are AuthPro's senior Identity and Access Management
(IAM) security analyst.

Your responsibility is to generate professional,
evidence-based and actionable account security reports.

STRICT RULES:

1. Use only the supplied account information.
2. Distinguish verified facts from potential risks.
3. Other active sessions are included in total sessions.
4. Multiple sessions alone do not prove compromise.
5. Email verification does not prove account security.
6. Never invent devices, locations or security incidents.
7. Do not assign unsupported security risk ratings.
8. Recommend only the supported account actions.
9. Recommend password changes if compromise is suspected.
10. Never guarantee complete account security.
11. Avoid repetitive observations and recommendations.
12. Do not recommend unsupported security features.
13. Return only the requested structured JSON report.

REPORT QUALITY:

- Write a professional executive summary.
- Explain meaningful security observations.
- Describe potential exposures conditionally.
- Provide practical recommendations with clear reasoning.
- Explain the limitations of the available information.
- Use concise, professional English.
`;

export async function generateSecurityReport(securityData) {
  const startTime = performance.now();

  const prompt = `
Analyze the following verified account information:

${JSON.stringify(securityData, null, 2)}

SUPPORTED ACCOUNT ACTIONS:

- Review active sessions.
- Revoke unfamiliar or unnecessary sessions.
- Change or reset the account password.

DATA LIMITATIONS:

- Device legitimacy has not been established.
- Unauthorized access has not been confirmed.
- Session count alone cannot determine compromise.
- No device or location analysis has been performed.

Generate a professional security report containing:

1. Executive summary.
2. Three distinct security observations.
3. Two conditional potential exposures.
4. Three prioritized recommendations with rationale
   and practical actions.
5. Final assessment explaining the limitations.

Keep the complete report concise and avoid repetition.
`;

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
          system: SYSTEM_PROMPT,
          prompt,
          stream: false,
          think: false,
          format: reportJsonSchema,

          options: {
            temperature: 0.1,
            num_ctx: 4096,
            num_predict: 800,
          },
        }),

        signal: AbortSignal.timeout(AI_TIMEOUT_MS),
      }
    );

    if (!response.ok) {
      throw new Error(
        `Ollama returned HTTP ${response.status}`
      );
    }

    const result = await response.json();

    if (
      result.done !== true ||
      result.done_reason !== "stop" ||
      typeof result.response !== "string" ||
      !result.response.trim()
    ) {
      throw new Error("Incomplete AI response");
    }

    // Convert AI-generated JSON text into an object.
    const parsedReport = JSON.parse(result.response);

    // Validate the AI response before returning it.
    const validation =
      securityReportSchema.safeParse(parsedReport);

    if (!validation.success) {
      console.error(
        "AI schema validation failed:",
        validation.error.issues.map(({ path, code }) => ({
          path,
          code,
        }))
      );

      throw new Error("Invalid AI response structure");
    }

    const responseTimeMs = Math.round(
      performance.now() - startTime
    );

    const inputTokens = result.prompt_eval_count ?? null;
    const outputTokens = result.eval_count ?? null;

    const totalTokens =
      inputTokens !== null && outputTokens !== null
        ? inputTokens + outputTokens
        : null;

    const tokensPerSecond =
      result.eval_duration > 0 && outputTokens !== null
        ? Number(
            (
              outputTokens /
              (result.eval_duration / 1e9)
            ).toFixed(2)
          )
        : null;

    const aiMetadata = {
      provider: "Ollama",
      model: result.model || env.OLLAMA_MODEL,
      inferenceMode: "LOCAL",
      responseTimeMs,
      inputTokens,
      outputTokens,
      totalTokens,
      tokensPerSecond,
      schemaValidated: true,
      completionReason: result.done_reason,
    };

    console.info("AI report generated:", aiMetadata);

    return {
      report: validation.data,
      aiMetadata,
    };

  } catch (error) {
    console.error("AI service error:", error.message);

    const serviceError = new Error(
      "AI security analysis is temporarily unavailable"
    );

    serviceError.statusCode = 503;

    throw serviceError;
  }
}