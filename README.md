# PrepDojo — AI-Powered Interview Practice

A full-stack MERN app that helps freshers prepare for interviews. Practise scored question rounds,
sit a live conversation with an AI interviewer, study with model answers, and watch your belt
climb from White to Black.

## Features

**Practise**
- Technical, coding, HR and MCQ rounds for six stacks: MERN, MEAN, Java Full Stack, Python Full Stack, AI/ML, Data Science
- Practice mode (3 min per question) and Mock mode (90 s per question) with a countdown timer
- Instant score, feedback, improvement tips, a **model answer** and a follow-up to prepare for
- **Weak-topic drill** that builds a session from the topics you score lowest on
- Optional **fresh AI-written questions** mixed into a session

**AI mock interview**
- A turn-by-turn conversation: the interviewer asks, you answer, it reacts and asks a follow-up
- Four rounds (introduction, two technical/coding, behavioural) and a full written report
- Works without an AI key using the question bank's follow-ups; with a Gemini key the follow-ups and report are written live

**Learn mode**
- Browse the whole question bank by stack and category with model answers and key concepts

**Delivery and voice**
- Voice input (speech to text), read-aloud questions, live word / filler-word / speaking-time counts

**Progress**
- Daily goal and streak, 14-day activity strip, badges, score trend, category averages
- Belt system: White 0+, Yellow 40+, Green 60+, Brown 75+, Black 90+
- Session history (practice and interviews), printable report ("Save as PDF")
- Light and dark theme

**Engineering**
- JWT auth, hashed passwords, `helmet`, rate limiting (stricter on AI routes), input limits
- AI calls always fall back to rule-based scoring, so the app works with no key
- Automated tests for scoring, streaks, AI fallbacks and the full interview flow (`npm test`)

## Tech stack

MongoDB (Mongoose) · Express · React 18 (Vite, Tailwind, Recharts) · Node.js · Gemini API (optional)

## Project structure

```
backend/
  server.js               App setup: helmet, CORS, rate limits, routes
  config/db.js            MongoDB connection
  models/                 User, Question, Session
  middleware/             auth.js (JWT), limits.js (rate limiting)
  routes/                 auth, questions, sessions, interview, progress
  utils/
    evaluate.js           Rule-based scoring (also the fallback)
    gemini.js             Gemini REST wrapper
    llmEvaluate.js        AI answer scoring
    aiTools.js            AI follow-ups, reports, question generation
    sessionStats.js       Overall/category scores, weak topics, fallback report
    progress.js           Streaks, daily goal, badges
  seed/                   Question bank (96 questions) + seed script
  tests/                  Tests that run without MongoDB
frontend/
  vercel.json             SPA routing for Vercel
  src/pages/              Landing, Login, Register, Home, Setup, Practice,
                          InterviewStart, InterviewChat, Results, History, Learn
  src/components/         AppShell, ScoreGauge, BeltChip, Timer, VoiceInput, SpeakButton, ...
  src/lib/                belts, roles, delivery stats, speech, startPractice
```

## Run locally

Requirements: Node.js 18+, and MongoDB (local install or a free Atlas cluster).

```
cd backend
npm install
copy .env.example .env        (Windows)   |   cp .env.example .env   (Mac/Linux)
```
Edit `.env`: set `MONGO_URI` and a long random `JWT_SECRET` (and optionally `GEMINI_API_KEY`). Then:
```
npm run seed
npm run dev
```
In a second terminal:
```
cd frontend
npm install
npm run dev
```
Open http://localhost:5173

Run the tests: `cd backend && npm test`

## Environment variables

Backend (`backend/.env`, never commit it):

| Name | Purpose |
|---|---|
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret used to sign login tokens |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `7d` |
| `CLIENT_ORIGIN` | Allowed frontend origin(s), comma-separated, no trailing slash |
| `GEMINI_API_KEY` | Optional. Enables the live AI interviewer, AI scoring and AI questions |
| `GEMINI_MODEL` | Optional. Defaults to `gemini-3.7-flash` |
| `TZ_OFFSET_MINUTES` | Optional. Minutes ahead of UTC for "today" in streaks (330 = India) |

Frontend (Vercel environment, or `frontend/.env` locally):

| Name | Purpose |
|---|---|
| `VITE_API_URL` | Backend URL including `/api` |

## Deploy

1. **Database**: MongoDB Atlas free cluster. Under Network Access allow `0.0.0.0/0` so the hosted backend can connect. Free clusters pause after long inactivity; resume from the Atlas dashboard.
2. **Backend (Render)**: Web Service, Root Directory `backend`, Build `npm install`, Start `npm start`. Add the backend variables, with `CLIENT_ORIGIN` set to your Vercel URL.
3. **Seed once**: run `npm run seed` locally with `MONGO_URI` pointing at Atlas (re-run it after pulling a version with new questions; AI-generated questions are kept).
4. **Frontend (Vercel)**: Root Directory `frontend`, add `VITE_API_URL=https://<your-render-app>.onrender.com/api`.

Free Render instances sleep when idle, so the first request can take 30-50 seconds. A free uptime monitor
pinging `/api/health` every 10 minutes keeps it awake.

## Upgrading from an earlier version

- Existing accounts and sessions keep working; new progress fields fill in automatically.
- Run `npm run seed` again to load the 96-question bank.
- Redeploy the backend (it installs `helmet` and `express-rate-limit`).

## Adding questions

Edit `backend/seed/questions.js` (helpers `T`, `C`, `H`, `M` keep entries short) and run `npm run seed`.
