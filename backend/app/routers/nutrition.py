from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.nutrition import NutritionLog
from app.schemas.nutrition import DailyNutritionSummary, NutritionLogCreate, NutritionLogOut

router = APIRouter(prefix="/nutrition", tags=["nutrition"])


@router.get("/", response_model=list[NutritionLogOut])
async def list_nutrition_logs(
    skip: int = 0,
    limit: int = 100,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    db: AsyncSession = Depends(get_db),
):
    query = select(NutritionLog).order_by(NutritionLog.date.desc(), NutritionLog.created_at.desc())
    if start_date:
        query = query.where(NutritionLog.date >= start_date)
    if end_date:
        query = query.where(NutritionLog.date <= end_date)
    query = query.offset(skip).limit(limit)
    result = await db.execute(query)
    return result.scalars().all()


@router.post("/", response_model=NutritionLogOut, status_code=201)
async def create_nutrition_log(payload: NutritionLogCreate, db: AsyncSession = Depends(get_db)):
    log = NutritionLog(**payload.model_dump())
    db.add(log)
    await db.commit()
    await db.refresh(log)
    return log


@router.get("/summary/{log_date}", response_model=DailyNutritionSummary)
async def get_daily_summary(log_date: date, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(NutritionLog).where(NutritionLog.date == log_date).order_by(NutritionLog.created_at)
    )
    entries = result.scalars().all()
    return DailyNutritionSummary(
        date=log_date,
        total_calories=sum(e.calories or 0 for e in entries),
        total_protein_g=sum(e.protein_g or 0 for e in entries),
        total_carbs_g=sum(e.carbs_g or 0 for e in entries),
        total_fat_g=sum(e.fat_g or 0 for e in entries),
        entries=entries,
    )


@router.delete("/{log_id}", status_code=204)
async def delete_nutrition_log(log_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(NutritionLog).where(NutritionLog.id == log_id))
    log = result.scalar_one_or_none()
    if not log:
        raise HTTPException(status_code=404, detail="Log not found")
    await db.delete(log)
    await db.commit()
