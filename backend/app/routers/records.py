from __future__ import annotations

from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.record import PersonalRecord

router = APIRouter(prefix="/records", tags=["records"])


class PROut(BaseModel):
    id: int
    exercise_id: str
    exercise_name: str
    date: date
    weight_kg: Optional[float]
    reps: Optional[int]
    estimated_1rm: Optional[float]

    model_config = {"from_attributes": True}


class PRCreate(BaseModel):
    exercise_id: str
    exercise_name: str
    date: date
    weight_kg: Optional[float] = None
    reps: Optional[int] = None


def calculate_1rm(weight: float, reps: int) -> float:
    """Epley formula: 1RM = weight × (1 + reps/30)"""
    if reps == 1:
        return weight
    return round(weight * (1 + reps / 30), 1)


@router.get("/", response_model=list[PROut])
async def list_records(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(PersonalRecord).order_by(PersonalRecord.estimated_1rm.desc().nullslast())
    )
    return result.scalars().all()


@router.get("/exercise/{exercise_id}", response_model=list[PROut])
async def get_exercise_records(exercise_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(PersonalRecord)
        .where(PersonalRecord.exercise_id == exercise_id)
        .order_by(PersonalRecord.date.desc())
    )
    return result.scalars().all()


@router.post("/check-and-save", response_model=dict)
async def check_and_save_pr(payload: PRCreate, db: AsyncSession = Depends(get_db)):
    """Check if this lift is a new PR and save it if so. Returns {is_pr, record}."""
    estimated_1rm = None
    if payload.weight_kg and payload.reps:
        estimated_1rm = calculate_1rm(payload.weight_kg, payload.reps)

    result = await db.execute(
        select(PersonalRecord)
        .where(PersonalRecord.exercise_id == payload.exercise_id)
        .order_by(PersonalRecord.estimated_1rm.desc().nullslast())
        .limit(1)
    )
    existing_best = result.scalar_one_or_none()

    is_pr = False
    if estimated_1rm is not None:
        if existing_best is None or (existing_best.estimated_1rm or 0) < estimated_1rm:
            is_pr = True
    elif payload.weight_kg and (existing_best is None or (existing_best.weight_kg or 0) < payload.weight_kg):
        is_pr = True

    record = None
    if is_pr:
        pr = PersonalRecord(
            exercise_id=payload.exercise_id,
            exercise_name=payload.exercise_name,
            date=payload.date,
            weight_kg=payload.weight_kg,
            reps=payload.reps,
            estimated_1rm=estimated_1rm,
        )
        db.add(pr)
        await db.commit()
        await db.refresh(pr)
        record = {
            "id": pr.id,
            "exercise_id": pr.exercise_id,
            "exercise_name": pr.exercise_name,
            "date": str(pr.date),
            "weight_kg": pr.weight_kg,
            "reps": pr.reps,
            "estimated_1rm": pr.estimated_1rm,
        }

    return {"is_pr": is_pr, "record": record}
