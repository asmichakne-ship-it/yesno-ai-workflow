# YES/NO AI Workflow Builder

A visual AI workflow builder where each node asks an AI a question and follows a YES or NO branch. Built with Next.js, React Flow, Inngest, and the OpenAI API.

## Features
- Visual workflow canvas with editable decision nodes
- Explicit YES and NO connections
- AI-powered decisions with strict YES/NO output validation
- Full graph orchestration through Inngest durable functions
- One durable Inngest step per evaluated decision, with retries
- Cycle detection and execution safety limits
- Save/load in browser storage and JSON import/export

## Requirements
- Node.js 20.9+
- npm
- OpenAI API key

## Getting started
```bash
npm install
cp .env.example .env.local
```
Set `OPENAI_API_KEY` in `.env.local`, then start the app and Inngest Dev Server in separate terminals.

Terminal 1:
```bash
npm run dev
```
Terminal 2:
```bash
npm run inngest:dev
```
Open http://localhost:3000 and http://localhost:8288.

## Environment variables
| Variable | Required | Description |
| --- | --- | --- |
| `OPENAI_API_KEY` | Yes | API key used by Inngest decision steps |
| `OPENAI_MODEL` | No | Model name (defaults to `gpt-4o-mini`) |
| `INNGEST_EVENT_KEY` | No | Inngest event key for hosted environments |
| `INNGEST_SIGNING_KEY` | No | Inngest signing key for hosted environments |

## How it works
1. The browser edits a directed graph of decision nodes.
2. **Run workflow** sends the graph to `POST /api/execute`.
3. The API validates the graph and sends a `workflow/run.requested` event to Inngest.
4. The Inngest function traverses the graph from the start node. Each AI evaluation runs inside its own `step.run()`, allowing Inngest to checkpoint and retry individual decisions.
5. The function follows the outgoing YES or NO connection. It stops when that branch has no outgoing connection, or fails safely on a cycle, invalid model response, or invalid graph.

The app confirms that a run was queued. Inspect the Inngest Dev Server at http://localhost:8288 for the execution timeline, decision steps, retries, and final function result.

## Project structure
- `src/app` — Next.js routes and UI
- `src/components` — workflow editor and decision node
- `src/lib` — graph helpers and shared types
- `src/inngest` — Inngest client and durable workflow function

## Submission checklist
- [ ] Add your OpenAI API key to `.env.local` (never commit it)
- [ ] Run `npm run dev` and `npm run inngest:dev`
- [ ] Create a workflow with at least two decision nodes
- [ ] Connect YES and NO branches
- [ ] Run the workflow and inspect the Inngest execution timeline
- [ ] Confirm the final function result and branch path
- [ ] Run `npm run lint` and `npm run build`
