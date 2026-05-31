from __future__ import annotations

from datetime import date, timedelta
from typing import Optional

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.metrics import BodyMetrics
from app.models.nutrition import NutritionLog
from app.models.workout import Exercise, Workout

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


class DashboardStats(BaseModel):
    total_workouts: int
    workouts_this_week: int
    total_exercises_logged: int
    current_streak_days: int
    avg_calories_last_7_days: float
    latest_weight_kg: Optional[float]
    weight_trend: list[dict]
    workout_frequency: list[dict]
    macro_averages: dict


@router.get("/stats", response_model=DashboardStats)
async def get_stats(db: AsyncSession = Depends(get_db)):
    today = date.today()
    week_start = today - timedelta(days=today.weekday())

    total_workouts = (await db.execute(select(func.count(Workout.id)))).scalar_one()
    workouts_this_week = (
        await db.execute(select(func.count(Workout.id)).where(Workout.date >= week_start))
    ).scalar_one()
    total_exercises = (await db.execute(select(func.count(Exercise.id)))).scalar_one()

    streak = await _calculate_streak(db, today)

    seven_days_ago = today - timedelta(days=7)
    nutrition_recent = (
        await db.execute(
            select(NutritionLog).where(NutritionLog.date >= seven_days_ago)
        )
    ).scalars().all()
    avg_calories = (
        sum(n.calories or 0 for n in nutrition_recent) / 7 if nutrition_recent else 0
    )

    latest_metrics = (
        await db.execute(select(BodyMetrics).order_by(BodyMetrics.date.desc()).limit(1))
    ).scalar_one_or_none()

    weight_trend_rows = (
        await db.execute(
            select(BodyMetrics)
            .where(BodyMetrics.date >= today - timedelta(days=90))
            .order_by(BodyMetrics.date.asc())
        )
    ).scalars().all()
    weight_trend = [
        {"date": str(m.date), "weight": m.weight_kg}
        for m in weight_trend_rows
        if m.weight_kg is not None
    ]

    workout_freq_rows = (
        await db.execute(
            select(Workout.date, func.count(Workout.id).label("count"))
            .where(Workout.date >= today - timedelta(days=30))
            .group_by(Workout.date)
            .order_by(Workout.date.asc())
        )
    ).all()
    workout_frequency = [{"date": str(r.date), "count": r.count} for r in workout_freq_rows]

    macro_avgs = {
        "protein": sum(n.protein_g or 0 for n in nutrition_recent) / max(len(set(n.date for n in nutrition_recent)), 1),
        "carbs": sum(n.carbs_g or 0 for n in nutrition_recent) / max(len(set(n.date for n in nutrition_recent)), 1),
        "fat": sum(n.fat_g or 0 for n in nutrition_recent) / max(len(set(n.date for n in nutrition_recent)), 1),
    }

    return DashboardStats(
        total_workouts=total_workouts,
        workouts_this_week=workouts_this_week,
        total_exercises_logged=total_exercises,
        current_streak_days=streak,
        avg_calories_last_7_days=round(avg_calories, 1),
        latest_weight_kg=latest_metrics.weight_kg if latest_metrics else None,
        weight_trend=weight_trend,
        workout_frequency=workout_frequency,
        macro_averages={k: round(v, 1) for k, v in macro_avgs.items()},
    )


async def _calculate_streak(db: AsyncSession, today: date) -> int:
    result = await db.execute(
        select(Workout.date).distinct().order_by(Workout.date.desc()).limit(60)
    )
    workout_dates = set(row[0] for row in result.all())

    streak = 0
    check = today
    while check in workout_dates:
        streak += 1
        check -= timedelta(days=1)
    return streak
