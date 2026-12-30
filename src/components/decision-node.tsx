"use client";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { GitBranch, Sparkles } from "lucide-react";
import type { DecisionNodeData } from "@/lib/workflow";

export default function DecisionNode({ data, selected }: NodeProps) {
  const d = data as DecisionNodeData;
  return <div className={`w-[230px] rounded-2xl border bg-white shadow-soft transition ${selected ? "border-accent ring-2 ring-accent/15" : "border-slate-200"}`}>
    <Handle type="target" position={Position.Top} className="!bg-slate-400" />
    <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3">
      <span className="rounded-lg bg-violet-50 p-1.5 text-accent"><GitBranch size={15}/></span>
      <span className="text-[11px] font-bold uppercase tracking-[.12em] text-slate-400">AI decision</span>
      <span className="ml-auto"><Sparkles size={14} className="text-violet-400"/></span>
    </div>
    <div className="px-4 py-3">
      <div className="text-sm font-semibold text-slate-800">{d.label || "Untitled decision"}</div>
      <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500">{d.prompt || "Add a question for the AI…"}</p>
      {d.status === "running" && <p className="mt-2 text-[11px] font-semibold text-accent">Evaluating…</p>}
      {d.result && <p className={`mt-2 text-[11px] font-bold ${d.result === "YES" ? "text-emerald-600" : "text-amber-600"}`}>Result: {d.result}</p>}
      {d.status === "error" && <p className="mt-2 text-[11px] font-semibold text-rose-600">Execution error</p>}
    </div>
    <div className="relative flex justify-between border-t border-slate-100 px-4 py-2 text-[10px] font-bold">
      <span className="text-emerald-600">YES</span><span className="text-amber-600">NO</span>
      <Handle id="yes" type="source" position={Position.Bottom} style={{ left: "25%", background: "#16a37b" }} />
      <Handle id="no" type="source" position={Position.Bottom} style={{ left: "75%", background: "#e29a38" }} />
    </div>
  </div>;
}
