<div align="center">

# 🏋️ FitTrack

### AI-Powered Local Fitness Tracker

[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?style=flat-square&logo=fastapi)](https://fastapi.tiangolo.com)
[![Next.js](https://img.shields.io/badge/Next.js-15-black?style=flat-square&logo=next.js)](https://nextjs.org)
[![Ollama](https://img.shields.io/badge/Ollama-Local%20AI-orange?style=flat-square)](https://ollama.ai)
[![SQLite](https://img.shields.io/badge/SQLite-Local%20DB-blue?style=flat-square&logo=sqlite)](https://sqlite.org)
[![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)](LICENSE)

**100% local. No cloud. No subscriptions. Your data stays on your machine.**

Track workouts · Log nutrition · Monitor progress · Get AI coaching — all from your browser.

</div>

---

## ✨ Features

| Feature | Description |
|---|---|
| 🏋️ **Workout Logger** | Log exercises with sets, reps, and weight. Body-part picker with 86+ exercises across 11 muscle groups |
| 🤖 **AI Coach** | Chat with a local LLM (Ollama), get workout plans, analyze nutrition, and parse meals from plain text |
| 🥗 **Nutrition Tracker** | Log meals by type (breakfast/lunch/dinner/snack) with macro breakdown and daily goals |
| 📊 **Progress Dashboard** | Weight trend, workout frequency, macro charts, personal records |
| 🏆 **Personal Records** | Automatic PR detection with estimated 1RM (Epley formula) on every logged set |
| 📋 **Workout Templates** | Push A / Pull A / Leg Day / Upper Body — one tap to pre-fill all exercises |
| 📈 **Body Metrics** | Track weight, body fat %, resting heart rate with trend chart |
| 🍽️ **AI Food Parser** | Describe any meal in plain English → AI estimates calories and macros |

---

## 📸 Screenshots

> Dashboard · Workout Logger · AI Coach

| Dashboard | Workout Logger | AI Coach |
|---|---|---|
| Weight trends, macro rings, PRs | Body-part picker + exercise cards | Chat, Plan Generator, Food Parser |

---

## 🏗️ Architecture

```mermaid
graph TB
    subgraph Browser["🌐 Browser (localhost:3000)"]
        UI["Next.js 15\nReact + Tailwind CSS"]
    end

    subgraph Backend["⚙️ Backend (localhost:8000)"]
        API["FastAPI\nAsync REST API"]
        MODELS["SQLAlchemy 2\nORM Models"]
        OLLAMA_SVC["Ollama Service\nStreaming AI"]
    end

    subgraph Storage["💾 Local Storage"]
        DB[(SQLite\nfitness.db)]
        OLLAMA[("Ollama\nllama3.2")]
    end

    UI -- "HTTP + SSE streams" --> API
    API --> MODELS
    MODELS --> DB
    API --> OLLAMA_SVC
    OLLAMA_SVC -- "HTTP stream" --> OLLAMA

    style Browser fill:#0c1117,stroke:#10b981,color:#e2e8f0
    style Backend fill:#0c1117,stroke:#3b82f6,color:#e2e8f0
    style Storage fill:#0c1117,stroke:#8b5cf6,color:#e2e8f0
```

---

## 🗄️ Database Schema

```mermaid
erDiagram
    WORKOUTS {
        int id PK
        string name
        date date
        int duration_minutes
        text notes
        datetime created_at
    }
    EXERCISES {
        int id PK
        int workout_id FK
        string name
        int sets
        int reps
        float weight_kg
        int duration_seconds
    }
    NUTRITION_LOGS {
        int id PK
        date date
        string meal_type
        string food_name
        float calories
        float protein_g
        float carbs_g
        float fat_g
    }
    BODY_METRICS {
        int id PK
        date date
        float weight_kg
        float body_fat_pct
        int resting_hr
    }
    PERSONAL_RECORDS {
        int id PK
        string exercise_id
        string exercise_name
        date date
        float weight_kg
        int reps
        float estimated_1rm
    }

    WORKOUTS ||--o{ EXERCISES : "contains"
```

---

## 🔄 Data Flow

```mermaid
sequenceDiagram
    participant U as User
    participant FE as Next.js Frontend
    participant BE as FastAPI Backend
    participant DB as SQLite
    participant AI as Ollama (LLM)

    Note over U,AI: Logging a Workout
    U->>FE: Select body part → pick exercise → enter weight
    FE->>BE: POST /workouts
    BE->>DB: Save workout + exercises
    BE->>BE: Check for new PR (Epley 1RM)
    BE-->>FE: Workout + PR result

    Note over U,AI: AI Coaching
    U->>FE: Click "Analyze My Week"
    FE->>BE: POST /ai/quick-action
    BE->>DB: Fetch recent workouts, nutrition, PRs
    BE->>AI: Prompt with context (streaming)
    AI-->>BE: Token stream
    BE-->>FE: SSE token stream
    FE-->>U: Live streaming response
```

---

## 📁 Project Structure

```
fitness-app/
├── 📄 start.sh              # Start all services
├── 📄 stop.sh               # Stop all services
├── 📄 docker-compose.yml    # Docker alternative
│
├── backend/
│   ├── app/
│   │   ├── main.py          # FastAPI app + CORS + lifespan
│   │   ├── config.py        # Settings (env vars)
│   │   ├── database.py      # SQLAlchemy async engine
│   │   ├── data/
│   │   │   └── exercises.py # 86+ exercise database
│   │   ├── models/          # SQLAlchemy ORM models
│   │   ├── schemas/         # Pydantic request/response schemas
│   │   ├── routers/         # API route handlers
│   │   │   ├── workouts.py
│   │   │   ├── nutrition.py
│   │   │   ├── metrics.py
│   │   │   ├── exercises.py
│   │   │   ├── records.py
│   │   │   ├── dashboard.py
│   │   │   └── ai.py        # All AI endpoints + streaming
│   │   └── services/
│   │       └── ollama_service.py  # Ollama streaming client
│   └── requirements.txt
│
└── frontend/
    └── src/
        ├── app/
        │   ├── layout.tsx        # Server component root layout
        │   ├── page.tsx          # Dashboard
        │   ├── workouts/
        │   ├── nutrition/
        │   ├── metrics/
        │   ├── records/
        │   └── ai-coach/
        ├── components/
        │   ├── Sidebar.tsx
        │   ├── Providers.tsx     # React Query client
        │   └── ExercisePicker.tsx
        └── lib/
            ├── api.ts            # Typed API client
            └── types.ts          # Shared TypeScript types
```

---

## 🚀 Getting Started

### Prerequisites

| Tool | Install |
|---|---|
| **Python 3.9+** | [python.org](https://python.org) |
| **Node.js 18+** | [nodejs.org](https://nodejs.org) |
| **Ollama** | [ollama.ai](https://ollama.ai) |

### 1. Clone the repo

```bash
git clone https://github.com/YOUR_USERNAME/fittrack.git
cd fittrack
```

### 2. Pull an AI model

```bash
ollama pull llama3.2       # ~2GB, recommended
# or
ollama pull mistral        # ~4GB, more capable
# or
ollama pull phi3           # ~2GB, fast and lightweight
```

### 3. Start the app

```bash
chmod +x start.sh stop.sh
./start.sh
```

Open **http://localhost:3000** 🎉

### Manual setup (if you prefer)

```bash
# Backend
cd backend
python3 -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
mkdir -p data
uvicorn app.main:app --reload

# Frontend (new terminal)
cd frontend
npm install
npm run dev
```

### Environment variables (optional)

Copy `.env.example` to `.env` and adjust:

```bash
cp .env.example .env
```

```env
OLLAMA_BASE_URL=http://localhost:11434   # default
OLLAMA_MODEL=llama3.2                   # change to any installed model
DATABASE_URL=sqlite+aiosqlite:///./data/fitness.db
```

---

## 🤖 AI Coach Features

The AI Coach runs **100% locally** via Ollama — no API keys, no data sent to the cloud.

### Chat
Free-form conversation. Automatically includes your recent workout and nutrition data as context.

### Quick Actions (one click)
| Action | What it does |
|---|---|
| **Analyze My Week** | Reviews your last 7 days of workouts and nutrition |
| **Suggest Today's Workout** | Picks the best workout based on your history |
| **Nutrition Check** | Assesses your recent macro intake |
| **Recovery Tips** | Detects overtraining signs and suggests recovery |
| **Progress Review** | Full overview with wins and next targets |

### Plan Generator
Select goal + experience level + days per week → get a complete, formatted training program with progressive overload guidance.

### Food Parser
```
"I had 200g chicken breast with rice and broccoli"
→ Calories: 520 kcal | Protein: 48g | Carbs: 56g | Fat: 8g
```

---

## 🔌 API Reference

The full interactive API is at **http://localhost:8000/docs** (Swagger UI).

### Key endpoints

```
GET  /workouts          List workouts
POST /workouts          Create workout (with exercises)
GET  /exercises         Browse exercise library (filter by body_part, equipment, search)
GET  /exercises/body-parts  List body parts with exercise counts

POST /nutrition         Log a meal
GET  /nutrition/summary/{date}  Daily nutrition summary

POST /metrics           Log body metrics (upserts by date)
GET  /records           Personal records ranked by 1RM

GET  /dashboard/stats   All dashboard data in one call

POST /ai/chat           Streaming chat with fitness context
POST /ai/quick-action   One-click analysis actions
POST /ai/parse-food     Plain-text meal → macro estimation (streaming)
POST /ai/workout-plan   Generate complete training program (streaming)
POST /ai/analyze-workout  Per-workout AI feedback (streaming)
```

---

## 🐳 Docker

```bash
docker compose up
```

> **Note:** Ollama must be running on the host machine. The backend uses `host.docker.internal:11434` to reach it.

---

## 🛠️ Adding New Exercises

Open `backend/app/data/exercises.py` and add an entry to the `EXERCISES` list:

```python
{
    "id": "cable-fly",                 # unique kebab-case ID
    "name": "Cable Fly",
    "body_part": "chest",              # see BODY_PARTS list
    "equipment": "cable",
    "target": "Pectoralis Major",
    "secondary": ["Anterior Deltoid"],
    "default_sets": 3,
    "default_reps": 15,
    "instructions": "Set cables at shoulder height..."
},
```

No migration needed — restart the backend and it's live.

---

## 🔧 Changing the AI Model

```bash
# Pull any model from ollama.ai/library
ollama pull gemma3
ollama pull deepseek-r1

# Update .env
OLLAMA_MODEL=gemma3
```

Or edit `backend/app/config.py` directly.

---

## 🗺️ Roadmap

- [ ] PWA support (offline, add to home screen)
- [ ] Calorie goal calculator (TDEE + deficit/surplus)
- [ ] Meal planning & prep mode
- [ ] Rest timer with notification
- [ ] Workout calendar heatmap
- [ ] CSV import/export
- [ ] Multiple user profiles
- [ ] Photo progress tracking

---

## 🤝 Contributing

1. Fork the repo
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Commit: `git commit -m "add my feature"`
4. Push: `git push origin feature/my-feature`
5. Open a Pull Request

---

## 📄 License

MIT — see [LICENSE](LICENSE) for details.

---

<div align="center">
  Built with FastAPI · Next.js · Ollama · SQLite<br>
  <sub>No cloud. No tracking. Your fitness data is yours.</sub>
</div>
