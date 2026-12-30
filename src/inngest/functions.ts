import OpenAI from "openai";
import { z } from "zod";
import { inngest } from "./client";

const graphSchema = z.object({
  nodes: z.array(z.object({ id: z.string().min(1), data: z.object({ label: z.string().optional(), prompt: z.string().min(1) }) })).min(1).max(100),
  edges: z.array(z.object({ id: z.string(), source: z.string(), target: z.string(), sourceHandle: z.string().nullable().optional() })).max(300),
  startNodeId: z.string().optional()
});

export const runWorkflow = inngest.createFunction(
  { id: "run-yes-no-workflow", retries: 2 },
  { event: "workflow/run.requested" },
  async ({ event, step }) => {
    const parsed = graphSchema.safeParse(event.data.graph);
    if (!parsed.success) throw new Error("The submitted workflow graph is invalid.");
    const { nodes, edges, startNodeId } = parsed.data;
    const nodesById = new Map(nodes.map(node => [node.id, node]));
    const outgoing = new Map<string, typeof edges>();
    for (const edge of edges) {
      if (!nodesById.has(edge.source) || !nodesById.has(edge.target)) throw new Error(`Connection "${edge.id}" references a missing node.`);
      outgoing.set(edge.source, [...(outgoing.get(edge.source) ?? []), edge]);
    }
    if (!process.env.OPENAI_API_KEY) throw new Error("OPENAI_API_KEY is not configured.");
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    let current: string | undefined = startNodeId && nodesById.has(startNodeId) ? startNodeId : nodes[0].id;
    const visited = new Set<string>();
    const logs: Array<{ nodeId: string; label: string; prompt: string; answer: "YES" | "NO"; at: string }> = [];
    while (current) {
      if (visited.has(current)) throw new Error(`Cycle detected at node "${current}".`);
      if (logs.length >= 100) throw new Error("Workflow exceeded the 100-step safety limit.");
      visited.add(current);
      const node = nodesById.get(current);
      if (!node) throw new Error(`Node "${current}" was not found.`);
      const answer = await step.run(`decision-${logs.length + 1}`, async () => {
        const result = await client.chat.completions.create({
          model: process.env.OPENAI_MODEL || "gpt-4o-mini", temperature: 0, max_tokens: 3,
          messages: [
            { role: "system", content: "You are a binary decision engine. Evaluate the user's question using the supplied context. Respond with exactly one token: YES or NO. No punctuation or explanation." },
            { role: "user", content: node.data.prompt }
          ]
        });
        const raw = result.choices[0]?.message?.content?.trim().toUpperCase();
        if (raw !== "YES" && raw !== "NO") throw new Error(`Invalid YES/NO response for "${node.data.label || node.id}".`);
        return raw as "YES" | "NO";
      });
      logs.push({ nodeId: node.id, label: node.data.label || "Decision", prompt: node.data.prompt, answer, at: new Date().toISOString() });
      const branch = (outgoing.get(current) ?? []).find(edge => (edge.sourceHandle ?? "").toLowerCase() === answer.toLowerCase());
      current = branch?.target;
    }
    return { runId: event.data.runId, logs, completed: true, reachedEnd: true };
  }
);
