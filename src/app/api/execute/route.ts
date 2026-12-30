import { NextResponse } from "next/server";
import { z } from "zod";
import { inngest } from "@/inngest/client";

const requestSchema = z.object({
  nodes: z.array(z.object({ id: z.string().min(1), data: z.object({ label: z.string().optional(), prompt: z.string().min(1) }) })).min(1).max(100),
  edges: z.array(z.object({ id: z.string(), source: z.string(), target: z.string(), sourceHandle: z.string().nullable().optional() })).max(300),
  startNodeId: z.string().optional()
});

export async function POST(req: Request) {
  try {
    const parsed = requestSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: "Invalid workflow graph.", details: parsed.error.flatten() }, { status: 400 });
    if (!process.env.OPENAI_API_KEY) return NextResponse.json({ error: "Set OPENAI_API_KEY in .env.local before running an AI workflow." }, { status: 503 });
    const { nodes, edges, startNodeId } = parsed.data;
    const nodeIds = new Set(nodes.map(node => node.id));
    if (edges.some(edge => !nodeIds.has(edge.source) || !nodeIds.has(edge.target))) {
      return NextResponse.json({ error: "Every connection must point to an existing decision node." }, { status: 400 });
    }
    const runId = crypto.randomUUID();
    await inngest.send({
      name: "workflow/run.requested",
      data: { runId, graph: { nodes, edges, startNodeId: startNodeId ?? nodes[0].id } }
    });
    return NextResponse.json({ accepted: true, runId, message: "Workflow submitted to Inngest." }, { status: 202 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected execution error.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
