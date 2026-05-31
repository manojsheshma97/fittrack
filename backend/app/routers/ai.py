from __future__ import annotations

from datetime import date, timedelta

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database import get_db
from app.models.metrics import BodyMetrics
from app.models.nutrition import NutritionLog
from app.models.record import PersonalRecord
from app.models.workout import Workout
from app.services.ollama_service import (
    analyze_nutrition,
    check_ollama_available,
    generate_workout_plan,
    stream_chat,
)

router = APIRouter(prefix="/ai", tags=["ai"])


class ChatMessage(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    messages: list[ChatMessage]
    include_context: bool = True


class WorkoutPlanRequest(BaseModel):
    goal: str
    fitness_level: str = "intermediate"
    available_days: int = 4
    focus_areas: list[str] = []


class NutritionAnalysisRequest(BaseModel):
    log_date: date
    goal: str = "general fitness"


class FoodParseRequest(BaseModel):
    description: str
    meal_type: str = "meal"


class WorkoutAnalysisRequest(BaseModel):
    workout_id: int


class QuickActionRequest(BaseModel):
    action: str
    extra: str = ""


@router.get("/status")
async def ollama_status():
    available = await check_ollama_available()
    return {"available": available}


@router.post("/chat")
async def chat(request: ChatRequest, db: AsyncSession = Depends(get_db)):
    context = ""
    if request.include_context:
        context = await _build_rich_context(db)

    async def event_stream():
        async for token in stream_chat(
            [m.model_dump() for m in request.messages],
            context=context,
        ):
            yield token

    return StreamingResponse(event_stream(), media_type="text/plain")


@router.post("/quick-action")
async def quick_action(request: QuickActionRequest, db: AsyncSession = Depends(get_db)):
    context = await _build_rich_context(db)
    prompts = {
        "analyze_week": "Analyze my workout and nutrition data from this week. What went well? What should I improve? Be specific and actionable.",
        "suggest_workout": "Based on my recent workout history and any muscle groups I haven't trained recently, suggest what I should do today. Give me a specific, ready-to-go workout with exercises, sets, and reps.",
        "nutrition_check": "Check my recent nutrition data. Am I hitting my macro targets? What foods should I add or change? Give specific meal suggestions.",
        "recovery_tips": "Based on my recent training volume and frequency, what recovery strategies do you recommend? Any signs of overtraining I should watch for?",
        "progress_review": "Review my overall fitness progress based on my workout history, body metrics, and nutrition. Highlight wins and set new short-term targets.",
        "form_tips": f"Give me detailed form tips and common mistakes to avoid for: {request.extra}. Include setup, execution, and breathing cues.",
        "meal_plan": f"Create a full day meal plan that supports: {request.extra or 'my fitness goals'}. Include breakfast, lunch, dinner, and snacks with approximate macros for each.",
    }
    prompt = prompts.get(request.action, request.extra)
    if not prompt:
        raise HTTPException(status_code=400, detail="Unknown action")

    async def event_stream():
        async for token in stream_chat(
            [{"role": "user", "content": prompt}],
            context=context,
        ):
            yield token

    return StreamingResponse(event_stream(), media_type="text/plain")


@router.post("/parse-food")
async def parse_food(request: FoodParseRequest, db: AsyncSession = Depends(get_db)):
    """Parse a food description and estimate macros."""
    prompt = f"""The user ate: "{request.description}"

Estimate the nutritional values for this meal/food. Respond ONLY with a JSON object in this exact format (no markdown, no explanation):
{{
  "food_name": "descriptive name",
  "calories": number,
  "protein_g": number,
  "carbs_g": number,
  "fat_g": number,
  "quantity": 1,
  "unit": "serving"
}}

Use realistic average values. If it's a multi-item meal, sum all items into one entry."""

    async def event_stream():
        async for token in stream_chat(
            [{"role": "user", "content": prompt}],
            context="",
        ):
            yield token

    return StreamingResponse(event_stream(), media_type="text/plain")


@router.post("/analyze-workout")
async def analyze_workout(request: WorkoutAnalysisRequest, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Workout)
        .options(selectinload(Workout.exercises))
        .where(Workout.id == request.workout_id)
    )
    workout = result.scalar_one_or_none()
    if not workout:
        raise HTTPException(status_code=404, detail="Workout not found")

    exercise_summary = "\n".join(
        f"  - {ex.name}: {ex.sets or '?'} sets × {ex.reps or '?'} reps"
        + (f" @ {ex.weight_kg}kg" if ex.weight_kg else "")
        for ex in workout.exercises
    )

    prompt = f"""Analyze this workout I just completed:

**{workout.name}** on {workout.date}
{f'Duration: {workout.duration_minutes} minutes' if workout.duration_minutes else ''}

Exercises:
{exercise_summary}

Please provide:
1. **Volume assessment** — was this workout well-balanced?
2. **Intensity check** — does the weight/rep scheme align with typical goals?
3. **What you did great**
4. **One specific improvement** for next session
5. **Recovery tip** for the muscles worked"""

    async def event_stream():
        async for token in stream_chat(
            [{"role": "user", "content": prompt}],
            context=await _build_rich_context(db),
        ):
            yield token

    return StreamingResponse(event_stream(), media_type="text/plain")


