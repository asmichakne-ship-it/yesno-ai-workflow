export type DecisionNodeData = { prompt: string; label: string; result?: "YES" | "NO"; status?: "idle" | "running" | "success" | "error"; };
export type WorkflowNode = { id: string; type?: string; position: { x: number; y: number }; data: DecisionNodeData };
export type WorkflowEdge = { id: string; source: string; target: string; sourceHandle?: string | null; label?: string; animated?: boolean; style?: Record<string, string | number> };
export type WorkflowGraph = { nodes: WorkflowNode[]; edges: WorkflowEdge[] };
export type LogEntry = { nodeId: string; label: string; answer: "YES" | "NO"; prompt: string; at: string };

export const starterGraph: WorkflowGraph = {
  nodes: [
    { id: "start", type: "decision", position: { x: 90, y: 150 }, data: { label: "Is this a priority?", prompt: "Is this request urgent or time-sensitive?" } },
    { id: "yes", type: "decision", position: { x: 440, y: 45 }, data: { label: "Can we do it today?", prompt: "Can the team realistically complete this today?" } },
    { id: "no", type: "decision", position: { x: 440, y: 300 }, data: { label: "Is it valuable?", prompt: "Does this request create meaningful value?" } },
    { id: "fast", type: "decision", position: { x: 800, y: 0 }, data: { label: "Fast-track", prompt: "Is this a fast-track candidate?" } }
  ],
  edges: [
    { id: "e-start-yes", source: "start", sourceHandle: "yes", target: "yes", label: "YES", style: { stroke: "#16a37b" } },
    { id: "e-start-no", source: "start", sourceHandle: "no", target: "no", label: "NO", style: { stroke: "#e29a38" } },
    { id: "e-yes-fast", source: "yes", sourceHandle: "yes", target: "fast", label: "YES", style: { stroke: "#16a37b" } }
  ]
};
