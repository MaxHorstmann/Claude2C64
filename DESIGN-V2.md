# Claude2C64 v2 — Design Plan

## Context

v1 is a one-shot generate-and-copy app (Vue, Vercel serverless, C64 BASIC). v2 is a fundamentally different product: a **continuous AI game development loop** where the user iteratively describes and refines a C64 game via conversation, Claude generates and modifies 6502 assembly, compiles it, and loads the result into a live in-browser C64 emulator the user can actually play.

## Architecture Overview

```
+---------------------------+     +---------------------------+
|      Chat Pane            |     |    C64 Emulator (iframe)  |
|  - User messages          |     |    vc64web (WASM)         |
|  - Agent activity feed    |     |                           |
|    (thinking, tool calls, |     |    .prg auto-loaded on    |
|     compile results)      |     |    successful compile     |
|  - Text input             |     |                           |
+---------------------------+     +---------------------------+
            |  WebSocket                      ^
            v                                 | postMessage
+-------------------------------------------+
|           Backend (Fastify + TS)           |
|  - Claude API (tool use, streaming)       |
|  - 64tass compilation                     |
|  - Session state (source, history)        |
+-------------------------------------------+
```

## Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Frontend | React + TypeScript (Vite) | User preference |
| Emulator | vc64web via iframe | Cycle-accurate WASM emulator; iframe isolates GPL-3.0 |
| Assembler | 64tass, server-side | Mature, proven (used by mcp-c64), outputs .prg directly |
| Deployment | Kubernetes (KIND local, AKS prod) | User preference; no timeout constraints |
| AI model | claude-sonnet-4-6 with tool use | Fast, capable for 6502 codegen; upgrade to Opus if needed |
| Agent arch | Single conversation with tool use | Simpler than multi-agent; tool loop handles compile-fix iteration naturally |
| State mgmt | React Context + useReducer | No Redux needed for this scope |
| Backend | Fastify + TypeScript | Good WebSocket support, TypeScript-first |

## Project Structure (Monorepo)

```
Claude2C64/
  packages/
    frontend/           # React + TS + Vite
      src/
        components/     # ChatPane, EmulatorPane, SplitLayout, AgentActivityFeed
        hooks/          # useWebSocket, useEmulator, useSession
        types/
        App.tsx
    backend/            # Fastify + TS
      src/
        server.ts
        routes/         # sessions, compile, health
        agent/          # agentLoop, tools, systemPrompt, sourceManager
        services/       # compiler (64tass wrapper), claudeClient
      Dockerfile
  k8s/
    base/               # Deployments, Services, Ingress, Secrets
    overlays/
      local/            # KIND patches
      production/       # AKS patches (TLS, ACR images, HPA)
  docker-compose.yaml   # Local dev alternative
  package.json          # npm workspaces root
```

## Key Components

### 1. Agent System — Claude with Tool Use

Single Claude conversation per session. Claude gets 5 tools:

| Tool | Purpose |
|------|---------|
| `read_source` | Read the current assembly source |
| `write_source` | Replace the full assembly source (initial version / large rewrites) |
| `edit_source` | Targeted search-and-replace edit (small changes) |
| `compile` | Run 64tass, return success/errors. On success, .prg is sent to the emulator |
| `get_c64_reference` | Look up C64 hardware details (VIC-II regs, SID, memory map, KERNAL) |

The backend runs a manual agentic loop: send user message to Claude, process tool calls, feed results back, repeat until Claude returns a text response or hits max iterations (10). Each tool call and result is streamed to the frontend over WebSocket so the user can see agent activity in real time.

The system prompt instructs Claude to always compile after changes and retry on errors (up to 3 attempts).

### 2. vc64web Emulator Integration

**Loading .prg files** (discovered from vc64web source):
```typescript
iframe.contentWindow.postMessage({
  cmd: 'load',
  file_name: 'game.prg',
  file: prgUint8Array,  // raw binary
}, '*');
```

**Reset**: `postMessage({ cmd: 'script', script: 'wasm_reset(); reset_keyboard();' })`

**ROM handling**: Config hash `{ openROMS: true }` auto-fetches free MEGA65 ROMs from `mega65.github.io`. No ROM distribution needed.

**Iframe URL**: `https://vc64web.github.io/#${encodeURIComponent(JSON.stringify(config))}` during dev. Self-hosted in production.

### 3. Backend

- **Fastify** server with `@fastify/websocket`
- **Endpoints**: `POST /api/sessions`, `GET /api/sessions/:id`, `WS /api/sessions/:id/ws`, `POST /api/compile`, `GET /api/sessions/:id/source`
- **Compiler service**: Writes .asm to temp file, runs `64tass --cbm-prg -o game.prg game.asm`, captures stdout/stderr
- **Session state**: In-memory Map (session ID -> { conversationHistory, currentSource, lastPrg }). Sessions expire after 1h inactivity. Redis persistence is future work.
- **WebSocket protocol**: JSON messages with types: `user_message`, `agent_thinking`, `tool_call`, `tool_result`, `compilation_result`, `source_update`, `agent_response`

### 4. Frontend

- **Split pane**: `react-resizable-panels` for draggable divider
- **Chat pane**: Message list (user + agent responses) + collapsible agent activity feed (tool calls, compilation results) + text input
- **Emulator pane**: vc64web iframe + control bar (reset, toggle audio)
- **Optional**: Assembly source viewer (collapsible panel showing current .asm)
- **WebSocket hook**: Auto-reconnect, parse incoming events, dispatch to state

### 5. Containerization & K8s

- **Frontend container**: Multi-stage build (node -> nginx), serves static React build
- **Backend container**: `node:20-bookworm-slim` + 64tass installed via apt/compile from source
- **K8s Ingress**: Routes `/api/*` to backend, `/` to frontend. WebSocket timeout set to 3600s
- **Secrets**: `ANTHROPIC_API_KEY` in K8s Secret, mounted as env var
- **Local dev**: `kind create cluster`, build & load images, `kubectl apply -k k8s/overlays/local/`, port-forward

## Implementation Phases

### Phase 1: Foundation
- Monorepo scaffold (workspaces, tsconfig, packages)
- Backend: Fastify server, health endpoint, 64tass compiler service, session CRUD
- Frontend: React app, split-pane layout, vc64web iframe embedding
- **Verify**: POST assembly to compile endpoint, get .prg, manually load into emulator

### Phase 2: Agent Loop
- Backend: Claude API client, tool definitions, agentic loop, WebSocket streaming
- Frontend: WebSocket connection, chat UI, agent activity feed
- Wire up auto-load: compilation success -> .prg sent to emulator iframe
- **Verify**: Type "make a bouncing ball", watch agent write code, compile, load into emulator

### Phase 3: Polish & Deploy
- Error handling (compile timeout, API errors, WS reconnection)
- Assembly source viewer panel
- Dockerfiles, K8s manifests (Kustomize), KIND test
- C64 reference data for the `get_c64_reference` tool

### Phase 4: Production (future)
- AKS deployment with TLS (cert-manager)
- Self-hosted vc64web
- Session persistence (Redis)
- Rate limiting, auth, multi-user

## Verification

- **Unit tests** (Vitest): compiler service (valid/invalid .asm), tool handlers, session management
- **Integration test**: Full agent loop with recorded Claude API responses
- **Manual E2E**: Type a game description, observe agent activity, verify game runs in emulator, provide feedback, verify game updates
- **Local K8s**: Deploy to KIND, verify ingress routes, WebSocket connectivity