@router.post("/workout-plan")
async def get_workout_plan(request: WorkoutPlanRequest, db: AsyncSession = Depends(get_db)):
    cutoff = date.today() - timedelta(days=30)
    result = await db.execute(
        select(Workout)
        .options(selectinload(Workout.exercises))
        .where(Workout.date >= cutoff)
        .order_by(Workout.date.desc())
        .limit(10)
    )
    recent_workouts = [
        {"name": w.name, "date": str(w.date), "exercises": [{"name": e.name} for e in w.exercises]}
        for w in result.scalars().all()
    ]

    async def event_stream():
        async for token in generate_workout_plan(
            goal=request.goal,
            fitness_level=request.fitness_level,
            available_days=request.available_days,
            recent_workouts=recent_workouts,
            focus_areas=request.focus_areas,
        ):
            yield token

    return StreamingResponse(event_stream(), media_type="text/plain")


@router.post("/analyze-nutrition")
async def analyze_nutrition_endpoint(
    request: NutritionAnalysisRequest, db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(NutritionLog).where(NutritionLog.date == request.log_date)
    )
    entries = result.scalars().all()
    daily_totals = {
        "calories": sum(e.calories or 0 for e in entries),
        "protein": sum(e.protein_g or 0 for e in entries),
        "carbs": sum(e.carbs_g or 0 for e in entries),
        "fat": sum(e.fat_g or 0 for e in entries),
    }

    async def event_stream():
        async for token in analyze_nutrition(daily_totals=daily_totals, goal=request.goal):
            yield token

    return StreamingResponse(event_stream(), media_type="text/plain")


async def _build_rich_context(db: AsyncSession) -> str:
    today = date.today()
    cutoff_14 = today - timedelta(days=14)
    cutoff_7 = today - timedelta(days=7)

    workouts_result = await db.execute(
        select(Workout)
        .options(selectinload(Workout.exercises))
        .where(Workout.date >= cutoff_14)
        .order_by(Workout.date.desc())
        .limit(7)
    )
    workouts = workouts_result.scalars().all()

    nutrition_result = await db.execute(
        select(NutritionLog).where(NutritionLog.date >= cutoff_7)
    )
    nutrition = nutrition_result.scalars().all()

    metrics_result = await db.execute(
        select(BodyMetrics).order_by(BodyMetrics.date.desc()).limit(1)
    )
    latest_metrics = metrics_result.scalar_one_or_none()

    prs_result = await db.execute(
        select(PersonalRecord).order_by(PersonalRecord.date.desc()).limit(10)
    )
    prs = prs_result.scalars().all()

    lines = ["=== USER FITNESS CONTEXT ==="]

    if latest_metrics:
        lines.append(f"\nBody: {latest_metrics.weight_kg}kg" if latest_metrics.weight_kg else "")
        if latest_metrics.body_fat_pct:
            lines[-1] += f", {latest_metrics.body_fat_pct}% body fat"

    if workouts:
        lines.append(f"\nRecent workouts (last 14 days):")
        for w in workouts:
            vol = sum((e.sets or 0) * (e.reps or 0) * (e.weight_kg or 0) for e in w.exercises)
            ex_list = ", ".join(e.name for e in w.exercises[:4])
            lines.append(f"  {w.date}: {w.name} — {ex_list}" + (f" [{int(vol)}kg volume]" if vol else ""))
    else:
        lines.append("\nNo recent workouts logged.")

    if nutrition:
        days_logged = set(n.date for n in nutrition)
        daily_cals = {d: sum(n.calories or 0 for n in nutrition if n.date == d) for d in days_logged}
        avg_cal = sum(daily_cals.values()) / len(daily_cals) if daily_cals else 0
        avg_protein = sum(n.protein_g or 0 for n in nutrition) / max(len(days_logged), 1)
        lines.append(f"\nNutrition (last 7 days): avg {avg_cal:.0f} kcal/day, {avg_protein:.0f}g protein/day")

    if prs:
        lines.append(f"\nTop personal records:")
        for pr in prs[:5]:
            rm_str = f" (est. 1RM: {pr.estimated_1rm}kg)" if pr.estimated_1rm else ""
            lines.append(f"  {pr.exercise_name}: {pr.weight_kg}kg × {pr.reps} reps{rm_str}")

    return "\n".join(l for l in lines if l)
