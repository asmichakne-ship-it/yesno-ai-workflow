import OpenAI from "openai";
import { inngest } from "./client";

export const runDecision = inngest.createFunction(
  { id: "run-ai-decision", retries: 2 },
  { event: "workflow/decision.requested" },
  async ({ event, step }) => {
    const prompt = String(event.data.prompt || "");
    return step.run("evaluate-yes-no", async () => {
      if (!process.env.OPENAI_API_KEY) throw new Error("OPENAI_API_KEY is not configured");
      const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
      const result = await client.chat.completions.create({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        temperature: 0,
        max_tokens: 3,
        messages: [
          { role: "system", content: "Answer with exactly YES or NO. No explanation." },
          { role: "user", content: prompt }
        ]
      });
      const answer = result.choices[0]?.message?.content?.trim().toUpperCase();
      if (answer !== "YES" && answer !== "NO") throw new Error("Model did not return YES or NO");
      return { answer };
    });
  }
);
