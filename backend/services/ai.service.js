import { GoogleGenAI } from "@google/genai";
import { ApiError } from "../utils/ApiError.js";

let client = null;

const getClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new ApiError(
      503,
      "Gemini API key is not configured. Add GEMINI_API_KEY to the backend .env file.",
    );
  }
  if (!client) client = new GoogleGenAI({ apiKey });
  return client;
};

const MODEL = () => process.env.GEMINI_MODEL || "gemini-3.8-flash";

export const isAIConfigured = () => Boolean(process.env.GEMINI_API_KEY);

// Models to try in order; the next one is used if Gemini is busy
const MODELS = () => [
  ...new Set([MODEL(), "gemini-3.5-flash-lite", "gemini-3.8-flash"]),
];
const isBusy = (err) =>
  /503|429|UNAVAILABLE|high demand|overloaded/i.test(err?.message || "");

// Single place that calls Gemini, so errors are reported the same way
const callGemini = async (contents, config, parse) => {
  const ai = getClient();
  let lastError;
  for (const model of MODELS()) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents,
        config,
      });
      return parse(response.text);
    } catch (err) {
      lastError = err;
      console.error(`Gemini error (${model}):`, err?.message || err);
      if (!isBusy(err)) break;
    }
  }
  if (isBusy(lastError)) {
    throw new ApiError(
      503,
      "The AI service is busy. Please try again in a minute.",
    );
  }
  const detail =
    process.env.NODE_ENV === "production" ? "" : ` ${lastError?.message}`;
  throw new ApiError(502, `AI request failed.${detail}`);
};

const generateJSON = (prompt, schema) =>
  callGemini(
    prompt,
    { responseMimeType: "application/json", responseJsonSchema: schema },
    JSON.parse,
  );

const generateText = (prompt) => callGemini(prompt, {}, (text) => text.trim());

export const generateLeadSummary = async (lead) => {
  const prompt = `You are an expert B2B sales analyst for a CRM called TTP CRM.
Analyse the following sales lead and produce a concise assessment.

Lead details:
- Name: ${lead.name || "N/A"}
- Company: ${lead.company || "N/A"}
- Email: ${lead.email || "N/A"}
- Current pipeline stage: ${lead.status || "New"}
- Potential deal value: ₹${lead.value || 0}
- Source: ${lead.source || "Unknown"}
- Notes: ${lead.notes || "None"}

Return JSON only.`;

  return generateJSON(prompt, {
    type: "object",
    properties: {
      summary: {
        type: "string",
        description: "2-3 sentence executive summary of the lead",
      },
      riskScore: {
        type: "integer",
        description: "Risk of losing this deal, 0 (safe) to 100 (high risk)",
      },
      suggestedPriority: { type: "string", enum: ["Low", "Medium", "High"] },
      nextBestAction: {
        type: "string",
        description: "One concrete recommended next step",
      },
    },
    required: ["summary", "riskScore", "suggestedPriority", "nextBestAction"],
  });
};

export const generateEmail = async ({ lead, purpose, tone, sender }) => {
  const prompt = `You are a senior sales rep writing on behalf of ${sender?.name || "our team"}${sender?.company ? ` at ${sender.company}` : ""}.

Write a professional sales email.
Purpose: ${purpose || "follow-up"}
Desired tone: ${tone || "friendly and professional"}

Recipient (lead) details:
- Name: ${lead?.name || "there"}
- Company: ${lead?.company || "N/A"}
- Pipeline stage: ${lead?.status || "New"}
- Context / notes: ${lead?.notes || "None"}

Return JSON only with a compelling subject line and a complete email body.
Use line breaks (\\n) in the body. Keep it under 180 words. Sign off as ${sender?.name || "the TTP CRM team"}.`;

  return generateJSON(prompt, {
    type: "object",
    properties: { subject: { type: "string" }, body: { type: "string" } },
    required: ["subject", "body"],
  });
};

export const generateSalesInsights = async (pipelineStats) => {
  const prompt = `You are a revenue-operations advisor. Given this snapshot of a
sales pipeline, identify what is working, what is at risk, and concrete actions
to improve conversion. All money values are in Indian rupees (₹).

Pipeline snapshot (JSON):
${JSON.stringify(pipelineStats, null, 2)}

Return JSON only.`;

  return generateJSON(prompt, {
    type: "object",
    properties: {
      headline: {
        type: "string",
        description: "One-sentence summary of pipeline health",
      },
      insights: {
        type: "array",
        description: "3-5 specific, data-driven observations",
        items: { type: "string" },
      },
      recommendations: {
        type: "array",
        description: "3-5 prioritized, actionable recommendations",
        items: { type: "string" },
      },
      healthScore: {
        type: "integer",
        description: "Overall pipeline health, 0-100",
      },
    },
    required: ["headline", "insights", "recommendations", "healthScore"],
  });
};

export { generateText };
