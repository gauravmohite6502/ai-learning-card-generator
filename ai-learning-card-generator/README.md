# AI Learning Card Generator

A small full-stack app: a user types a topic, and three AI-generated learning
cards stream into the page one at a time over a WebSocket connection. A
built-in test toggle lets you simulate a clean run or a run where the third
card fails and has to be retried.

**Stack:** React (Vite) frontend · Node.js + `ws` backend · OpenAI for content
generation · WebSockets for all client/server communication.

---

## 1. Project structure

```
ai-learning-card-generator/
 backend/
    server.js              WebSocket + HTTP server, message routing
         services/
           aiService.js       OpenAI calls + local mock generator
         package.json
         .env.example
 frontend/
       src/
             App.jsx             Main app state + WebSocket message handling
             hooks/useWebSocket.js
             components/
                 TopicForm.jsx
                 ModeToggle.jsx
                 LearningCard.jsx
                 StatusConsole.jsx
       package.json
       .env.example
```

## 2. Setup & how to run it

You need **Node.js 18+** installed. The backend and frontend are two
separate apps, run in two separate terminals.

### Backend

```bash
cd backend
npm install
cp .env.example .env
```

Open `.env` and add your OpenAI key:

```
OPENAI_API_KEY=sk-...your-key...
```

Then start it:

```bash
npm start          # or: npm run dev (auto-restarts on file changes, requires nodemon)
```

You should see:

```
HTTP/WS server listening on http://localhost:8080
WebSocket endpoint:        ws://localhost:8080
AI mode:                   OpenAI live
```

**No OpenAI key handy?** Leave `OPENAI_API_KEY` blank (or set `MOCK_MODE=true`)
and the backend automatically falls back to a built-in local generator that
produces placeholder cards with the same shape and timing as the real thing.
This is what "AI mode: MOCK" means in the startup log — useful for testing
the WebSocket flow without spending API credits. See the "real API key vs
mock mode" note further down.

### Frontend

In a second terminal:

```bash
cd frontend
npm install
cp .env.example .env   # default already points at ws://localhost:8080
npm run dev
```

Open the URL it prints (typically `http://localhost:5173`).

### Quick start summary

| Step | Command |
|---|---|
| 1 | `cd backend && npm install && cp .env.example .env` (add your key) |
| 2 | `npm start` |
| 3 | `cd frontend && npm install && cp .env.example .env && npm run dev` |
| 4 | Open the printed `localhost:5173` URL |

## 3. How the WebSocket flow works

There's a single persistent WebSocket connection per browser tab, opened
when the page loads. Every interaction after that — generating cards,
retrying a failed card — reuses that same connection rather than opening a
new one.

**Message types, client → server:**

| Type | Payload | Meaning |
|---|---|---|
| `generate` | `{ topic, mode }` | Start generating 3 cards for `topic`. `mode` is `"success"` or `"failure"`. |
| `retry` | `{ topic, cardNumber }` | Re-generate just one card on the existing connection. |

**Message types, server → client:**

| Type | Meaning |
|---|---|
| `connected` | Sent right after the socket opens. |
| `status` | A general progress message ("Generating 3 cards for…"). |
| `card_loading` | A specific card (`cardNumber`) has started generating. |
| `card_success` | A card finished; payload includes `{ title, keyConcept, funFact }`. |
| `card_error` | A card failed; payload includes a human-readable `message`. |
| `generation_halted` | The 3-card pipeline stopped early because a card failed. |
| `complete` | All 3 cards are now in a success state. |
| `error` | Something else went wrong (bad input, malformed message, etc). |

**Sequence for a normal run:**

```
client → generate
server → status
server → card_loading (1) → card_success (1)
server → card_loading (2) → card_success (2)
server → card_loading (3) → card_success (3)
server → complete
```

The frontend keeps an array of 3 card objects in state. Each incoming
`card_loading` / `card_success` / `card_error` message updates exactly one
entry in that array by `cardNumber`, which is what makes the cards appear to
"stream in" one at a time rather than all rendering at once.

## 4. How the failure & retry scenario works

Flip the **Test scenario** toggle to **Failure mode** before clicking
Generate. The backend then deliberately fails card 3 (`server.js` has a
hard-coded simulated error for this case — see `generateAndSendCard`'s
`forceFail` flag) instead of calling the AI service for it. This exists
purely so the failure/retry path is reproducible on demand, without relying
on a real, intermittent API failure.

What happens, step by step:

1. Card 1 generates and succeeds normally.
2. Card 2 generates and succeeds normally.
3. Card 3 enters its loading state, then comes back as `card_error` with a
   message like *"Simulated failure: the AI provider timed out generating
   Card 3."* The server also sends `generation_halted` — it does **not**
   keep trying further cards after a failure.
4. Cards 1 and 2 stay exactly as they are on screen; only card 3 switches to
   an error state with a **Retry card** button.
5. Clicking Retry sends a `retry` message over the **same** WebSocket
   connection (no reconnect). The server re-runs generation for card 3 only
   — and a retry is never forced to fail, so it succeeds.
6. Once card 3 succeeds, the server sends `complete` and the green
   completion banner appears.

In **Success mode**, the exact same code path runs for all 3 cards with
`forceFail` simply never set to `true`, so all three succeed back-to-back.

## 5. Assumptions & extra features

- **Mock AI mode.** If `OPENAI_API_KEY` is empty (or `MOCK_MODE=true` is set
  in `backend/.env`), the backend skips the OpenAI call entirely and returns
  locally-generated placeholder cards with a small artificial delay, so the
  loading/streaming UI is still fully testable without an API key or cost.
  This was an assumption made for ease of grading/testing — remove the env
  var or set a real key to use live OpenAI generation.
- **Cards cover different angles on purpose.** Rather than 3 generic cards,
  each prompt asks the model for a different angle of the topic (overview →
  mechanism → real-world significance), so the set reads as a small
  progressive lesson rather than 3 repeats of the same content.
- **One persistent connection, not one-per-request.** The frontend opens the
  WebSocket once on mount and reuses it for both the initial `generate` and
  any later `retry` calls, per the requirement that retry use the same
  connection.
- **Generation halts on failure rather than skipping ahead.** When card 3
  fails, the server doesn't attempt anything further automatically; it waits
  for an explicit `retry` from the client. This was a judgment call to keep
  the failure state visible and explicit rather than silently recovering.
- **Status console.** A small terminal-style log panel shows the raw
  sequence of WebSocket events as they arrive — added mainly so the
  WebSocket flow is visible/inspectable in the UI itself, not just in the
  browser dev tools.
- **Input validation.** Empty/whitespace-only topics are rejected both
  client-side (Generate button stays disabled) and server-side (`generate`
  with an empty topic returns an `error` message instead of proceeding).

## 6. Notes

- The backend has no database — everything is in-memory per WebSocket
  connection, which is sufficient for this scope.
- CORS isn't relevant here since this is a raw WebSocket server, not a REST
  API; the frontend's `VITE_WS_URL` just needs to point at wherever the
  backend ends up running (`backend/server.js` reads `PORT` from `.env`,
  default `8080`).
