# YES/NO AI Workflow Builder

A visual AI workflow builder where each node asks an AI a question and follows a YES or NO branch. Built with Next.js, React Flow, Inngest, and the OpenAI API.

## Features

- Visual workflow canvas with editable decision nodes
- Explicit YES and NO connections
- AI-powered decisions with strict YES/NO output
- Durable workflow execution with Inngest
- Execution logs and step-by-step status
- Save and load workflows in browser storage
- JSON import and export

## Requirements

- Node.js 20.9+
- npm
- OpenAI API key

## Getting started

```bash
npm install
cp .env.example .env.local
```

Set `OPENAI_API_KEY` in `.env.local`, then run the app and Inngest development server in separate terminals:

```bash
npm run dev
```

```bash
npm run inngest:dev
```

Open http://localhost:3000.

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `OPENAI_API_KEY` | Yes | API key used by the server-side decision function |
| `OPENAI_MODEL` | No | OpenAI model name (defaults to `gpt-4o-mini`) |
| `INNGEST_EVENT_KEY` | No | Inngest event key for hosted environments |
| `INNGEST_SIGNING_KEY` | No | Inngest signing key for hosted environments |

## How it works

The browser stores and edits a directed graph of decision nodes. Starting an execution sends the graph to the server, which dispatches an Inngest event. The Inngest function evaluates each node with the OpenAI API, records the YES/NO result, and follows the matching outgoing edge until it reaches an end node or a safety limit.

## Project structure

- `src/app` — Next.js routes and UI
- `src/components` — workflow editor and panels
- `src/lib` — graph helpers and shared types
- `src/inngest` — Inngest client and workflow function

## Submission checklist

- [ ] Add your OpenAI API key to `.env.local`
- [ ] Run `npm run dev` and `npm run inngest:dev`
- [ ] Create a workflow and connect YES/NO branches
- [ ] Execute and inspect the logs
- [ ] Export a JSON workflow for submission
