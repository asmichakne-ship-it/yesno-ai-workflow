"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  addEdge, Background, BackgroundVariant, Controls, MiniMap,
  ReactFlow, useEdgesState, useNodesState, type Connection, type Edge
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Activity, ArrowDownToLine, CircleHelp, Clock3, Download, FileJson, GitBranch, Play, Plus, RotateCcw, Save, Sparkles, Trash2, Upload, X } from "lucide-react";
import DecisionNode from "@/components/decision-node";
import { starterGraph, type DecisionNodeData, type LogEntry, type WorkflowEdge, type WorkflowNode } from "@/lib/workflow";

const STORAGE_KEY = "branch-ai-workflow-v1";
const nodeTypes = { decision: DecisionNode };

export default function Home() {
  const [nodes, setNodes, onNodesChange] = useNodesState<WorkflowNode>(starterGraph.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(starterGraph.edges as Edge[]);
  const [selectedId, setSelectedId] = useState<string | null>("start");
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [running, setRunning] = useState(false);
  const [notice, setNotice] = useState("Your canvas is ready. Add a decision or run the sample workflow.");
  const [saved, setSaved] = useState(false);
  const [tab, setTab] = useState<"logs" | "history">("logs");
  const [history, setHistory] = useState<LogEntry[][]>([]);
  const [showHelp, setShowHelp] = useState(false);

  const selected = nodes.find(n => n.id === selectedId) as WorkflowNode | undefined;
  const onConnect = useCallback((connection: Connection) => {
    setEdges(eds => addEdge({ ...connection, id: `e-${connection.source}-${connection.sourceHandle}-${connection.target}`, label: connection.sourceHandle?.toUpperCase(), style: { stroke: connection.sourceHandle === "yes" ? "#16a37b" : "#e29a38", strokeWidth: 2 } }, eds));
  }, [setEdges]);

  const addNode = () => {
    const id = `decision-${Date.now()}`;
    const node: WorkflowNode = { id, type: "decision", position: { x: 180 + (nodes.length % 3) * 260, y: 130 + Math.floor(nodes.length / 3) * 180 }, data: { label: "New decision", prompt: "Enter a yes/no question for the AI." } };
    setNodes(ns => [...ns, node]);
    setSelectedId(id);
    setNotice("Decision added. Edit its question in the inspector.");
  };

  const updateSelected = (field: "label" | "prompt", value: string) => {
    if (!selectedId) return;
    setNodes(ns => ns.map(n => n.id === selectedId ? { ...n, data: { ...n.data, [field]: value } } : n));
  };

  const runWorkflow = async () => {
    if (running) return;
    setRunning(true); setLogs([]);
    setNodes(ns => ns.map(n => ({ ...n, data: { ...n.data, result: undefined, status: "idle" } })));
    setNotice("Starting AI workflow…");
    try {
      const res = await fetch("/api/execute", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ nodes, edges, startNodeId: nodes[0]?.id }) });
      const data = await res.json();
      const entries = (data.logs || []) as LogEntry[];
      setLogs(entries);
      setHistory(h => [entries, ...h].slice(0, 10));
      const resultById = new Map(entries.map(e => [e.nodeId, e.answer]));
      setNodes(ns => ns.map(n => {
        const result = resultById.get(n.id);
        return { ...n, data: { ...n.data, result, status: result ? "success" : "idle" } };
      }));
      if (!res.ok) setNotice(data.error || "Workflow execution failed.");
      else setNotice(`Workflow finished · ${entries.length} decision${entries.length === 1 ? "" : "s"} evaluated.`);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Unable to execute workflow.");
    } finally { setRunning(false); }
  };

  const saveWorkflow = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ nodes, edges }));
    setSaved(true); setNotice("Workflow saved in this browser.");
    window.setTimeout(() => setSaved(false), 1800);
  };

  const loadWorkflow = () => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) { setNotice("No saved workflow found in this browser."); return; }
    try {
      const graph = JSON.parse(raw);
      if (!Array.isArray(graph.nodes) || !Array.isArray(graph.edges)) throw new Error("Invalid workflow");
      setNodes(graph.nodes); setEdges(graph.edges); setNotice("Saved workflow loaded.");
    } catch { setNotice("Could not read the saved workflow."); }
  };

  const exportWorkflow = () => {
    const blob = new Blob([JSON.stringify({ nodes, edges }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob); const a = document.createElement("a");
    a.href = url; a.download = "branch-workflow.json"; a.click(); URL.revokeObjectURL(url);
  };

  const importWorkflow = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const graph = JSON.parse(String(reader.result));
        if (!Array.isArray(graph.nodes) || !Array.isArray(graph.edges)) throw new Error("Invalid");
        setNodes(graph.nodes); setEdges(graph.edges); setNotice("JSON workflow imported.");
      } catch { setNotice("Import failed: expected a JSON file with nodes and edges arrays."); }
    };
    reader.readAsText(file);
  };

  const reset = () => { setNodes(starterGraph.nodes); setEdges(starterGraph.edges as Edge[]); setLogs([]); setSelectedId("start"); setNotice("Sample workflow restored."); };
  const deleteSelected = () => {
    if (!selectedId) return;
    setNodes(ns => ns.filter(n => n.id !== selectedId));
    setEdges(es => es.filter(e => e.source !== selectedId && e.target !== selectedId));
    setSelectedId(null); setNotice("Decision deleted.");
  };

  const statusText = useMemo(() => running ? "EXECUTING" : logs.length ? "LAST RUN COMPLETE" : "READY", [running, logs.length]);

  return <main className="flex h-screen min-h-[680px] flex-col overflow-hidden">
    <header className="z-10 flex h-[68px] shrink-0 items-center justify-between border-b border-slate-200 bg-white px-6">
      <div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-xl bg-accent text-white"><GitBranch size={19}/></div><div><div className="text-[15px] font-bold tracking-tight">branch<span className="text-accent">.</span></div><div className="text-[10px] font-medium uppercase tracking-[.15em] text-slate-400">AI workflow studio</div></div><span className="ml-3 rounded-full border border-slate-200 px-2.5 py-1 text-[10px] font-semibold text-slate-500">UNTITLED WORKFLOW</span></div>
      <div className="flex items-center gap-2">
        <button onClick={() => setShowHelp(true)} className="mr-1 rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" title="How it works"><CircleHelp size={17}/></button>
        <button onClick={loadWorkflow} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"><Upload size={14}/>Load</button>
        <button onClick={saveWorkflow} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"><Save size={14}/>{saved ? "Saved" : "Save"}</button>
        <button onClick={exportWorkflow} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"><Download size={14}/>Export</button>
        <button onClick={runWorkflow} disabled={running || !nodes.length} className="ml-1 flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-violet-700 disabled:opacity-50"><Play size={14} fill="currentColor"/>{running ? "Running…" : "Run workflow"}</button>
      </div>
    </header>

    <div className="flex min-h-0 flex-1">
      <aside className="z-[1] flex w-[220px] shrink-0 flex-col border-r border-slate-200 bg-white p-4">
        <div className="mb-3 text-[10px] font-bold uppercase tracking-[.16em] text-slate-400">Build</div>
        <button onClick={addNode} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 text-left transition hover:border-violet-200 hover:bg-violet-50/50"><span className="rounded-lg bg-violet-50 p-2 text-accent"><GitBranch size={17}/></span><span><span className="block text-xs font-bold">Decision node</span><span className="mt-0.5 block text-[10px] text-slate-400">Ask AI a yes/no question</span></span><Plus size={15} className="ml-auto text-slate-400"/></button>
        <div className="mb-2 mt-7 text-[10px] font-bold uppercase tracking-[.16em] text-slate-400">Canvas tools</div>
        <button onClick={reset} className="flex items-center gap-2 rounded-lg px-2 py-2 text-xs font-medium text-slate-500 hover:bg-slate-50"><RotateCcw size={14}/>Restore sample</button>
        <label className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-xs font-medium text-slate-500 hover:bg-slate-50"><FileJson size={14}/>Import JSON<input type="file" accept=".json,application/json" className="hidden" onChange={e => importWorkflow(e.target.files?.[0])}/></label>
        <div className="mt-auto rounded-xl bg-slate-50 p-3"><div className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-700"><Sparkles size={14} className="text-accent"/>Quick guide</div><p className="text-[11px] leading-5 text-slate-500">Connect the green YES and amber NO handles to define the next decision. Select a node to edit its prompt.</p><button onClick={() => setShowHelp(true)} className="mt-2 text-[10px] font-bold text-accent">Learn the basics →</button></div>
      </aside>

      <section className="relative min-w-0 flex-1">
        <div className="absolute left-4 top-4 z-10 flex items-center gap-2 rounded-lg border border-slate-200 bg-white/95 px-3 py-2 shadow-sm"><span className={`h-2 w-2 rounded-full ${running ? "animate-pulse bg-accent" : "bg-emerald-500"}`}/><span className="text-[10px] font-bold tracking-[.1em] text-slate-500">{statusText}</span><span className="h-3 w-px bg-slate-200"/><span className="text-[10px] text-slate-400">{nodes.length} nodes · {edges.length} connections</span></div>
        <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} onConnect={onConnect} onNodeClick={(_, n) => setSelectedId(n.id)} onPaneClick={() => setSelectedId(null)} fitView fitViewOptions={{ padding: .22 }} deleteKeyCode={["Backspace","Delete"]} proOptions={{ hideAttribution: true }}>
          <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="#dce1eb"/>
          <Controls position="bottom-left" showInteractive={false}/>
          <MiniMap position="bottom-right" nodeColor="#b9b2f5" maskColor="rgba(247,248,251,.7)" />
        </ReactFlow>
        <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full border border-slate-200 bg-white/90 px-3 py-1.5 text-[10px] text-slate-400 shadow-sm">Drag to connect · Scroll to zoom · Select a node to edit</div>
      </section>

      <aside className="flex w-[300px] shrink-0 flex-col border-l border-slate-200 bg-white">
        <div className="border-b border-slate-100 p-4">
          <div className="mb-3 flex items-center justify-between"><span className="text-[10px] font-bold uppercase tracking-[.16em] text-slate-400">Inspector</span>{selected && <button onClick={deleteSelected} className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={14}/></button>}</div>
          {selected ? <div className="space-y-3">
            <div className="flex items-center gap-2"><span className="rounded-lg bg-violet-50 p-2 text-accent"><GitBranch size={15}/></span><div><div className="text-xs font-bold text-slate-800">Decision node</div><div className="text-[10px] text-slate-400">ID: {selected.id}</div></div></div>
            <label className="block"><span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-400">Node title</span><input value={selected.data.label} onChange={e => updateSelected("label", e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-accent focus:ring-2 focus:ring-accent/10"/></label>
            <label className="block"><span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-400">AI prompt</span><textarea rows={4} value={selected.data.prompt} onChange={e => updateSelected("prompt", e.target.value)} className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2 text-xs leading-5 outline-none focus:border-accent focus:ring-2 focus:ring-accent/10"/></label>
            <p className="text-[10px] leading-4 text-slate-400">The AI evaluates this prompt and returns only YES or NO. The matching output connection determines the next node.</p>
          </div> : <div className="rounded-xl bg-slate-50 p-4 text-center"><GitBranch size={20} className="mx-auto mb-2 text-slate-300"/><p className="text-xs font-semibold text-slate-600">Nothing selected</p><p className="mt-1 text-[10px] leading-4 text-slate-400">Choose a decision node on the canvas to edit its settings.</p></div>}
        </div>
        <div className="flex border-b border-slate-100 px-4"><button onClick={() => setTab("logs")} className={`border-b-2 px-3 py-3 text-[10px] font-bold ${tab === "logs" ? "border-accent text-accent" : "border-transparent text-slate-400"}`}><Activity size={12} className="mr-1 inline"/>RUN LOGS</button><button onClick={() => setTab("history")} className={`border-b-2 px-3 py-3 text-[10px] font-bold ${tab === "history" ? "border-accent text-accent" : "border-transparent text-slate-400"}`}><Clock3 size={12} className="mr-1 inline"/>HISTORY</button></div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {tab === "logs" ? logs.length ? <div className="space-y-3">{logs.map((log, i) => <div key={log.nodeId + i} className="rounded-xl border border-slate-100 p-3"><div className="mb-2 flex items-center justify-between"><span className="text-[11px] font-bold text-slate-700">{i + 1}. {log.label}</span><span className={`rounded-md px-2 py-1 text-[9px] font-bold ${log.answer === "YES" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{log.answer}</span></div><p className="text-[10px] leading-4 text-slate-500">{log.prompt}</p><p className="mt-2 text-[9px] text-slate-300">{new Date(log.at).toLocaleTimeString()}</p></div>)}</div> : <div className="py-10 text-center"><Activity size={22} className="mx-auto mb-2 text-slate-200"/><p className="text-xs font-semibold text-slate-500">No runs yet</p><p className="mx-auto mt-1 max-w-[180px] text-[10px] leading-4 text-slate-400">Run your workflow to see AI decisions and execution details here.</p></div> : history.length ? <div className="space-y-3">{history.map((run, i) => <div key={i} className="rounded-xl border border-slate-100 p-3"><div className="mb-2 flex items-center justify-between"><span className="text-[11px] font-bold text-slate-700">Run #{history.length - i}</span><span className="text-[9px] text-slate-400">{run.length} steps</span></div><div className="flex flex-wrap gap-1">{run.map((l, j) => <span key={j} className={`rounded px-1.5 py-1 text-[9px] font-bold ${l.answer === "YES" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{l.answer}</span>)}</div></div>)}</div> : <p className="py-10 text-center text-xs text-slate-400">Your run history will appear here.</p>}
        </div>
        <div className="border-t border-slate-100 px-4 py-3"><div className="flex items-start gap-2"><span className="mt-0.5 h-1.5 w-1.5 rounded-full bg-emerald-500"/><p className="text-[10px] leading-4 text-slate-500">{notice}</p></div></div>
      </aside>
    </div>
    {showHelp && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/30 p-4" onClick={() => setShowHelp(false)}><div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl" onClick={e => e.stopPropagation()}><div className="mb-4 flex items-center justify-between"><div className="flex items-center gap-2 text-sm font-bold"><Sparkles size={17} className="text-accent"/>Build your first workflow</div><button onClick={() => setShowHelp(false)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"><X size={16}/></button></div><ol className="space-y-3 text-xs leading-5 text-slate-600"><li><b className="text-slate-800">1. Add decisions.</b> Each node is a question the AI answers with YES or NO.</li><li><b className="text-slate-800">2. Connect branches.</b> Drag from the green YES or amber NO handle to the next node.</li><li><b className="text-slate-800">3. Configure prompts.</b> Select a node and edit its title and question in the inspector.</li><li><b className="text-slate-800">4. Run it.</b> The workflow follows the matching branch and records every decision in Run Logs.</li><li><b className="text-slate-800">5. Save or export.</b> Save in this browser or export the graph as JSON.</li></ol><button onClick={() => setShowHelp(false)} className="mt-5 w-full rounded-lg bg-accent py-2.5 text-xs font-bold text-white">Got it</button></div></div>}
  </main>;
}
