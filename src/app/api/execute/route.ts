import { NextResponse } from "next/server";
import OpenAI from "openai";
import { z } from "zod";

const requestSchema = z.object({
  nodes: z.array(z.object({ id: z.string(), data: z.object({ label: z.string().optional(), prompt: z.string() }) })).max(100),
  edges: z.array(z.object({ id: z.string(), source: z.string(), target: z.string(), sourceHandle: z.string().nullable().optional() })).max(300),
  startNodeId: z.string().optional()
});

export async function POST(req: Request) {
  try {
    const parsed = requestSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: "Invalid workflow graph." }, { status: 400 });
    if (!process.env.OPENAI_API_KEY) return NextResponse.json({ error: "Set OPENAI_API_KEY in .env.local before running an AI workflow." }, { status: 503 });
    const { nodes, edges, startNodeId } = parsed.data;
    const byId = new Map(nodes.map(n => [n.id, n]));
    let current = startNodeId && byId.has(startNodeId) ? startNodeId : nodes[0]?.id;
    if (!current) return NextResponse.json({ error: "Add at least one decision node." }, { status: 400 });
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const logs: Array<{ nodeId: string; label: string; prompt: string; answer: "YES" | "NO"; at: string }> = [];
    const visited = new Set<string>();
    const maxSteps = Math.min(nodes.length + 1, 50);
    while (current && logs.length < maxSteps) {
      if (visited.has(current)) return NextResponse.json({ logs, error: "Cycle detected. Execution stopped to prevent an infinite loop." }, { status: 422 });
      visited.add(current);
      const node = byId.get(current);
      if (!node) break;
      const completion = await client.chat.completions.create({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        temperature: 0,
        max_tokens: 3,
        messages: [
          { role: "system", content: "You are a binary decision engine. Evaluate the user's question using the supplied context. Respond with exactly one token: YES or NO. No punctuation or explanation." },
          { role: "user", content: node.data.prompt }
        ]
      });
      const raw = completion.choices[0]?.message?.content?.trim().toUpperCase() || "";
      const answer = raw.startsWith("YES") ? "YES" : raw.startsWith("NO") ? "NO" : null;
      if (!answer) return NextResponse.json({ logs, error: `Model returned an invalid decision for "${node.data.label || node.id}". Try again.` }, { status: 502 });
      logs.push({ nodeId: node.id, label: node.data.label || "Decision", prompt: node.data.prompt, answer, at: new Date().toISOString() });
      const edge = edges.find(e => e.source === current && (e.sourceHandle || "").toLowerCase() === answer.toLowerCase());
      current = edge?.target;
    }
    return NextResponse.json({ logs, completed: true, reachedEnd: !current });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected execution error.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
