# FitTrack — Claude Context

## What this project is
Local AI-powered fitness tracker. Full-stack app, runs entirely on localhost, no cloud services.

## How to run
```bash
./start.sh          # starts both backend + frontend
./stop.sh           # stops everything
```
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/docs

## Stack
| Layer | Tech |
|---|---|
| Frontend | Next.js 15 (App Router), TypeScript, Tailwind CSS, Recharts, React Query |
| Backend | FastAPI, SQLAlchemy 2 async, SQLite (`backend/data/fitness.db`), Pydantic v2 |
| AI | Ollama — local LLM, default model `llama3.2`, no API key |
| Python env | `backend/venv/` — **Python 3.9** (see compat rules below) |

## Features (v2)
- Dashboard — weight trend, workout frequency, macro charts, PR list
- Workout logger — ExercisePicker (11 body parts, 86+ exercises, equipment filter, search), 4 preset templates, auto PR detection
- Nutrition tracker — per-meal logging, macro goals with progress bars
- Body metrics — weight/body fat/HR with trend chart
- Records page — ranked PRs with estimated 1RM (Epley formula)
- AI Coach — Chat, Plan Generator, Food Parser tabs; 5 Quick Action buttons; per-workout AI analysis

## Key files
- Exercise database: `backend/app/data/exercises.py`
- Ollama service + system prompt: `backend/app/services/ollama_service.py`
- Exercise picker: `frontend/src/components/ExercisePicker.tsx`
- Design system: `frontend/src/app/globals.css`
- API client: `frontend/src/lib/api.ts`
- React Query providers: `frontend/src/components/Providers.tsx`

## User preferences
- **Minimize typing** — the exercise picker (body-part → exercise cards) is the core UX pattern; always prefer tap/select over free text
- **"Future standard" dark UI** — deep dark `#050810` bg, glassmorphism cards, emerald gradient accents `#10b981`, subtle glows, smooth animations
- **Local-first** — no external APIs, no cloud, Ollama keeps AI on-device
- **Ship features fast** — add new endpoints + pages rather than refactoring existing ones

## Python 3.9 compatibility rules — ALWAYS FOLLOW
The system Python is **3.9**. These patterns will cause runtime `TypeError`:

| ❌ Don't write | ✅ Write instead |
|---|---|
| `x: float \| None` | `x: Optional[float]` |
| `x: list[str]` in class body | `x: List[str]` from `typing` |
| `x: dict[str, int]` in class body | `x: Dict[str, int]` from `typing` |

- Always add `from __future__ import annotations` to SQLAlchemy model files
- Always `from typing import Optional, List, Dict` in Pydantic schema files

## Next.js performance rules — ALWAYS FOLLOW
- **Never** `@import url(fonts.googleapis.com)` in CSS — use `next/font/google` in `layout.tsx` instead (self-hosts, zero external request)
- **Never** put `"use client"` on the root `layout.tsx` — it disables RSC for the whole app. Client providers go in `components/Providers.tsx`

## Adding new features — quick guide
1. **New data model** → add to `backend/app/models/`, import in `models/__init__.py`, it auto-migrates via `init_db()`
2. **New API** → add router in `backend/app/routers/`, register in `main.py`
3. **New page** → add `frontend/src/app/<name>/page.tsx`, add to `Sidebar.tsx` nav
4. **New exercises** → append to `EXERCISES` list in `backend/app/data/exercises.py`
5. **AI prompt changes** → edit `backend/app/services/ollama_service.py`
