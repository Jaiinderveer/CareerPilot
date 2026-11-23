# CareerPilot

AI-powered adaptive technical mock interview and career intelligence platform for university students, fresh graduates, and entry-level developers. Built with React 18, Vite, Tailwind CSS v4, FastAPI, Supabase, Google Gemini, and ElevenLabs.

---

## Core Features

- **Company-Specific Mock Interviews:** Customize rounds (Technical, System Design, HR) by target company, role, duration, and optional job description.
- **Human-Like Voice Interaction:** Realtime Speech-to-Text (ElevenLabs Scribe WebSocket) and question audio narration (ElevenLabs TTS).
- **Dynamic Follow-Up Probing:** Adaptive Controller and Gemini Evaluator analyze candidate answers against criterion-level rubrics to probe deeper on gaps.
- **Evidence-Based Evaluation Reports:** Post-interview breakdown with readiness scoring, topic mastery, criterion evidence, strengths, weaknesses, and practice recommendations.
- **Career Intelligence & Taxonomy:** Curated company directory, campus placement roadmaps, verified job openings, and 8-skill taxonomy with persistent difficulty tracking.

---

## Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| **Frontend** | React 18 + Vite + Tailwind CSS v4 | Interactive candidate portal and voice interview room |
| **Routing** | React Router v7 | Client-side routing and auth guards |
| **Backend** | FastAPI + Pydantic v2 | Orchestration state machine, adaptive controller, and REST endpoints |
| **Database & Auth** | Supabase PostgreSQL + Auth | User management (PKCE / OAuth), RLS data protection, and storage |
| **LLM Evaluation** | Google Gemini API | Interview planning, rubric evaluation, follow-up probing, narrative report |
| **Voice Layer** | ElevenLabs STT & TTS | Browser WebSocket transcription and server-streamed audio narration |

---

## Repository Structure

```text
backend/
  app/
    core/              # Configuration (config.py), security, and adaptive controller
    routers/           # FastAPI routers: profiles, recruiters, roles, interviews, health
    schemas/           # Pydantic validation contracts
    services/          # Gemini REST provider, ElevenLabs provider, Supabase service
  tests/               # Pytest suite (adaptive logic, AI providers, orchestration, auth)
  .env.example         # Backend environment variable template
frontend/
  src/
    components/        # Layout, navigation, and reusable UI components
    context/           # AuthContext managing Supabase session and user identity
    hooks/             # useVoiceInterview hook for audio recording & playback
    pages/             # Route pages: Dashboard, Setup, Room, Report, Skills, Internships, etc.
    services/          # API client and interview service
  .env.example         # Frontend environment variable template
database/
  migrations/          # Ordered SQL migrations (001 - 008) with full RLS and seed data
.github/workflows/
  ci.yml               # GitHub Actions CI for frontend test/build and backend pytest
```

---

## Getting Started

### Prerequisites

- Node.js 20+
- Python 3.10+
- A Supabase project with Auth and PostgreSQL

---

### Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv .venv

# Activate virtual environment
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
```

Set the following variables in `backend/.env`:

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_PUBLISHABLE_KEY=your-publishable-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
FRONTEND_ORIGIN=http://localhost:5173

# AI & Voice Providers (for Live mode)
GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-3-flash-preview
ELEVENLABS_API_KEY=your-elevenlabs-api-key
ELEVENLABS_VOICE_ID=21m00Tcm4TlvDq8ikWAM
ELEVENLABS_MODEL_ID=eleven_multilingual_v2
```

Run the backend server:

```bash
uvicorn app.main:app --reload --port 8000
```

The API will be available at `http://localhost:8000`. Interactive docs are at `http://localhost:8000/docs`.

---

### Frontend Setup

In a new terminal window:

```bash
cd frontend

# Install dependencies
npm install

# Configure environment
cp .env.example .env
```

Set the following in `frontend/.env`:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
VITE_API_URL=http://localhost:8000
```

Start the Vite development server:

```bash
npm run dev
```

The application will run at `http://localhost:5173`.

---

## Running Tests

### Backend Tests (Pytest)

Run from either repository root or `backend/`:

```bash
cd backend
pytest
```

All 68 tests covering adaptive next-action logic, AI provider formatting, interview orchestration state transitions, CORS, authentication, and profiles should pass.

### Frontend Tests (Vitest) & Build

```bash
cd frontend
npm test
npm run build
```

---

## Database Migrations

Apply migrations in order in your Supabase SQL editor:

1. `001_create_profiles.sql` — Student profile schema.
2. `002_auto_create_student_profiles.sql` — Auth user creation trigger.
3. `003_complete_student_profile_provisioning.sql` — Provisioning enhancements.
4. `004_create_career_intelligence_tables.sql` — Recruiters, roles, and experiences.
5. `005_seed_initial_data.sql` — Initial company data.
6. `006_create_question_bank.sql` — Skills taxonomy, question bank, and rubrics.
7. `007_create_interview_session_tables.sql` — Live session turns, answers, evaluations, skill states, and reports.
8. `008_seed_question_bank.sql` — Seed 8 core skill topics, reviewed questions, and scoring criteria.

---

## Application Routes

| Path | Description | Access |
|---|---|---|
| `/dashboard` | Student readiness overview, recent mock sessions, and opportunities | Protected |
| `/interview/setup` | Interview configuration wizard (Company, Role, Round, Duration) | Protected |
| `/interview/:id` | Full-screen live voice mock interview room with real-time feedback | Protected |
| `/interview/:id/report` | Comprehensive criterion evaluation report with recommendations | Protected |
| `/skills` | 8-skill taxonomy, candidate attempt counts, and proficiency tracking | Protected |
| `/internships` | Verified company internship listings and application links | Protected |
| `/roadmaps` | Structured placement preparation learning tracks | Protected |
| `/recruiters` | Company career intelligence and historical interview experiences | Protected |
| `/profile` | Candidate profile management (college, CGPA, skills, interests) | Protected |
| `/login` / `/signup` | Supabase authentication (Email + Google OAuth) | Public |

---

## License

Private / team project for Hacknauts 2.0.
