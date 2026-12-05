# Teach, Don't Tell — Binary Search AI Learning Companion

## Project Description
**Teach, Don't Tell** is a Socratic AI Learning Companion for mastering Binary Search without spoilers, built in a **Premium Editorial Learning Studio** interface. The default experience preserves the official Hackathon Challenge (`[3, 8, 12, 17, 23, 31, 38, 42, 56]`, `target = 31`, `low = 0`, `high = 8`), while a Challenge Library adds Beginner/Intermediate/Advanced Practice Mode challenges and a Custom Challenge Builder. An interactive, deterministic Binary Search visualizer stays synchronized with the selected challenge, and the AI Tutor supports both **English** and **Simple Hinglish**, **Ask a Doubt**, **Request a Hint**, and **Show Solution** controls under strict server-enforced guardrails.

### Key Features
- **Official Hackathon Compliance:** Server-enforced limits of 3 learner turns, 2 progressive hints, and 1 neutral clarification; immediate **Show Solution** (counts as the current turn); clean **Start New Run** resets; single evidence-based next-step recommendation; no personal learner data storage.
- **Challenge Library & Custom Builder:** Switch between the Official Hackathon Challenge, Practice Mode (Beginner, Intermediate, Advanced including absent targets), or build custom strictly ascending arrays with server-side validation.
- **Interactive Binary Search Visualizer:** Displays `L`/`M`/`H` pointers, current comparison, candidate vs. eliminated ranges, inspected middle count, and `Previous Step`, `Next Step`, `Replay`, and `Reset Visualization` controls.
- **Misconception Detection & Session Summary:** Identifies common Binary Search misunderstandings (linear scan confusion, wrong midpoint formula, wrong `low`/`high` updates, index vs. value confusion, unsorted array assumptions) and summarizes strengths, misconceptions, hints used, understanding label, and next-step recommendation.

### Technology Stack
- **Backend:** Node.js (`>= 20`), Express 5, HMAC-SHA256 signed state tokens (`node:crypto`)
- **AI Provider:** Google Gemini REST API (`gemini-3.5-flash-lite` by default) with strict JSON schema validation and a clearly labelled rule-based fallback
- **Frontend:** Vanilla HTML, CSS, and ES Modules (no external frontend build step)

---

## Architecture Overview
- `server.js`: Express API (`GET /api/health`, `GET /api/challenge`, `POST /api/run/new`, `POST /api/challenge/custom`, `POST /api/tutor`) and static frontend hosting.
- `lib/challengeData.js`: Deterministic `computeBinarySearchTrace`, Official & Practice Challenge Library, and custom array/target validator.
- `lib/geminiClient.js`: Server-side Gemini client (`process.env.GEMINI_API_KEY` via `x-goog-api-key`) with dynamic challenge context and language preference.
- `lib/tutorEngine.js`: Server-enforced turn/hint/clarification state machine, prompt-injection/empty-input guards, misconception detection, and rule-based fallback.
- `lib/stateToken.js`: HMAC-SHA256 signing and verification for stateless, tamper-resistant run tokens.
- `public/`: Editorial Learning Studio UI (`index.html`, `styles.css`, `app.js`).

---

## Local Setup & Run

### Prerequisites
- Node.js `>= 20` (tested on `v26.13.1`)
- A Gemini API key in `.env` (never commit `.env` or expose keys in frontend code):
  ```env
  GEMINI_API_KEY=your_gemini_api_key_here
  ```

### Install & Start
```bash
npm install
npm start
```
Then open `http://localhost:3000`.

### Endpoints
- `GET /api/health` — Server and provider configuration check
- `GET /api/challenge` — Concept Card, Challenge Library, active problem, and signed initial state token
- `POST /api/run/new` — Reset run state cleanly (for Official, Practice, or Custom challenge)
- `POST /api/challenge/custom` — Validate and start a custom sorted-array challenge
- `POST /api/tutor` — Submit a learner response, `ask_doubt`, `request_hint`, or `show_solution` action

---

## Deployment

### Vercel (Free Tier)
`vercel.json` routes `/api/*` to `server.js` and serves `public/` statically:
1. Push the `promptwar-learning-companion` repo to GitHub (`.env` and `node_modules/` are excluded by `.gitignore`).
2. Import the project in Vercel, set `GEMINI_API_KEY` (and optionally `SESSION_SECRET`) in **Environment Variables**, and deploy.

### Render / Railway (Free Tier)
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Environment Variables:** `GEMINI_API_KEY`, `SESSION_SECRET` (optional)
